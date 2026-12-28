import { INestApplication } from '@nestjs/common';
import * as jose from 'jose';
import { AuthService } from 'src/auth/services/auth.service';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createE2eApp } from './create-e2e-app';

/** 구글·애플의 공개키만 테스트 키로 바꾼다. 서명·발급자·대상·만료 검증은 실제 코드가 한다. */
const mockGetKey = jest.fn();
jest.mock('jose', () => ({
  ...jest.requireActual<typeof jose>('jose'),
  createRemoteJWKSet:
    () =>
    (...args: unknown[]): unknown =>
      mockGetKey(...args),
}));

interface Tokens {
  accessToken: string;
  refreshToken: string;
  isOnboarded: boolean;
}

interface Envelope<T> {
  statusCode: number;
  message: string;
  data: T;
}

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let keys: jose.GenerateKeyPairResult;
  let fetchMock: jest.SpyInstance;

  beforeAll(async () => {
    keys = await jose.generateKeyPair('RS256');
    mockGetKey.mockResolvedValue(keys.publicKey);
    app = await createE2eApp();
    dataSource = app.get(DataSource);
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    fetchMock = jest.spyOn(global, 'fetch');
  });

  afterEach(() => fetchMock.mockRestore());

  afterAll(() => app.close());

  const sign = (
    provider: 'google' | 'apple',
    sub: string,
    audience = `${provider}-app`,
  ) =>
    new jose.SignJWT()
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer(
        provider === 'google'
          ? 'https://accounts.google.com'
          : 'https://appleid.apple.com',
      )
      .setAudience(audience)
      .setSubject(sub)
      .setExpirationTime('5m')
      .sign(keys.privateKey);

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(`/api/v1/auth/${path}`).send(body);

  const login = async (provider: 'google' | 'apple', sub: string) => {
    const idToken = await sign(provider, sub);
    const response = await post('login', { provider, idToken }).expect(200);

    return (response.body as Envelope<Tokens>).data;
  };

  const deleteMe = (accessToken: string, body?: object) =>
    request(app.getHttpServer())
      .delete('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(body);

  const countOf = async (table: string) => {
    const [row] = await dataSource.query<{ count: number }[]>(
      `SELECT count(*)::int AS count FROM ${table}`,
    );

    return row.count;
  };

  const addDevice = (userId: number, pushToken: string) =>
    dataSource.query(
      `INSERT INTO user_devices (user_id, platform, push_token) VALUES ($1, 'ios', $2)`,
      [userId, pushToken],
    );

  describe('POST /auth/login', () => {
    it('계정을 만들 때 약관 동의 시각을 적고, 다시 로그인해도 바꾸지 않는다', async () => {
      const findAgreedAt = async () => {
        const [row] = await dataSource.query<{ terms_agreed_at: Date }[]>(
          'SELECT terms_agreed_at FROM users',
        );

        return row.terms_agreed_at;
      };
      await login('google', 'g-1');
      const agreedAt = await findAgreedAt();
      await login('google', 'g-1');

      expect(agreedAt).toBeInstanceOf(Date);
      await expect(findAgreedAt()).resolves.toEqual(agreedAt);
    });

    it('처음이면 계정과 섹션 3개를 만들고, 다시 로그인하면 같은 계정을 쓴다', async () => {
      const first = await login('google', 'g-1');
      await login('google', 'g-1');

      expect(first).toEqual({
        accessToken: expect.any(String) as string,
        refreshToken: expect.any(String) as string,
        isOnboarded: false,
      });
      await expect(countOf('users')).resolves.toBe(1);
      await expect(countOf('user_sections')).resolves.toBe(3);
      await expect(countOf('refresh_tokens')).resolves.toBe(2);
    });

    it('구글과 애플의 sub 가 같아도 다른 계정이다', async () => {
      await login('google', 'same');
      await login('apple', 'same');

      await expect(countOf('users')).resolves.toBe(2);
    });

    it('온보딩을 끝낸 계정이면 isOnboarded 가 true 다', async () => {
      await login('google', 'g-1');
      await dataSource.query('UPDATE users SET onboarded_at = now()');

      const { isOnboarded } = await login('google', 'g-1');

      expect(isOnboarded).toBe(true);
    });

    it('첫 로그인이 동시에 와도 계정은 하나다', async () => {
      await Promise.all(Array.from({ length: 8 }, () => login('google', 'g')));

      await expect(countOf('users')).resolves.toBe(1);
      await expect(countOf('user_sections')).resolves.toBe(3);
    });

    it('재발급 토큰 원문은 DB 에 남지 않는다', async () => {
      const { refreshToken } = await login('google', 'g-1');

      const [row] = await dataSource.query<{ token_hash: string }[]>(
        'SELECT token_hash FROM refresh_tokens',
      );
      expect(row.token_hash).toMatch(/^[0-9a-f]{64}$/);
      expect(row.token_hash).not.toBe(refreshToken);
    });

    it('다른 앱에 발급된 토큰은 401 이고 계정을 만들지 않는다', async () => {
      const idToken = await sign('google', 'g-1', 'other-app');

      const response = await post('login', { provider: 'google', idToken });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        code: 'SOCIAL_LOGIN_FAILED',
        message: expect.any(String) as string,
      });
      await expect(countOf('users')).resolves.toBe(0);
    });

    it.each([
      ['모르는 provider', { provider: 'kakao', idToken: 'x' }],
      ['idToken 없음', { provider: 'google' }],
      ['명세에 없는 필드', { provider: 'google', idToken: 'x', nonce: 'y' }],
    ])('%s 이면 400 이고 message 는 문자열이다', async (_name, body) => {
      const response = await post('login', body).expect(400);

      expect(response.body).toEqual({
        code: 'BAD_REQUEST',
        message: expect.any(String) as string,
      });
    });
  });

  describe('POST /auth/refresh', () => {
    it('새 토큰을 주고, 쓴 토큰은 다시 쓸 수 없다', async () => {
      const { refreshToken } = await login('google', 'g-1');

      const response = await post('refresh', { refreshToken }).expect(200);
      const next = (response.body as Envelope<Tokens>).data;

      expect(Object.keys(next).sort()).toEqual(['accessToken', 'refreshToken']);
      const used = await post('refresh', { refreshToken }).expect(401);
      expect(used.body).toMatchObject({ code: 'LOGIN_EXPIRED' });
      await post('refresh', { refreshToken: next.refreshToken }).expect(200);
    });

    it('같은 토큰이 동시에 오면 하나만 성공한다', async () => {
      const { refreshToken } = await login('google', 'g-1');

      const responses = await Promise.all(
        Array.from({ length: 6 }, () => post('refresh', { refreshToken })),
      );

      expect(responses.map((response) => response.status).sort()).toEqual([
        200, 401, 401, 401, 401, 401,
      ]);
      await expect(countOf('refresh_tokens')).resolves.toBe(1);
    });

    it('만료된 토큰은 401 이고, 정리 작업이 만료된 행만 지운다', async () => {
      const expired = await login('google', 'g-1');
      await dataSource.query(
        `UPDATE refresh_tokens SET expires_at = now() - interval '1 second'`,
      );
      await login('google', 'g-1');

      await post('refresh', { refreshToken: expired.refreshToken }).expect(401);
      await expect(
        app.get(AuthService).deleteExpiredRefreshTokens(),
      ).resolves.toBe(1);
      await expect(countOf('refresh_tokens')).resolves.toBe(1);
    });
  });

  describe('POST /auth/logout', () => {
    it('이 기기의 푸시 토큰과 재발급 토큰만 지운다', async () => {
      const phone = await login('google', 'g-1');
      const tablet = await login('google', 'g-1');
      await addDevice(1, 'phone');
      await addDevice(1, 'tablet');

      const response = await post('logout', {
        refreshToken: phone.refreshToken,
        pushToken: 'phone',
      }).expect(204);

      expect(response.text).toBe('');
      await expect(
        dataSource.query('SELECT push_token FROM user_devices'),
      ).resolves.toEqual([{ push_token: 'tablet' }]);
      await post('refresh', { refreshToken: phone.refreshToken }).expect(401);
      await post('refresh', { refreshToken: tablet.refreshToken }).expect(200);
    });

    it('다른 사용자의 푸시 토큰은 지우지 않는다', async () => {
      const mine = await login('google', 'g-1');
      await login('google', 'g-2');
      await addDevice(2, 'other');

      await post('logout', {
        refreshToken: mine.refreshToken,
        pushToken: 'other',
      }).expect(204);

      await expect(countOf('user_devices')).resolves.toBe(1);
    });

    it('푸시 토큰이 없어도, 모르는 재발급 토큰이어도 204 다', async () => {
      const { refreshToken } = await login('google', 'g-1');

      await post('logout', { refreshToken }).expect(204);
      await post('logout', { refreshToken }).expect(204);
      await expect(countOf('refresh_tokens')).resolves.toBe(0);
    });
  });

  describe('DELETE /users/me', () => {
    it('액세스 토큰이 없거나 틀리면 401 이다', async () => {
      const { refreshToken } = await login('google', 'g-1');

      await request(app.getHttpServer()).delete('/api/v1/users/me').expect(401);
      const wrong = await deleteMe(refreshToken).expect(401);
      expect(wrong.body).toMatchObject({ code: 'LOGIN_REQUIRED' });
      await expect(countOf('users')).resolves.toBe(1);
    });

    it('구글 계정은 본문 없이 지우고, 내 데이터만 모두 지워진다', async () => {
      const { accessToken, refreshToken } = await login('google', 'g-1');
      await login('google', 'g-2');
      await addDevice(1, 'phone');
      await dataSource.query(
        `INSERT INTO user_chores (user_id, zone_code, template_id, name, cycle_days, base_minutes, next_appear_on)
         VALUES (1, 'bath_toilet', 31, '변기 청소', 7, 10, '2026-12-23')`,
      );
      await dataSource.query(
        `INSERT INTO deep_cleanings (user_id, request_id, finished_at, chore_ids) VALUES (1, gen_random_uuid(), now(), '{1}')`,
      );
      await dataSource.query(
        `INSERT INTO chore_records (user_id, user_chore_id, source, deep_cleaning_id, done_at)
         SELECT 1, c.id, 'deep_cleaning', e.id, now() FROM user_chores c, deep_cleanings e`,
      );

      const response = await deleteMe(accessToken).expect(204);

      expect(response.text).toBe('');
      await expect(dataSource.query('SELECT id FROM users')).resolves.toEqual([
        { id: 2 },
      ]);
      await expect(countOf('user_sections')).resolves.toBe(3);
      for (const table of [
        'user_devices',
        'user_chores',
        'deep_cleanings',
        'chore_records',
      ]) {
        await expect(countOf(table)).resolves.toBe(0);
      }
      expect(fetchMock).not.toHaveBeenCalled();
      await post('refresh', { refreshToken }).expect(401);
      const gone = await deleteMe(accessToken).expect(404);
      expect(gone.body).toMatchObject({ code: 'USER_NOT_FOUND' });
    });

    it('애플 계정은 인증 코드로 토큰을 폐기하고 지운다', async () => {
      const { accessToken } = await login('apple', 'a-1');
      fetchMock.mockImplementation(() =>
        Promise.resolve(
          Response.json({
            refresh_token: 'apple-refresh',
            id_token: new jose.UnsecuredJWT().setSubject('a-1').encode(),
          }),
        ),
      );

      const noCode = await deleteMe(accessToken).expect(400);
      expect(noCode.body).toMatchObject({
        code: 'APPLE_AUTHORIZATION_CODE_REQUIRED',
      });
      await expect(countOf('users')).resolves.toBe(1);
      await deleteMe(accessToken, { authorizationCode: 'code' }).expect(204);

      expect((fetchMock.mock.calls as [string][]).map(([url]) => url)).toEqual([
        'https://appleid.apple.com/auth/token',
        'https://appleid.apple.com/auth/revoke',
      ]);
      await expect(countOf('users')).resolves.toBe(0);
    });

    it('애플 서버가 실패해도 계정은 지운다', async () => {
      const { accessToken } = await login('apple', 'a-1');
      fetchMock.mockRejectedValue(new Error('network'));

      await deleteMe(accessToken, { authorizationCode: 'code' }).expect(204);

      await expect(countOf('users')).resolves.toBe(0);
    });
  });

  /** 같은 IP 의 로그인 횟수를 다 써 버리므로 맨 뒤에 둔다. */
  it('로그인을 1분에 60번 넘게 부르면 429 다', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 61; i += 1) {
      const response = await post('login', {});
      statuses.push(response.status);
    }

    expect(statuses.at(-1)).toBe(429);

    /** 프록시 뒤에서도 다른 사용자는 막히지 않는다. */
    const other = await post('login', {}).set('X-Real-IP', '203.0.113.7');
    expect(other.status).toBe(400);
  });
});
