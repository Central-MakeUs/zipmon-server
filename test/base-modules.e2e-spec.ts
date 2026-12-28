import { INestApplication } from '@nestjs/common';
import { AuthTokenService } from 'src/auth-token/auth-token.service';
import { AuthTransactionService } from 'src/auth/services/auth-transaction.service';
import { ZONE_SEEDS } from 'src/database/const/section-seed.const';
import { NotificationsService } from 'src/notifications/services/notifications.service';
import { Provider } from 'src/users/const/providers.const';
import { UsersService } from 'src/users/users.service';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createE2eApp } from './create-e2e-app';

describe('users · notifications · sections · rewards (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  beforeAll(async () => {
    app = await createE2eApp();
    dataSource = app.get(DataSource);
  });

  beforeEach(() => dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE'));

  afterAll(() => app.close());

  /** 로그인 API 는 횟수 제한이 있어서 계정과 토큰을 서비스로 만든다. */
  const createUser = async (uid: string) => {
    const user = await app
      .get(AuthTransactionService)
      .createUserWithSections(Provider.GOOGLE, uid);
    const token = await app.get(AuthTokenService).issueAccessToken(user!.id);

    return { id: user!.id, token };
  };

  const call = async (
    method: 'get' | 'put' | 'patch',
    path: string,
    token?: string,
    body?: object,
  ) => {
    const response = await request(app.getHttpServer())
      [method](`/api/v1${path}`)
      .set('Authorization', `Bearer ${token ?? ''}`)
      .send(body);

    const { data, code } = response.body as { data: unknown; code?: string };

    return {
      status: response.status,
      headers: response.headers as Record<string, string>,
      data,
      code,
    };
  };

  describe('users', () => {
    it('보낸 필드만 바꾸고 내 정보를 돌려준다', async () => {
      const { token } = await createUser('a');

      await call('patch', '/users/me', token, { nickname: '먼지사냥꾼' });
      await call('patch', '/users/me', token, { avatarNo: 16 });
      const response = await call('patch', '/users/me', token, {
        timezone: 'America/New_York',
      });

      expect(response.status).toBe(200);
      expect(response.data).toEqual({
        id: 1,
        nickname: '먼지사냥꾼',
        avatarNo: 16,
        isOnboarded: false,
      });
      const me = await call('get', '/users/me', token);
      expect(me.data).toEqual(response.data);
      /** 시간대는 응답에 없으므로 저장됐는지 직접 본다. */
      const user = await app.get(UsersService).getUserById(1);
      expect(user.timezone).toBe('America/New_York');
    });

    it('다른 사람의 닉네임이면 409 이고, 동시에 정하면 한 명만 성공한다', async () => {
      const users = await Promise.all(['a', 'b', 'c'].map(createUser));

      const responses = await Promise.all(
        users.map(({ token }) =>
          call('patch', '/users/me', token, { nickname: '몬스터' }),
        ),
      );

      expect(responses.map(({ status }) => status).sort()).toEqual([
        200, 409, 409,
      ]);
      expect(responses.find(({ status }) => status === 409)!.code).toBe(
        'NICKNAME_TAKEN',
      );
    });

    it('닉네임을 쓸 수 있는지 알려 준다', async () => {
      const mine = await createUser('a');
      const other = await createUser('b');
      await call('patch', '/users/me', mine.token, { nickname: '몬스터' });
      const check = async (nickname: string, token: string) => {
        const path = `/users/nickname-availability?nickname=${encodeURIComponent(nickname)}`;
        const { data } = await call('get', path, token);

        return data;
      };

      await expect(check('몬스터', other.token)).resolves.toEqual({
        isAvailable: false,
        reason: 'duplicated',
      });
      await expect(check('몬스터', mine.token)).resolves.toEqual({
        isAvailable: true,
        reason: null,
      });
      await expect(check('ㅋㅋ', mine.token)).resolves.toEqual({
        isAvailable: false,
        reason: 'invalid',
      });
    });

    it.each([
      [{ nickname: '가' }],
      [{ nickname: '한 칸' }],
      [{ avatarNo: 0 }],
      [{ avatarNo: 17 }],
      [{ timezone: '+09:00' }],
      [{ timezone: 'Asia/Nowhere' }],
      [{ onboardedAt: '2026-12-23' }],
    ])('%j 는 400 이다', async (body) => {
      const { token } = await createUser('a');

      const { status } = await call('patch', '/users/me', token, body);

      expect(status).toBe(400);
    });
  });

  describe('devices', () => {
    const device = { platform: 'ios', pushToken: 'token-1' };

    it('꺼 둔 알림은 다시 등록해도 그대로고, 다른 계정이 등록하면 주인이 바뀐다', async () => {
      const first = await createUser('a');
      const second = await createUser('b');

      const created = await call('put', '/devices', first.token, device);
      expect(created).toMatchObject({
        status: 200,
        data: { id: 1, isPushOn: true },
      });
      await call('patch', '/devices/1', first.token, { isPushOn: false });
      const again = await call('put', '/devices', first.token, device);
      expect(again.data).toEqual({ id: 1, isPushOn: false });
      const moved = await call('put', '/devices', second.token, device);
      expect(moved.data).toEqual({ id: 1, isPushOn: false });

      const old = await call('patch', '/devices/1', first.token, {
        isPushOn: true,
      });
      expect(old).toMatchObject({ status: 404, code: 'DEVICE_NOT_FOUND' });
    });

    it('isPushOn 은 boolean 만 받고, id 는 정수만 받는다', async () => {
      const { token } = await createUser('a');
      await call('put', '/devices', token, device);

      const text = await call('patch', '/devices/1', token, {
        isPushOn: 'false',
      });
      const missing = await call('patch', '/devices/1', token, {});
      const big = await call('patch', '/devices/99999999999', token, {
        isPushOn: false,
      });

      expect([text.status, missing.status, big.status]).toEqual([
        400, 400, 400,
      ]);
    });

    it('알림 대상은 온보딩을 끝냈고 알림을 켠 사용자다', async () => {
      const on = await createUser('a');
      const off = await createUser('b');
      await createUser('c');
      await call('put', '/devices', on.token, device);
      await call('put', '/devices', off.token, {
        ...device,
        pushToken: 'token-2',
      });
      await call('patch', '/devices/2', off.token, { isPushOn: false });
      await dataSource.query(
        'UPDATE users SET onboarded_at = now() WHERE id < 3',
      );

      const usersService = app.get(UsersService);
      const timeZones = await usersService.findTimeZones();
      const users = await usersService.findOnboardedUsersByTimeZones(timeZones);
      const pushOn = await app
        .get(NotificationsService)
        .findUserIdsWithPushOn(users.map((user) => user.id));

      expect(timeZones).toEqual(['Asia/Seoul']);
      expect(users.map((user) => user.id)).toEqual([1, 2]);
      expect([...pushOn]).toEqual([1]);
    });
  });

  describe('마스터', () => {
    it.each(['/sections', '/reward-items'])(
      '%s 는 로그인 없이 되고, 바뀌지 않았으면 304 다',
      async (path) => {
        const first = await call('get', path);
        const second = await request(app.getHttpServer())
          .get(`/api/v1${path}`)
          .set('If-None-Match', first.headers.etag);

        expect(first.status).toBe(200);
        expect(second.status).toBe(304);
      },
    );

    it('섹션 3개, 구역 15개, 가구 26개를 순서대로 준다', async () => {
      const { data } = await call('get', '/sections');
      const { sections } = data as {
        sections: {
          code: string;
          zones: { code: string; monsterDesign: string; furniture: object[] }[];
        }[];
      };
      const zones = sections.flatMap((section) => section.zones);

      expect(sections.map((section) => section.code)).toEqual([
        'living',
        'kitchen',
        'bath',
      ]);
      for (const section of sections) {
        const designs = section.zones.map((zone) => zone.monsterDesign);
        expect([...new Set(designs)]).toEqual(['a', 'b']);
      }
      /** 앱은 받은 순서대로 그리므로 구역도 시드의 순서와 같아야 한다. */
      expect(zones.map((zone) => zone.code)).toEqual(
        sections.flatMap((section) =>
          ZONE_SEEDS.filter((zone) => zone.sectionCode === section.code)
            .sort((a, b) => a.sort - b.sort)
            .map((zone) => zone.code),
        ),
      );
      expect(zones).toHaveLength(15);
      expect(zones.flatMap((zone) => zone.furniture)).toHaveLength(26);
    });
  });

  it('내 기념품을 종류마다 묶어 준다', async () => {
    const { token } = await createUser('a');
    await dataSource.query(
      `INSERT INTO user_rewards (user_id, reward_code, earned_period, earned_at) VALUES
       (1, 'small_trophy', '2026-12-14', '2026-12-16T00:00:00Z'),
       (1, 'small_trophy', '2026-12-21', '2026-12-23T00:00:00Z')`,
    );

    const { data } = await call('get', '/rewards', token);

    expect(data).toEqual({
      rewards: [
        {
          code: 'small_trophy',
          kind: 'weekly_trophy',
          name: '작은 트로피',
          count: 2,
          lastEarnedAt: '2026-12-23T00:00:00.000Z',
        },
      ],
    });
  });
});
