import { INestApplication } from '@nestjs/common';
import { RemindersService } from 'src/reminders/reminders.service';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createE2eApp } from './create-e2e-app';
import { E2eUser, setNow } from './e2e-user';

describe('reminders (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let user: E2eUser;
  let fetchMock: jest.SpyInstance;
  let sent: { token: string; body: string; data: object }[];
  let fcmResponse: () => Response;

  beforeAll(async () => {
    app = await createE2eApp();
    dataSource = app.get(DataSource);
  });

  beforeEach(async () => {
    /** 서울 2026-12-27(일) 09:00 */
    setNow('2026-12-27T00:00:00Z');
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    user = await E2eUser.create(app);
    await user.call('put', '/devices', { platform: 'ios', pushToken: 'phone' });

    sent = [];
    fcmResponse = () => Response.json({ name: 'ok' });
    fetchMock = jest.spyOn(global, 'fetch').mockImplementation((url, init) => {
      if (url === 'https://oauth2.googleapis.com/token') {
        return Promise.resolve(
          Response.json({ access_token: 'google', expires_in: 3600 }),
        );
      }

      const { message } = JSON.parse(init!.body as string) as {
        message: {
          token: string;
          notification: { body: string };
          data: object;
        };
      };
      sent.push({
        token: message.token,
        body: message.notification.body,
        data: message.data,
      });
      return Promise.resolve(fcmResponse());
    });
  });

  afterEach(() => fetchMock.mockRestore());

  afterAll(async () => {
    jest.useRealTimers();
    await app.close();
  });

  const sweepAt = (now: string) => {
    setNow(now);
    return app.get(RemindersService).sweep();
  };
  const finish = (choreId: number) =>
    user.call('post', `/chores/${choreId}/records`, {
      requestId: crypto.randomUUID(),
      source: 'already_done',
    });

  it('현지 20시에 깨어 있는 집안일 하나를 넣어 한 번만 보낸다', async () => {
    await user.select(31);

    await expect(sweepAt('2026-12-27T10:59:00Z')).resolves.toBe(0);
    /** 그날 앱을 안 열어도 이때 오늘 몫을 고른다. 서버 둘이 동시에 돌아도 한 번이다. */
    const counts = await Promise.all([
      sweepAt('2026-12-27T11:00:00Z'),
      sweepAt('2026-12-27T11:00:00Z'),
    ]);
    expect(counts.sort()).toEqual([0, 1]);
    await expect(sweepAt('2026-12-27T11:05:00Z')).resolves.toBe(0);

    expect(sent).toEqual([
      {
        token: 'phone',
        body: "화장실 몬스터가 깨어 있어요. 오늘은 '변기 청소' 어때요?",
        data: { type: 'daily' },
      },
    ]);
    await expect(
      dataSource.query('SELECT type, sent_on::text FROM push_logs'),
    ).resolves.toEqual([{ type: 'daily', sent_on: '2026-12-27' }]);
  });

  it('가장 오래 밀린 집안일을 고른다', async () => {
    await user.select(31, 19);
    await dataSource.query(
      `UPDATE user_chores SET next_appear_on = '2026-12-20' WHERE template_id = 19`,
    );

    await sweepAt('2026-12-27T11:00:00Z');

    expect(sent[0].body).toContain(
      "부엌 몬스터가 깨어 있어요. 오늘은 '설거지'",
    );
  });

  it('모두 끝냈거나, 알림을 껐거나, 온보딩 전이면 보내지 않는다', async () => {
    await expect(sweepAt('2026-12-27T11:00:00Z')).resolves.toBe(0);

    const idOf = await user.select(31);
    await user.call('patch', '/devices/1', { pushOn: false });
    await expect(sweepAt('2026-12-27T11:00:00Z')).resolves.toBe(0);

    await user.call('patch', '/devices/1', { pushOn: true });
    await finish(idOf(31));
    await expect(sweepAt('2026-12-27T11:00:00Z')).resolves.toBe(0);
    expect(sent).toEqual([]);
  });

  it('일요일 21시에 이번 주에 한 일이 있으면 한 주 요약을 알린다', async () => {
    const idOf = await user.select(31);
    await expect(sweepAt('2026-12-27T12:00:00Z')).resolves.toBe(0);
    await finish(idOf(31));

    await expect(sweepAt('2026-12-27T12:00:00Z')).resolves.toBe(1);
    expect(sent).toMatchObject([
      { data: { type: 'weekly_card', weekStart: '2026-12-21' } },
    ]);
    /** 월요일 21시에는 보내지 않는다. */
    await expect(sweepAt('2026-12-28T12:00:00Z')).resolves.toBe(0);
  });

  it('사용자마다 자기 시간대로 보낸다', async () => {
    await user.call('patch', '/users/me', { timezone: 'Asia/Kathmandu' });
    await user.select(31);

    await expect(sweepAt('2026-12-27T11:00:00Z')).resolves.toBe(0);
    /** 네팔은 +05:45 라서 20:00 이 14:15Z 다. */
    await expect(sweepAt('2026-12-27T14:15:00Z')).resolves.toBe(1);
  });

  it('없어진 토큰의 기기는 지우고, 한 기기가 실패해도 나머지는 보낸다', async () => {
    await user.select(31);
    await user.call('put', '/devices', { platform: 'ios', pushToken: 'pad' });
    const responses = [
      Response.json({ error: { details: 'UNREGISTERED' } }, { status: 404 }),
      Response.json({ error: 'internal' }, { status: 500 }),
    ];
    fcmResponse = () => responses.shift()!;

    await sweepAt('2026-12-27T11:00:00Z');

    expect(sent.map(({ token }) => token).sort()).toEqual(['pad', 'phone']);
    await expect(
      dataSource.query('SELECT count(*)::int AS count FROM user_devices'),
    ).resolves.toEqual([{ count: 1 }]);
  });
});
