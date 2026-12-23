import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import {
  decodeProtectedHeader,
  exportPKCS8,
  generateKeyPair,
  jwtVerify,
  KeyLike,
  UnsecuredJWT,
} from 'jose';
import { AppleRevokeService } from '../../services/apple-revoke.service';

describe('AppleRevokeService.revoke', () => {
  let service: AppleRevokeService;
  let publicKey: KeyLike;
  let fetchMock: jest.SpyInstance;

  beforeAll(async () => {
    const keys = await generateKeyPair('ES256', { extractable: true });
    const pem = await exportPKCS8(keys.privateKey);
    const config: Record<string, string> = {
      APPLE_CLIENT_IDS: 'app.bundle,web.service',
      APPLE_TEAM_ID: 'TEAM',
      APPLE_KEY_ID: 'KEY',
      APPLE_PRIVATE_KEY: pem.replace(/\n/g, '\\n'),
    };
    const get = (key: string) => config[key];
    const moduleRef = await Test.createTestingModule({
      providers: [
        AppleRevokeService,
        { provide: ConfigService, useValue: { get, getOrThrow: get } },
      ],
    }).compile();

    publicKey = keys.publicKey;
    service = moduleRef.get(AppleRevokeService);
  });

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch').mockImplementation(() =>
      Promise.resolve(
        Response.json({
          refresh_token: 'apple-refresh',
          id_token: new UnsecuredJWT().setSubject('uid-1').encode(),
        }),
      ),
    );
  });

  afterEach(() => fetchMock.mockRestore());

  const paramsOf = (call: number) =>
    Object.fromEntries(
      (fetchMock.mock.calls as [string, { body: URLSearchParams }][])[call][1]
        .body,
    );

  it('코드를 토큰으로 바꾼 뒤 그 토큰을 폐기한다', async () => {
    await service.revoke('code-1', 'uid-1');

    expect(fetchMock.mock.calls.map(([url]: [string]) => url)).toEqual([
      'https://appleid.apple.com/auth/token',
      'https://appleid.apple.com/auth/revoke',
    ]);
    expect(paramsOf(0)).toMatchObject({
      client_id: 'app.bundle',
      code: 'code-1',
      grant_type: 'authorization_code',
    });
    expect(paramsOf(1)).toMatchObject({
      client_id: 'app.bundle',
      token: 'apple-refresh',
      token_type_hint: 'refresh_token',
    });
  });

  it('client_secret 은 애플이 정한 모양의 ES256 JWT 다', async () => {
    await service.revoke('code-1', 'uid-1');

    const secret = paramsOf(0).client_secret;
    const { payload } = await jwtVerify(secret, publicKey);
    expect(decodeProtectedHeader(secret)).toEqual({ alg: 'ES256', kid: 'KEY' });
    expect(payload).toMatchObject({
      iss: 'TEAM',
      sub: 'app.bundle',
      aud: 'https://appleid.apple.com',
    });
  });

  it('다른 애플 계정의 코드면 폐기하지 않는다', async () => {
    await expect(service.revoke('code-1', 'uid-2')).rejects.toThrow();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('애플이 거절하면 던진다', async () => {
    fetchMock.mockResolvedValue(
      new Response('{"error":"invalid_grant"}', { status: 400 }),
    );

    await expect(service.revoke('code-1', 'uid-1')).rejects.toThrow(
      'invalid_grant',
    );
  });
});
