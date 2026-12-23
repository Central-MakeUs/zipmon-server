import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { SignJWT } from 'jose';
import { AuthTokenService } from '../../auth-token.service';
import { AccessTokenGuard } from '../../guards/access-token.guard';

const SECRET = 'a'.repeat(32);

async function build() {
  const moduleRef = await Test.createTestingModule({
    providers: [
      AccessTokenGuard,
      AuthTokenService,
      { provide: ConfigService, useValue: { get: () => SECRET } },
    ],
  }).compile();

  return {
    guard: moduleRef.get(AccessTokenGuard),
    authTokenService: moduleRef.get(AuthTokenService),
  };
}

function buildContext(authorization?: string) {
  const request: { headers: object; userId?: number } = {
    headers: { authorization },
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;

  return { request, context };
}

function sign(secret: string, issuer: string, expiresAt: number) {
  return new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(issuer)
    .setSubject('7')
    .setExpirationTime(expiresAt)
    .sign(new TextEncoder().encode(secret));
}

describe('AccessTokenGuard', () => {
  const now = Math.floor(Date.now() / 1000);

  it('우리가 발급한 토큰이면 userId 를 싣고 통과시킨다', async () => {
    const { guard, authTokenService } = await build();
    const token = await authTokenService.issueAccessToken(7);
    const { request, context } = buildContext(`Bearer ${token}`);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.userId).toBe(7);
  });

  it.each([
    ['헤더 없음', () => Promise.resolve(undefined)],
    ['Bearer 가 아님', () => Promise.resolve('Basic abc')],
    ['토큰 모양이 아님', () => Promise.resolve('Bearer abc')],
    ['만료됨', async () => `Bearer ${await sign(SECRET, 'zip-mon', now - 10)}`],
    [
      '다른 키로 서명함',
      async () => `Bearer ${await sign('b'.repeat(32), 'zip-mon', now + 60)}`,
    ],
    [
      '발급자가 다름',
      async () => `Bearer ${await sign(SECRET, 'other', now + 60)}`,
    ],
  ])('%s 이면 401 이다', async (_name, makeHeader) => {
    const { guard } = await build();
    const { context } = buildContext(await makeHeader());

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('키가 비었거나 짧으면 부팅을 멈춘다', () => {
    const configOf = (secret?: string) =>
      ({ get: () => secret }) as unknown as ConfigService;

    expect(() => new AuthTokenService(configOf(undefined))).toThrow();
    expect(() => new AuthTokenService(configOf('short'))).toThrow();
  });
});
