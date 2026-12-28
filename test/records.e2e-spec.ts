import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createE2eApp } from './create-e2e-app';
import { E2eUser, setNow } from './e2e-user';

describe('records · bosses · deep-cleanings (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let user: E2eUser;

  beforeAll(async () => {
    app = await createE2eApp();
    dataSource = app.get(DataSource);
  });

  beforeEach(async () => {
    /** 서울 2026-12-21(월) 09:00 */
    setNow('2026-12-21T00:00:00Z');
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    user = await E2eUser.create(app);
  });

  afterAll(async () => {
    jest.useRealTimers();
    await app.close();
  });

  /** 온보딩을 끝낸 주에는 큰 몬스터가 없어서, 고른 뒤에 온보딩을 지난주로 옮긴다. */
  const select = async (...templateIds: number[]) => {
    const idOf = await user.select(...templateIds);
    await dataSource.query(
      `UPDATE users SET onboarded_at = '2026-12-14T00:00:00Z'`,
    );

    return idOf;
  };
  const finish = (
    choreId: number,
    durationSec?: number,
    requestId: string = crypto.randomUUID(),
  ) =>
    user.call('post', `/chores/${choreId}/records`, {
      requestId,
      source: durationSec ? 'timer' : 'already_done',
      durationSec,
    });

  describe('처치 기록', () => {
    it('기록하면 다음 등장일, 예상 시간, 첫 처치를 준다', async () => {
      const idOf = await select(31);

      const first = await finish(idOf(31), 540);
      expect(first).toEqual({
        status: 201,
        data: {
          recordId: 1,
          nextAppearOn: '2026-12-28',
          nextEstimatedMinutes: 9,
          nextEstimateBasis: 'last',
          isFirstKill: true,
          boss: { isDefeatedNow: false, reward: null },
          plant: { stage: 'seed', flowerCode: null, isStageUp: false },
        },
      });

      setNow('2026-12-23T00:00:00Z');
      const second = await finish(idOf(31), 660);
      expect(second.data).toMatchObject({
        nextAppearOn: '2026-12-30',
        nextEstimatedMinutes: 10,
        nextEstimateBasis: 'average',
        isFirstKill: false,
      });
      const { data: detail } = await user.call('get', `/chores/${idOf(31)}`);
      expect(detail.recentRecords).toMatchObject([
        { id: 2, daysSincePrevious: 2 },
        { id: 1, daysSincePrevious: null },
      ]);
      expect(detail.lastDurationSec).toBe(660);
    });

    it('같은 요청이 동시에 와도, 나중에 다시 와도 한 번만 기록하고 처음 결과를 준다', async () => {
      const idOf = await select(31, 32);
      const requestId = crypto.randomUUID();

      const responses = await Promise.all(
        Array.from({ length: 5 }, () => finish(idOf(31), 540, requestId)),
      );
      for (const response of responses) {
        expect(response).toEqual(responses[0]);
      }

      setNow('2026-12-22T00:00:00Z');
      await finish(idOf(31), 60);
      const replay = await finish(idOf(31), 540, requestId);
      expect(replay).toEqual(responses[0]);
      const { data } = await user.call('get', '/records?month=2026-12');
      expect(data.records).toHaveLength(2);

      const reused = await finish(idOf(32), 540, requestId);
      expect(reused).toMatchObject({ status: 409, code: 'REQUEST_ID_REUSED' });
    });

    it.each([
      [{ source: 'timer' }],
      [{ source: 'timer', durationSec: 0 }],
      [{ source: 'already_done', durationSec: 10 }],
      [{ source: 'deep_cleaning' }],
      [{ source: 'already_done', requestId: 'abc' }],
    ])('%j 는 400 이다', async (body) => {
      const idOf = await select(31);

      const { status } = await user.call(
        'post',
        `/chores/${idOf(31)}/records`,
        { requestId: crypto.randomUUID(), ...body },
      );

      expect(status).toBe(400);
    });

    it('사흘째 처음 끝낼 때 화분이 자라고, 되돌리면 다시 자란다', async () => {
      const idOf = await select(31);
      for (const day of ['21', '22']) {
        setNow(`2026-12-${day}T00:00:00Z`);
        for (let i = 0; i < 3; i += 1) await finish(idOf(31));
      }
      setNow('2026-12-24T00:00:00Z');

      const first = await finish(idOf(31));
      const second = await finish(idOf(31));

      const plant = { stage: 'sprout', flowerCode: null };
      expect(first.data.plant).toEqual({ ...plant, isStageUp: true });
      expect(second.data.plant).toEqual({ ...plant, isStageUp: false });
      await user.call('delete', `/records/${second.data.recordId}`);
      await user.call('delete', `/records/${first.data.recordId}`);
      const room = await user.call('get', '/users/me/room');
      expect(room.data.plant.stage).toBe('seed');
      const again = await finish(idOf(31));
      expect(again.data.plant).toEqual({ ...plant, isStageUp: true });
    });
  });

  describe('되돌리기', () => {
    it('가장 최근 기록만 되돌리고, 직전 상태로 돌아간다', async () => {
      const idOf = await select(31);
      await finish(idOf(31));
      setNow('2026-12-23T00:00:00Z');
      await finish(idOf(31));

      const old = await user.call('delete', '/records/1');
      expect(old).toMatchObject({ status: 409, code: 'RECORD_NOT_LATEST' });
      const undone = await user.call('delete', '/records/2');
      expect(undone).toEqual({ status: 204, data: undefined });
      const once = await user.call('get', `/chores/${idOf(31)}`);
      expect(once.data).toMatchObject({
        lastDoneAt: '2026-12-21T00:00:00.000Z',
        wakeOn: '2026-12-28',
      });
      const current = await user.call('get', '/bosses/current');
      expect(current.data.boss.remainingCells).toBe(14);
      await user.call('delete', '/records/1');
      const never = await user.call('get', `/chores/${idOf(31)}`);
      expect(never.data.lastDoneAt).toBeNull();
      await expect(
        dataSource.query('SELECT next_appear_on::text FROM user_chores'),
      ).resolves.toEqual([{ next_appear_on: '2026-12-21' }]);
      const missing = await user.call('delete', '/records/1');
      expect(missing).toMatchObject({ status: 404, code: 'RECORD_NOT_FOUND' });
    });

    it('첫 처치를 되돌리면 다음 처치가 다시 첫 처치다', async () => {
      const idOf = await select(31, 32);
      const first = await finish(idOf(31));
      await user.call('delete', `/records/${first.data.recordId}`);

      const again = await finish(idOf(31));
      setNow('2026-12-21T00:01:00Z');
      const other = await finish(idOf(32));
      await user.call('delete', `/records/${other.data.recordId}`);
      const last = await finish(idOf(32));

      expect(again.data.isFirstKill).toBe(true);
      expect(last.data.isFirstKill).toBe(false);
    });

    it('다른 사용자의 기록은 404 다', async () => {
      const idOf = await select(31);
      await finish(idOf(31));
      const other = await E2eUser.create(app, 'other');

      const { status } = await other.call('delete', '/records/1');

      expect(status).toBe(404);
    });
  });

  describe('한 달 기록', () => {
    it('현지 날짜로 달을 나누고, 기록마다 그때의 다음 등장일을 준다', async () => {
      const idOf = await select(31, 32);
      /** 서울 12-31 23:59 와 01-01 00:00 */
      setNow('2026-12-31T14:59:00Z');
      await finish(idOf(31));
      await finish(idOf(32));
      setNow('2026-12-31T15:00:00Z');
      await finish(idOf(31));
      await user.call('delete', `/chores/${idOf(32)}`);

      const december = await user.call('get', '/records?month=2026-12');
      const january = await user.call('get', '/records?month=2027-01');

      expect(december.data).toMatchObject({
        records: [
          /** 삭제한 집안일도 이름이 나오고, 가장 최근 기록이라 다음 등장일이 없다. */
          { choreName: '세면대 닦기', nextAppearOn: null },
          {
            choreName: '변기 청소',
            doneOn: '2026-12-31',
            nextAppearOn: '2027-01-07',
          },
        ],
      });
      expect(january.data.records).toMatchObject([
        { doneOn: '2027-01-01', nextAppearOn: '2027-01-08' },
      ]);
    });

    it.each(['2026-13', '2026-1', 'abc', ''])(
      'month=%s 는 400 이다',
      async (month) => {
        const { status } = await user.call('get', `/records?month=${month}`);

        expect(status).toBe(400);
      },
    );
  });

  describe('큰 몬스터', () => {
    /** 월요일에 상한을 넘겨 9개, 화요일에 5개, 수요일에 2개를 끝내 15칸을 채운다. */
    const defeat = async (choreId: number) => {
      const requestId = crypto.randomUUID();
      setNow('2026-12-21T00:00:00Z');
      for (let i = 0; i < 9; i += 1) await finish(choreId);
      setNow('2026-12-22T00:00:00Z');
      for (let i = 0; i < 5; i += 1) await finish(choreId);
      setNow('2026-12-23T00:00:00Z');
      await finish(choreId);
      setNow('2026-12-23T01:00:00Z');
      const last = await finish(choreId, 60, requestId);

      return { last, requestId };
    };

    it('하루 8칸까지만 줄이고, 0이 되면 재우고 트로피를 준다', async () => {
      const idOf = await select(31);
      const { last, requestId } = await defeat(idOf(31));

      expect(last.data).toMatchObject({
        boss: {
          isDefeatedNow: true,
          reward: { code: 'small_trophy', name: '작은 트로피' },
        },
      });

      setNow('2026-12-23T02:00:00Z');
      const extra = await finish(idOf(31));
      expect(extra.data.boss).toEqual({
        isDefeatedNow: false,
        reward: null,
      });
      const replay = await finish(idOf(31), 60, requestId);
      expect(replay).toEqual(last);

      const { data } = await user.call('get', '/bosses/current');
      expect(data.boss).toEqual({
        weekStart: '2026-12-21',
        weekEnd: '2026-12-27',
        status: 'defeated',
        totalCells: 15,
        remainingCells: 0,
        todayRemainingCells: 0,
        defeatedAt: '2026-12-23T01:00:00.000Z',
        reward: {
          code: 'small_trophy',
          name: '작은 트로피',
          earnedAt: '2026-12-23T01:00:00.000Z',
        },
      });

      /** 하루 8칸을 넘긴 것과 다 채운 뒤에 한 것은 빠진다. */
      const filled = await user.call('get', '/bosses/current/cells');
      expect(filled.data).toEqual({
        weekStart: '2026-12-21',
        weekEnd: '2026-12-27',
        cells: [
          ...Array<string>(8).fill('2026-12-21'),
          ...Array<string>(5).fill('2026-12-22'),
          ...Array<string>(2).fill('2026-12-23'),
        ].map((doneOn, index) => ({
          cellNo: index + 1,
          choreName: '변기 청소',
          doneOn,
        })),
      });
      const summary = await user.call('get', '/weekly-summaries/2026-12-21');
      expect(summary.data.boss).toEqual({
        totalCells: 15,
        filledCells: 15,
        defeatedAt: '2026-12-23T01:00:00.000Z',
      });
    });

    it('되돌려서 칸이 덜 차면 재운 것과 트로피를 취소하고, 다시 채우면 다시 준다', async () => {
      const idOf = await select(31);
      const { last } = await defeat(idOf(31));
      setNow('2026-12-23T02:00:00Z');
      const extra = await finish(idOf(31));

      /** 칸을 채우지 않은 기록을 되돌리면 그대로다. */
      await user.call('delete', `/records/${extra.data.recordId}`);
      const kept = await user.call('get', '/rewards');
      expect(kept.data.rewards).toMatchObject([{ count: 1 }]);

      await user.call('delete', `/records/${last.data.recordId}`);
      const { data } = await user.call('get', '/bosses/current');
      expect(data.boss).toMatchObject({
        status: 'active',
        remainingCells: 1,
        todayRemainingCells: 1,
        defeatedAt: null,
        reward: null,
      });
      const revoked = await user.call('get', '/rewards');
      expect(revoked.data.rewards).toEqual([]);

      const again = await finish(idOf(31));
      expect(again.data.boss.isDefeatedNow).toBe(true);
      const earned = await user.call('get', '/rewards');
      expect(earned.data.rewards).toMatchObject([
        { code: 'small_trophy', count: 1 },
      ]);
    });

    it('주가 바뀐 뒤에 되돌리면 지난주 것은 끝난 것이 된다', async () => {
      const idOf = await select(31);
      const { last } = await defeat(idOf(31));
      setNow('2026-12-28T00:00:00Z');
      await user.call('get', '/bosses/current');

      await user.call('delete', `/records/${last.data.recordId}`);

      const summary = await user.call('get', '/weekly-summaries/2026-12-21');
      expect(summary.data.boss).toEqual({
        totalCells: 15,
        filledCells: 14,
        defeatedAt: null,
      });
      await expect(
        dataSource.query(
          'SELECT status FROM weekly_bosses ORDER BY week_start',
        ),
      ).resolves.toEqual([{ status: 'expired' }, { status: 'active' }]);
    });

    it('못 재우면 지난주 요약에 채운 칸을 주고, 새 몬스터는 15칸부터다', async () => {
      const idOf = await select(31);
      for (let i = 0; i < 9; i += 1) await finish(idOf(31));
      const { data: active } = await user.call('get', '/bosses/current');
      expect(active.boss).toMatchObject({
        status: 'active',
        remainingCells: 7,
        todayRemainingCells: 0,
      });

      /** 서울 12-28(월) 00:00 */
      setNow('2026-12-27T15:00:00Z');
      const responses = await Promise.all(
        Array.from({ length: 4 }, () => user.call('get', '/bosses/current')),
      );
      for (const { data } of responses) {
        expect(data).toEqual({
          boss: expect.objectContaining({
            weekStart: '2026-12-28',
            status: 'active',
            remainingCells: 15,
            todayRemainingCells: 8,
          }) as object,
        });
      }
      const cells = await user.call('get', '/bosses/current/cells');
      expect(cells.data).toEqual({
        weekStart: '2026-12-28',
        weekEnd: '2027-01-03',
        cells: [],
      });
      const lastWeek = await user.call('get', '/weekly-summaries/2026-12-21');
      expect(lastWeek.data).toMatchObject({
        doneCount: 9,
        activeDates: ['2026-12-21'],
        boss: { totalCells: 15, filledCells: 8, defeatedAt: null },
      });
      await expect(
        dataSource.query(
          'SELECT status FROM weekly_bosses ORDER BY week_start',
        ),
      ).resolves.toEqual([{ status: 'expired' }, { status: 'active' }]);
    });

    it('온보딩을 끝낸 주에는 없고, 다음 월요일에 처음 나온다', async () => {
      const early = await user.call('get', '/bosses/current');
      expect(early).toEqual({ status: 200, data: { boss: null } });

      /** 서울 12-27(일) 23:59 */
      setNow('2026-12-27T14:59:00Z');
      const idOf = await user.select(31, 32);
      const record = await finish(idOf(31));
      expect(record.data.boss).toEqual({ isDefeatedNow: false, reward: null });
      const cleaned = await user.call('post', '/deep-cleanings', {
        requestId: crypto.randomUUID(),
        choreIds: [idOf(32)],
        doneChoreIds: [idOf(32)],
      });
      expect(cleaned.data.boss).toEqual({
        reducedCells: 0,
        isDefeatedNow: false,
        reward: null,
      });
      const undone = await user.call(
        'delete',
        `/records/${record.data.recordId}`,
      );
      expect(undone.status).toBe(204);
      const first = await user.call('get', '/bosses/current');
      expect(first.data).toEqual({ boss: null });
      const cells = await user.call('get', '/bosses/current/cells');
      expect(cells.data.cells).toEqual([]);
      const summary = await user.call('get', '/weekly-summaries/2026-12-21');
      expect(summary.data).toMatchObject({ doneCount: 1, boss: null });

      /** 서울 12-28(월) 00:00 */
      setNow('2026-12-27T15:00:00Z');
      const next = await user.call('get', '/bosses/current');
      expect(next.data.boss).toMatchObject({
        weekStart: '2026-12-28',
        remainingCells: 15,
      });
    });

    it('한 주 요약은 많이 한 3개와 나머지를 준다', async () => {
      const idOf = await select(31, 32, 33, 34);
      for (const [templateId, count] of [
        [31, 1],
        [32, 3],
        [33, 2],
        [34, 1],
      ]) {
        for (let i = 0; i < count; i += 1) await finish(idOf(templateId));
      }
      await user.call('delete', `/chores/${idOf(32)}`);

      const { data } = await user.call('get', '/weekly-summaries/2026-12-21');
      expect(data).toEqual({
        weekStart: '2026-12-21',
        weekEnd: '2026-12-27',
        doneCount: 7,
        activeDates: ['2026-12-21'],
        topChores: [
          { choreId: idOf(32), name: '세면대 닦기', count: 3 },
          { choreId: idOf(33), name: '샤워실 청소', count: 2 },
          { choreId: idOf(31), name: '변기 청소', count: 1 },
        ],
        otherChoreCount: 1,
        otherCount: 1,
        boss: { totalCells: 15, filledCells: 7, defeatedAt: null },
      });

      const empty = await user.call('get', '/weekly-summaries/2026-12-14');
      expect(empty.data).toMatchObject({
        doneCount: 0,
        topChores: [],
        otherChoreCount: 0,
        boss: null,
      });
    });

    it.each(['2026-12-22', '2026-02-31', '2026-13-01', 'abc'])(
      '주 시작이 %s 면 400 이다',
      async (weekStart) => {
        const { status } = await user.call(
          'get',
          `/weekly-summaries/${weekStart}`,
        );

        expect(status).toBe(400);
      },
    );
  });

  describe('대청소', () => {
    const clean = (
      choreIds: number[],
      doneChoreIds: number[] = choreIds,
      requestId: string = crypto.randomUUID(),
    ) =>
      user.call('post', '/deep-cleanings', {
        requestId,
        choreIds,
        doneChoreIds,
      });

    it('한 것만 기록하고, 절반 이상이면 트로피를 받는다', async () => {
      const idOf = await select(31, 32, 33, 34);
      const choreIds = [idOf(33), idOf(31), idOf(32), idOf(34)];

      const response = await clean(choreIds, [idOf(31), idOf(33)]);

      expect(response).toEqual({
        status: 201,
        data: {
          isFirstKill: true,
          boss: { reducedCells: 2, isDefeatedNow: false, reward: null },
          trophy: {
            result: 'earned',
            reward: { code: 'deep_cleaning_trophy', name: '대청소 트로피' },
          },
          plant: { stage: 'seed', flowerCode: null, isStageUp: false },
        },
      });
      const { data } = await user.call('get', '/records?month=2026-12');
      expect(
        (data.records as { choreId: number }[]).map((r) => r.choreId).sort(),
      ).toEqual([idOf(31), idOf(33)].sort());
      const chores = await user.call('get', '/chores');
      expect(
        (chores.data.chores as { id: number; wakeOn: string | null }[]).find(
          ({ id }) => id === idOf(31),
        )?.wakeOn,
      ).toBe('2026-12-28');
      const boss = await user.call('get', '/bosses/current');
      expect(boss.data.boss.remainingCells).toBe(13);
    });

    it('화분이 자란 날에는 여러 개를 끝내도, 다시 보내도 isStageUp 이 true 다', async () => {
      const idOf = await select(31, 32, 33);
      await clean([idOf(31)]);
      setNow('2026-12-22T00:00:00Z');
      await clean([idOf(31)]);

      setNow('2026-12-23T00:00:00Z');
      const choreIds = [idOf(33), idOf(31), idOf(32)];
      const requestId = crypto.randomUUID();
      const first = await clean(choreIds, choreIds, requestId);
      const again = await clean(choreIds, choreIds, requestId);
      expect(first.data.plant).toEqual({
        stage: 'sprout',
        flowerCode: null,
        isStageUp: true,
      });
      expect(again).toEqual(first);

      const later = await clean([idOf(31)]);
      expect(later.data.plant).toMatchObject({
        stage: 'sprout',
        isStageUp: false,
      });
    });

    it('같은 달에 또 하면 already_earned, 절반을 못 채우면 not_enough 다', async () => {
      const idOf = await select(31, 32, 33);
      const run = async (choreIds: number[]) => {
        const { data } = await clean(choreIds, [choreIds[0]]);

        return data.trophy.result as string;
      };

      const results = [await run([idOf(31), idOf(32), idOf(33)])];
      setNow('2026-12-21T01:00:00Z');
      results.push(await run([idOf(32), idOf(33)]));
      setNow('2026-12-21T02:00:00Z');
      results.push(await run([idOf(33)]));
      setNow('2027-01-05T00:00:00Z');
      results.push(await run([idOf(31)]));

      expect(results).toEqual([
        'not_enough',
        'earned',
        'already_earned',
        'earned',
      ]);
    });

    it('오늘 이미 7칸을 줄였으면 둘을 해도 대청소가 줄인 칸은 1이다', async () => {
      const idOf = await select(31, 32);
      for (let i = 0; i < 7; i += 1) await finish(idOf(31));
      setNow('2026-12-21T01:00:00Z');

      const { data } = await clean([idOf(31), idOf(32)]);

      expect(data.boss.reducedCells).toBe(1);
      expect(data.isFirstKill).toBe(false);
    });

    it('15칸을 채우면 재운 것과 작은 트로피도 준다', async () => {
      const idOf = await select(31, 32);
      setNow('2026-12-21T00:00:00Z');
      for (let i = 0; i < 8; i += 1) await finish(idOf(31));
      setNow('2026-12-22T00:00:00Z');
      for (let i = 0; i < 5; i += 1) await finish(idOf(31));
      setNow('2026-12-23T00:00:00Z');

      const { data } = await clean([idOf(31), idOf(32)]);

      expect(data.boss).toEqual({
        reducedCells: 2,
        isDefeatedNow: true,
        reward: { code: 'small_trophy', name: '작은 트로피' },
      });
    });

    it('같은 requestId 는 동시에 와도, 나중에 와도 한 번만 기록하고 처음 결과를 준다', async () => {
      const idOf = await select(31, 32);
      const requestId = crypto.randomUUID();
      const choreIds = [idOf(31), idOf(32)];
      const responses = await Promise.all(
        Array.from({ length: 4 }, () => clean(choreIds, choreIds, requestId)),
      );
      setNow('2026-12-21T01:00:00Z');
      for (let i = 0; i < 4; i += 1) await finish(idOf(31));
      setNow('2026-12-29T00:00:00Z');
      responses.push(await clean(choreIds, choreIds, requestId));

      for (const response of responses) {
        expect(response).toEqual(responses[0]);
      }
      expect(responses[0]).toMatchObject({
        status: 201,
        data: {
          isFirstKill: true,
          boss: { reducedCells: 2 },
          trophy: { result: 'earned' },
        },
      });
      await expect(
        dataSource.query(
          `SELECT count(*)::int AS count FROM chore_records WHERE source = 'deep_cleaning'`,
        ),
      ).resolves.toEqual([{ count: 2 }]);
    });

    it('시계가 흐르는 중에도 한 대청소의 시각은 모두 같다', async () => {
      const idOf = await select(31, 32, 33);
      jest.useRealTimers();

      const { data } = await clean([idOf(31), idOf(32), idOf(33)]);

      expect(data).toMatchObject({
        isFirstKill: true,
        trophy: { result: 'earned' },
      });
      await expect(
        dataSource.query(
          `SELECT count(DISTINCT r.done_at)::int AS count, bool_and(r.done_at = d.finished_at) AS same
             FROM chore_records r JOIN deep_cleanings d ON d.id = r.deep_cleaning_id`,
        ),
      ).resolves.toEqual([{ count: 1, same: true }]);
    });

    it('대청소에서 한 기록은 되돌릴 수 없다', async () => {
      const idOf = await select(31);
      await clean([idOf(31)]);
      const { data } = await user.call('get', '/records?month=2026-12');

      const undo = await user.call('delete', `/records/${data.records[0].id}`);

      expect(undo).toMatchObject({
        status: 409,
        code: 'RECORD_FROM_DEEP_CLEANING',
      });
    });

    it('하는 사이에 삭제한 집안일도 기록한다', async () => {
      const idOf = await select(31, 32);
      await user.call('delete', `/chores/${idOf(31)}`);

      const { status, data } = await clean([idOf(31), idOf(32)]);

      expect(status).toBe(201);
      expect(data.boss.reducedCells).toBe(2);
    });

    it('잘못된 요청은 막고 아무것도 남기지 않는다', async () => {
      const idOf = await select(31, 32);
      const other = await E2eUser.create(app, 'other');
      const id = idOf(31);

      const responses = await Promise.all([
        clean([], []),
        clean([id], []),
        clean([id, id], [id]),
        clean([id], [id, id]),
        clean([id], [idOf(32)]),
        clean([id], [id], 'abc'),
        clean([id, 999], [id]),
        other.call('post', '/deep-cleanings', {
          requestId: crypto.randomUUID(),
          choreIds: [id],
          doneChoreIds: [id],
        }),
      ]);

      expect(responses.map(({ status }) => status)).toEqual([
        400, 400, 400, 400, 400, 400, 404, 404,
      ]);
      expect(responses[4].code).toBe('CHORE_NOT_IN_CHECKLIST');
      expect(responses[6].code).toBe('CHORE_NOT_FOUND');
      await expect(
        dataSource.query(
          'SELECT (SELECT count(*) FROM deep_cleanings)::int + (SELECT count(*) FROM chore_records)::int AS count',
        ),
      ).resolves.toEqual([{ count: 0 }]);
    });
  });
});
