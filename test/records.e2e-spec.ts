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
      const idOf = await user.select(31);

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
          plant: { stage: 'basic', isStageUp: false },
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
      const idOf = await user.select(31, 32);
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
      expect(reused.status).toBe(409);
    });

    it.each([
      [{ source: 'timer' }],
      [{ source: 'timer', durationSec: 0 }],
      [{ source: 'already_done', durationSec: 10 }],
      [{ source: 'deep_cleaning' }],
      [{ source: 'already_done', requestId: 'abc' }],
    ])('%j 는 400 이다', async (body) => {
      const idOf = await user.select(31);

      const { status } = await user.call(
        'post',
        `/chores/${idOf(31)}/records`,
        { requestId: crypto.randomUUID(), ...body },
      );

      expect(status).toBe(400);
    });

    it('10번째에 화분이 자란다', async () => {
      const idOf = await user.select(31);
      for (let i = 0; i < 9; i += 1) await finish(idOf(31));

      const tenth = await finish(idOf(31));
      const eleventh = await finish(idOf(31));

      expect(tenth.data.plant).toEqual({ stage: 'growing', isStageUp: true });
      expect(eleventh.data.plant).toEqual({
        stage: 'growing',
        isStageUp: false,
      });
    });
  });

  describe('되돌리기', () => {
    it('가장 최근 기록만 되돌리고, 직전 상태로 돌아간다', async () => {
      const idOf = await user.select(31);
      await finish(idOf(31));
      setNow('2026-12-23T00:00:00Z');
      await finish(idOf(31));

      const old = await user.call('delete', '/records/1');
      expect(old.status).toBe(409);
      const undone = await user.call('delete', '/records/2');
      expect(undone).toEqual({ status: 200, data: null });
      const once = await user.call('get', `/chores/${idOf(31)}`);
      expect(once.data).toMatchObject({
        lastDoneAt: '2026-12-21T00:00:00.000Z',
        wakeOn: '2026-12-28',
      });
      const current = await user.call('get', '/bosses/current');
      expect(current.data.boss.remainingCells).toBe(9);
      await user.call('delete', '/records/1');
      const never = await user.call('get', `/chores/${idOf(31)}`);
      expect(never.data.lastDoneAt).toBeNull();
      await expect(
        dataSource.query('SELECT next_appear_on::text FROM user_chores'),
      ).resolves.toEqual([{ next_appear_on: '2026-12-21' }]);
      const missing = await user.call('delete', '/records/1');
      expect(missing.status).toBe(404);
    });

    it('첫 처치를 되돌리면 다음 처치가 다시 첫 처치다', async () => {
      const idOf = await user.select(31, 32);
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
      const idOf = await user.select(31);
      await finish(idOf(31));
      const other = await E2eUser.create(app, 'other');

      const { status } = await other.call('delete', '/records/1');

      expect(status).toBe(404);
    });
  });

  describe('한 달 기록', () => {
    it('현지 날짜로 달을 나누고, 기록마다 그때의 다음 등장일을 준다', async () => {
      const idOf = await user.select(31, 32);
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
    /** 월·화 4개씩, 수요일에 2개를 끝내 10칸을 채운다. */
    const defeat = async (choreId: number) => {
      const requestId = crypto.randomUUID();
      for (const day of ['21', '22']) {
        setNow(`2026-12-${day}T00:00:00Z`);
        for (let i = 0; i < 5; i += 1) await finish(choreId);
      }
      setNow('2026-12-23T00:00:00Z');
      await finish(choreId);
      setNow('2026-12-23T01:00:00Z');
      const last = await finish(choreId, 60, requestId);

      return { last, requestId };
    };

    it('하루 4칸까지만 줄이고, 0이 되면 재우고 트로피를 준다', async () => {
      const idOf = await user.select(31);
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
        totalCells: 10,
        remainingCells: 0,
        todayRemainingCells: 0,
        defeatedAt: '2026-12-23T01:00:00.000Z',
        reward: {
          code: 'small_trophy',
          name: '작은 트로피',
          earnedAt: '2026-12-23T01:00:00.000Z',
        },
      });

      /** 하루 4칸을 넘긴 것과 다 채운 뒤에 한 것은 빠진다. */
      const filled = await user.call('get', '/bosses/current/cells');
      expect(filled.data).toEqual({
        weekStart: '2026-12-21',
        weekEnd: '2026-12-27',
        cells: [
          ...Array<string>(4).fill('2026-12-21'),
          ...Array<string>(4).fill('2026-12-22'),
          ...Array<string>(2).fill('2026-12-23'),
        ].map((doneOn, index) => ({
          cellNo: index + 1,
          choreName: '변기 청소',
          doneOn,
        })),
      });
      const summary = await user.call('get', '/weekly-summaries/2026-12-21');
      expect(summary.data.boss).toEqual({
        totalCells: 10,
        filledCells: 10,
        defeatedAt: '2026-12-23T01:00:00.000Z',
      });
    });

    it('되돌려서 칸이 덜 차면 재운 것과 트로피를 취소하고, 다시 채우면 다시 준다', async () => {
      const idOf = await user.select(31);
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
      const idOf = await user.select(31);
      const { last } = await defeat(idOf(31));
      setNow('2026-12-28T00:00:00Z');
      await user.call('get', '/bosses/current');

      await user.call('delete', `/records/${last.data.recordId}`);

      const summary = await user.call('get', '/weekly-summaries/2026-12-21');
      expect(summary.data.boss).toEqual({
        totalCells: 10,
        filledCells: 9,
        defeatedAt: null,
      });
      await expect(
        dataSource.query(
          'SELECT status FROM weekly_bosses ORDER BY week_start',
        ),
      ).resolves.toEqual([{ status: 'expired' }, { status: 'active' }]);
    });

    it('대청소의 체크를 취소해도 재운 것을 취소한다', async () => {
      const idOf = await user.select(31, 32);
      for (const day of ['21', '22']) {
        setNow(`2026-12-${day}T00:00:00Z`);
        for (let i = 0; i < 4; i += 1) await finish(idOf(31));
      }
      setNow('2026-12-23T00:00:00Z');
      const choreIds = [idOf(31), idOf(32)];
      const deepCleaning = await user.call('post', '/deep-cleanings', {
        choreIds,
      });
      const path = `/deep-cleanings/${deepCleaning.data.id}/checks`;
      await user.call('put', `${path}/${idOf(31)}`);
      const checked = await user.call('put', `${path}/${idOf(32)}`);
      expect(checked.data.record.boss.isDefeatedNow).toBe(true);

      await user.call('delete', `${path}/${idOf(32)}`);

      const { data } = await user.call('get', '/bosses/current');
      expect(data.boss).toMatchObject({ status: 'active', remainingCells: 1 });
    });

    it('못 재우면 지난주 요약에 채운 칸을 주고, 새 몬스터는 10칸부터다', async () => {
      const idOf = await user.select(31);
      for (let i = 0; i < 5; i += 1) await finish(idOf(31));
      const { data: active } = await user.call('get', '/bosses/current');
      expect(active.boss).toMatchObject({
        status: 'active',
        remainingCells: 6,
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
            remainingCells: 10,
            todayRemainingCells: 4,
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
        doneCount: 5,
        activeDates: ['2026-12-21'],
        boss: { totalCells: 10, filledCells: 4, defeatedAt: null },
      });
      await expect(
        dataSource.query(
          'SELECT status FROM weekly_bosses ORDER BY week_start',
        ),
      ).resolves.toEqual([{ status: 'expired' }, { status: 'active' }]);
    });

    it('한 주 요약은 많이 한 3개와 나머지를 준다', async () => {
      const idOf = await user.select(31, 32, 33, 34);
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
        boss: { totalCells: 10, filledCells: 4, defeatedAt: null },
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
    const start = async (...choreIds: number[]) => {
      const { data } = await user.call('post', '/deep-cleanings', { choreIds });

      return data.id as number;
    };

    it('예약하고, 시작하고, 체크하고, 끝내면 트로피를 받는다', async () => {
      const idOf = await user.select(31, 32, 33, 34);
      const choreIds = [idOf(33), idOf(31), idOf(32), idOf(34)];
      const none = await user.call('get', '/deep-cleanings/current');
      expect(none).toEqual({ status: 200, data: null });

      const created = await user.call('post', '/deep-cleanings', {
        choreIds,
        scheduledAt: '2026-12-22T10:00:00+09:00',
      });
      expect(created).toMatchObject({
        status: 201,
        data: {
          status: 'scheduled',
          scheduledAt: '2026-12-22T01:00:00.000Z',
          startedAt: null,
          checkedCount: 0,
          totalCount: 4,
        },
      });
      expect(
        (created.data.items as { choreId: number }[]).map((i) => i.choreId),
      ).toEqual(choreIds);

      const path = `/deep-cleanings/${created.data.id}`;
      const started = await user.call('post', `${path}/start`);
      expect(started).toMatchObject({
        status: 200,
        data: { status: 'in_progress' },
      });

      const checked = await user.call('put', `${path}/checks/${idOf(31)}`);
      expect(checked.data).toMatchObject({
        checkedCount: 1,
        totalCount: 4,
        record: {
          nextAppearOn: '2026-12-28',
          nextEstimateBasis: 'base',
          isFirstKill: true,
          boss: { isDefeatedNow: false, reward: null },
        },
      });
      const again = await user.call('put', `${path}/checks/${idOf(31)}`);
      expect(again.data).toEqual(checked.data);

      const tooFew = await user.call('delete', path);
      expect(tooFew.status).toBe(409);
      await user.call('put', `${path}/checks/${idOf(32)}`);
      const unchecked = await user.call('delete', `${path}/checks/${idOf(32)}`);
      expect(unchecked.data).toEqual({ checkedCount: 1, totalCount: 4 });
      const noop = await user.call('delete', `${path}/checks/${idOf(32)}`);
      expect(noop.data).toEqual({ checkedCount: 1, totalCount: 4 });
      await user.call('put', `${path}/checks/${idOf(33)}`);

      const finished = await user.call('post', `${path}/finish`);
      expect(finished).toEqual({
        status: 200,
        data: {
          id: created.data.id,
          finishedAt: '2026-12-21T00:00:00.000Z',
          checkedCount: 2,
          totalCount: 4,
          boss: {
            reducedCells: 2,
            remainingCells: 8,
            totalCells: 10,
            status: 'active',
          },
          trophy: {
            result: 'earned',
            reward: { code: 'deep_cleaning_trophy', name: '대청소 트로피' },
          },
        },
      });
    });

    it('같은 달에 또 하면 already_earned, 절반을 못 채우면 not_enough 다', async () => {
      const idOf = await user.select(31, 32, 33);
      const run = async (...choreIds: number[]) => {
        const id = await start(...choreIds);
        await user.call('put', `/deep-cleanings/${id}/checks/${choreIds[0]}`);
        const { data } = await user.call(
          'post',
          `/deep-cleanings/${id}/finish`,
        );

        return data.trophy.result as string;
      };

      const results = [
        await run(idOf(31), idOf(32), idOf(33)),
        await run(idOf(32)),
        await run(idOf(33)),
      ];
      setNow('2027-01-05T00:00:00Z');
      results.push(await run(idOf(31)));

      expect(results).toEqual([
        'not_enough',
        'earned',
        'already_earned',
        'earned',
      ]);
    });

    it('오늘 이미 3칸을 줄였으면 둘을 체크해도 대청소가 줄인 칸은 1이다', async () => {
      const idOf = await user.select(31, 32);
      for (let i = 0; i < 3; i += 1) await finish(idOf(31));
      const id = await start(idOf(31), idOf(32));
      await user.call('put', `/deep-cleanings/${id}/checks/${idOf(31)}`);
      await user.call('put', `/deep-cleanings/${id}/checks/${idOf(32)}`);

      const { data } = await user.call('post', `/deep-cleanings/${id}/finish`);

      expect(data.boss).toMatchObject({ reducedCells: 1, remainingCells: 6 });
    });

    it('대청소 기록은 체크 취소로만 지우고, 그 뒤에 또 했으면 취소할 수 없다', async () => {
      const idOf = await user.select(31);
      const id = await start(idOf(31));
      const { data } = await user.call(
        'put',
        `/deep-cleanings/${id}/checks/${idOf(31)}`,
      );

      const undo = await user.call(
        'delete',
        `/records/${data.record.recordId}`,
      );
      expect(undo.status).toBe(409);
      setNow('2026-12-21T01:00:00Z');
      await finish(idOf(31));
      const uncheck = await user.call(
        'delete',
        `/deep-cleanings/${id}/checks/${idOf(31)}`,
      );
      expect(uncheck.status).toBe(409);
    });

    it('도중에 삭제한 집안일도 보이고 체크할 수 있다', async () => {
      const idOf = await user.select(31);
      const id = await start(idOf(31));
      await user.call('delete', `/chores/${idOf(31)}`);

      const current = await user.call('get', '/deep-cleanings/current');
      const checked = await user.call(
        'put',
        `/deep-cleanings/${id}/checks/${idOf(31)}`,
      );

      expect(current.data.items).toMatchObject([{ name: '변기 청소' }]);
      expect(checked).toMatchObject({
        status: 200,
        data: { record: { nextAppearOn: null } },
      });
    });

    it('동시에 만들면 하나만 생기고, 잘못된 요청은 막는다', async () => {
      const idOf = await user.select(31, 32);
      const other = await E2eUser.create(app, 'other');
      const create = (body: object) =>
        user.call('post', '/deep-cleanings', body);
      const choreIds = [idOf(31)];

      const statuses = await Promise.all([
        create({ choreIds: [] }),
        create({ choreIds: [1, 1] }),
        create({ choreIds, scheduledAt: '2026-12-20T00:00:00Z' }),
        create({ choreIds, scheduledAt: '2026-12-26T00:00:00' }),
        create({ choreIds, scheduledAt: '2026-13-45T00:00:00Z' }),
        create({ choreIds: [999] }),
        other.call('post', '/deep-cleanings', { choreIds }),
      ]);
      expect(statuses.map(({ status }) => status)).toEqual([
        400, 400, 400, 400, 400, 404, 404,
      ]);

      const created = await Promise.all(
        Array.from({ length: 4 }, () => create({ choreIds })),
      );
      expect(created.map(({ status }) => status).sort()).toEqual([
        201, 409, 409, 409,
      ]);
      const { id } = created.find(({ status }) => status === 201)!.data;
      const stolen = await other.call('post', `/deep-cleanings/${id}/finish`);
      expect(stolen.status).toBe(404);
      const notListed = await user.call(
        'put',
        `/deep-cleanings/${id}/checks/${idOf(32)}`,
      );
      expect(notListed.status).toBe(404);
    });

    /** deep-cleanings.md 의 "상태에 따라 할 수 있는 일" 표. 순서는 시작, 체크, 체크 취소, 끝내기, 그만두기. */
    it.each([
      ['scheduled', [200, 409, 409, 409, 200]],
      ['in_progress', [409, 200, 200, 409, 200]],
      ['finished', [409, 409, 409, 409, 409]],
      ['cancelled', [409, 409, 409, 409, 409]],
    ])('%s 에서 할 수 있는 일', async (status, expected) => {
      const idOf = await user.select(31);
      const actions = [
        ['post', '/start'],
        ['put', `/checks/${idOf(31)}`],
        ['delete', `/checks/${idOf(31)}`],
        ['post', '/finish'],
        ['delete', ''],
      ] as const;

      const statuses: number[] = [];
      for (const [method, path] of actions) {
        await dataSource.query('DELETE FROM chore_records');
        await dataSource.query('DELETE FROM deep_cleanings');
        const [{ id }] = await dataSource.query<{ id: number }[]>(
          `INSERT INTO deep_cleanings (user_id, status, chore_ids)
           VALUES ($1, $2, $3) RETURNING id`,
          [user.id, status, [idOf(31)]],
        );
        const response = await user.call(
          method,
          `/deep-cleanings/${id}${path}`,
        );
        statuses.push(response.status);
      }

      expect(statuses).toEqual(expected);
    });
  });
});
