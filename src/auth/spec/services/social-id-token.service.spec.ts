import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import * as jose from 'jose';
import { Provider } from 'src/users/const/providers.const';
import { SocialIdTokenService } from '../../services/social-id-token.service';

/** 구글·애플의 공개키 대신 테스트에서 만든 키를 쓴다. */
const mockGetKey = jest.fn();
jest.mock('jose', () => ({
  ...jest.requireActual<typeof jose>('jose'),
  createRemoteJWKSet:
    () =>
    (...args: unknown[]): unknown =>
      mockGetKey(...args),
}));

const CONFIG: Record<string, string> = {
  GOOGLE_CLIENT_IDS: 'google-ios, google-web',
  APPLE_CLIENT_IDS: 'app.bundle',
};

async function build(config = CONFIG) {
  const moduleRef = await Test.createTestingModule({
    providers: [
      SocialIdTokenService,
      {
        provide: ConfigService,
        useValue: { get: (key: string) => config[key] },
      },
    ],
  }).compile();
  moduleRef.useLogger(false);

  return moduleRef.get(SocialIdTokenService);
}

describe('SocialIdTokenService.getProviderUid', () => {
  let keys: jose.GenerateKeyPairResult;
  let otherKeys: jose.GenerateKeyPairResult;

  beforeAll(async () => {
    keys = await jose.generateKeyPair('RS256');
    otherKeys = await jose.generateKeyPair('RS256');
  });

  beforeEach(() => {
    mockGetKey.mockReset().mockResolvedValue(keys.publicKey);
  });

  const sign = (
    overrides: { iss?: string; aud?: string; exp?: string } = {},
    privateKey = keys.privateKey,
  ) =>
    new jose.SignJWT()
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer(overrides.iss ?? 'https://accounts.google.com')
      .setAudience(overrides.aud ?? 'google-web')
      .setSubject('uid-1')
      .setIssuedAt()
      .setExpirationTime(overrides.exp ?? '5m')
      .sign(privateKey);

  it('맞는 토큰이면 sub 를 준다', async () => {
    const service = await build();
    const google = await sign();
    const apple = await sign({
      iss: 'https://appleid.apple.com',
      aud: 'app.bundle',
    });

    await expect(service.getProviderUid(Provider.GOOGLE, google)).resolves.toBe(
      'uid-1',
    );
    await expect(service.getProviderUid(Provider.APPLE, apple)).resolves.toBe(
      'uid-1',
    );
  });

  it.each([
    ['다른 앱의 토큰(aud)', () => sign({ aud: 'other-app' })],
    ['다른 발급자(iss)', () => sign({ iss: 'https://evil.example' })],
    ['애플 토큰을 구글로 보냄', () => sign({ aud: 'app.bundle' })],
    ['만료됨', () => sign({ exp: '-1m' })],
    ['다른 키로 서명함', () => sign({}, otherKeys.privateKey)],
    ['토큰 모양이 아님', () => Promise.resolve('abc')],
  ])('%s 이면 401 이다', async (_name, makeToken) => {
    const service = await build();
    const token = await makeToken();

    await expect(
      service.getProviderUid(Provider.GOOGLE, token),
    ).rejects.toThrow(UnauthorizedException);
  });

  it.each([
    ['타임아웃', new jose.errors.JWKSTimeout()],
    ['비정상 응답', new jose.errors.JOSEError('Expected 200 OK')],
    ['네트워크 끊김', new Error('ECONNREFUSED')],
  ])('공개키를 못 받으면(%s) 503 이다', async (_name, error) => {
    mockGetKey.mockRejectedValue(error);
    const service = await build();
    const token = await sign();

    await expect(
      service.getProviderUid(Provider.GOOGLE, token),
    ).rejects.toMatchObject({
      status: 503,
      response: { code: 'SOCIAL_PROVIDER_UNAVAILABLE' },
    });
  });

  it('클라이언트 ID 설정이 없으면 어떤 토큰도 받지 않는다', async () => {
    const service = await build({});
    const token = await sign();

    await expect(
      service.getProviderUid(Provider.GOOGLE, token),
    ).rejects.toThrow('GOOGLE_CLIENT_IDS');
  });
});
