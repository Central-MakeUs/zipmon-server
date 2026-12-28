import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createE2eApp } from './create-e2e-app';
import { Data, E2eUser, setNow } from './e2e-user';

describe('chores (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let user: E2eUser;

  beforeAll(async () => {
    app = await createE2eApp();
    dataSource = app.get(DataSource);
  });

  beforeEach(async () => {
    /** 서울 2026-12-23(수) 09:00 */
    setNow('2026-12-23T00:00:00Z');
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    user = await E2eUser.create(app);
  });

  afterAll(async () => {
    jest.useRealTimers();
    await app.close();
  });

  /** 전체 화면의 요약과 모든 섹션의 집안일을 합친다. */
  const getToday = async (): Promise<Data> => {
    const [summary, today] = await Promise.all([
      user.call('get', '/chores/today/summary'),
      user.call('get', '/chores/today'),
    ]);

    return { ...summary.data, ...today.data };
  };
  const namesOf = (today: Data) =>
    (today.chores as { name: string }[]).map((chore) => chore.name);
  const finish = (choreId: number) =>
    user.call('post', `/chores/${choreId}/records`, {
      requestId: crypto.randomUUID(),
      source: 'already_done',
    });

  it('기본 집안일 42개를 로그인 없이 주고, 바뀌지 않았으면 304 다', async () => {
    const path = '/api/v1/chore-templates';
    const first = await request(app.getHttpServer()).get(path).expect(200);

    expect(first.body.data.choreTemplates).toHaveLength(42);
    await request(app.getHttpServer())
      .get(path)
      .set('If-None-Match', first.headers.etag)
      .expect(304);
  });

  describe('오늘의 집안일', () => {
    it('온보딩 전에 홈을 불러도 고른 날 바로 깨어난다', async () => {
      const before = await getToday();
      expect(before).toEqual({
        todoCount: 0,
        sections: [],
        zones: [],
        chores: [],
        nextWake: null,
      });

      const { data } = await user.call('put', '/chores/selection', {
        templateIds: [31, 35],
      });
      expect(data).toEqual({ choreCount: 2, isOnboarded: true });

      const today = await getToday();
      expect(today).toMatchObject({
        todoCount: 2,
        sections: [
          {
            sectionCode: 'bath',
            todoCount: 2,
            estimatedMinutes: 25,
          },
        ],
        zones: [
          {
            zoneCode: 'bath_toilet',
            awakeCount: 1,
            isNew: true,
            isGrown: false,
            standFurnitureCode: 'toilet',
          },
          /** 욕실 바닥 청소는 샤워부스에 걸려 있지만 그 가구는 샤워실 구역 것이다. */
          { zoneCode: 'bath_floor', standFurnitureCode: null },
        ],
        nextWake: null,
      });
      expect(today.chores[0]).toEqual({
        id: 1,
        name: '변기 청소',
        zoneCode: 'bath_toilet',
        status: 'new',
        overdueDays: 0,
        estimatedMinutes: 10,
        estimateBasis: 'base',
        lastDurationSec: null,
        steps: [
          '변기에 세제 뿌리기',
          '변기 안쪽 솔로 문지르기',
          '변좌와 겉면 닦고 물 내리기',
        ],
      });
    });

    it('하루 5구역까지만 깨우고, 끝내도 여섯 번째가 깨어나지 않는다', async () => {
      const idOf = await user.select(2, 1, 4, 8, 5, 13, 31, 19, 14);
      const first = await getToday();
      /** 예상 시간이 짧은 구역부터 다섯. 매일 하는 침대 정리·설거지는 세지 않는다. */
      expect(namesOf(first).sort()).toEqual(
        [
          '책상 닦기',
          '바닥 청소',
          '화장대 정리',
          '일반 쓰레기 버리기',
          '변기 청소',
          '설거지',
          '침대 정리',
        ].sort(),
      );

      await finish(idOf(2));
      const second = await getToday();
      expect(namesOf(second)).toHaveLength(6);
      expect(namesOf(second)).not.toContain('빨래 돌리기');

      /** 다음 날은 못 끝낸 네 구역이 먼저고, 남은 한 자리는 밀린 날과 시간이 같으므로 구역 순서가 앞선 쪽이다. */
      setNow('2026-12-24T00:00:00Z');
      const nextDay = namesOf(await getToday());
      expect(nextDay).toEqual(
        expect.arrayContaining([
          '빨래 돌리기',
          '빨래 널기',
          '변기 청소',
          '바닥 청소',
        ]),
      );
      expect(nextDay).not.toContain('창문·창틀 닦기');
    });

    it('밀린 날을 세고, 3일부터 커진다', async () => {
      const idOf = await user.select(31);
      await finish(idOf(31));

      setNow('2027-01-01T00:00:00Z');
      const twoDays = await getToday();
      expect(twoDays.chores[0]).toMatchObject({
        status: 'overdue',
        overdueDays: 2,
      });
      expect(twoDays.zones[0].isGrown).toBe(false);

      setNow('2027-01-02T00:00:00Z');
      const threeDays = await getToday();
      expect(threeDays.zones[0]).toMatchObject({ isGrown: true, isNew: false });
    });

    it.each([
      ['Pacific/Kiritimati', '2026-12-23'],
      ['Pacific/Pago_Pago', '2026-12-22'],
      ['America/New_York', '2026-12-22'],
    ])('%s 의 오늘은 %s 이다', async (timezone, date) => {
      await user.call('patch', '/users/me', { timezone });
      const idOf = await user.select(31);

      const today = await getToday();
      expect(today).toMatchObject({ todoCount: 1 });

      const { data } = await finish(idOf(31));
      const next = new Date(Date.parse(date) + 7 * 86_400_000)
        .toISOString()
        .slice(0, 10);
      expect(data.nextAppearOn).toBe(next);
      const after = await getToday();
      expect(after).toMatchObject({
        todoCount: 0,
        nextWake: { name: '변기 청소', wakeOn: next },
      });
    });

    it('오늘 할 일은 오래 지난 순, 내 집안일은 깨어 있는 것부터 깨어날 날 순이다', async () => {
      const idOf = await user.select(4, 2, 31, 32, 19);
      const setDate = (templateId: number, date: string) =>
        dataSource.query(
          'UPDATE user_chores SET next_appear_on = $1 WHERE template_id = $2',
          [date, templateId],
        );
      await setDate(31, '2026-12-20');
      await setDate(2, '2026-12-22');
      await setDate(32, '2026-12-25');
      await user.call('put', `/chores/${idOf(19)}/snooze`, { days: 3 });

      expect(namesOf(await getToday())).toEqual([
        '변기 청소',
        '책상 닦기',
        '빨래 돌리기',
        '빨래 널기',
      ]);
      const { data } = await user.call('get', '/chores');
      expect(
        (data.chores as { name: string; wakeOn: string | null }[]).map(
          ({ name, wakeOn }) => [name, wakeOn],
        ),
      ).toEqual([
        ['변기 청소', null],
        ['책상 닦기', null],
        ['빨래 돌리기', null],
        ['빨래 널기', null],
        ['세면대 닦기', '2026-12-25'],
        ['설거지', '2026-12-26'],
        ['빨래 개기', null],
      ]);
    });

    it('섹션을 고르면 그 섹션의 구역과 집안일만 준다', async () => {
      const idOf = await user.select(2, 8, 31, 32);
      await finish(idOf(8));

      const { data: summary } = await user.call('get', '/chores/today/summary');
      const { data: all } = await user.call('get', '/chores/today');
      const [living, kitchen, bath, unknown] = await Promise.all(
        ['living', 'kitchen', 'bath', 'nowhere'].map(async (sectionCode) => {
          const { data } = await user.call(
            'get',
            `/chores/today?sectionCode=${sectionCode}`,
          );

          return data;
        }),
      );

      expect(Object.keys(summary)).toEqual([
        'todoCount',
        'sections',
        'nextWake',
      ]);
      expect(Object.keys(all)).toEqual(['zones', 'chores']);
      expect(namesOf(bath).sort()).toEqual(['변기 청소', '세면대 닦기'].sort());
      expect([...living.zones, ...kitchen.zones, ...bath.zones]).toEqual(
        all.zones,
      );
      expect(
        [...namesOf(living), ...namesOf(kitchen), ...namesOf(bath)].sort(),
      ).toEqual(namesOf(all).sort());
      const parts: Record<string, Data> = { living, kitchen, bath };
      for (const section of summary.sections as Data[]) {
        const chores = parts[section.sectionCode as string].chores as {
          estimatedMinutes: number;
        }[];
        expect(section).toMatchObject({
          todoCount: chores.length,
          estimatedMinutes: chores.reduce((a, c) => a + c.estimatedMinutes, 0),
        });
      }
      expect(unknown).toEqual({ zones: [], chores: [] });
    });

    it('모두 잠든 섹션도 요약에 0개로 준다', async () => {
      const idOf = await user.select(31);
      await finish(idOf(31));

      const { data } = await user.call('get', '/chores/today/summary');

      expect(data).toMatchObject({
        todoCount: 0,
        sections: [{ sectionCode: 'bath', todoCount: 0, estimatedMinutes: 0 }],
        nextWake: { name: '변기 청소' },
      });
    });

    it('동시에 불러도 같은 답이다', async () => {
      await user.select(2, 1, 4, 8, 5, 13, 31);

      const responses = await Promise.all(
        Array.from({ length: 6 }, () => getToday()),
      );

      for (const response of responses) {
        expect(response).toEqual(responses[0]);
      }
    });
  });

  describe('기본 집안일 고르기', () => {
    it('빼면 삭제하고, 다시 고르면 같은 행을 템플릿 값으로 되살린다', async () => {
      const idOf = await user.select(31, 32);
      await user.call('patch', `/chores/${idOf(31)}`, { name: '내 변기' });
      await user.call('post', '/chores', {
        name: '어항 물 갈기',
        zoneCode: 'living_window',
        cycleDays: 14,
      });

      const removed = await user.call('put', '/chores/selection', {
        templateIds: [32],
      });
      expect(removed.data.choreCount).toBe(2);
      const gone = await user.call('get', `/chores/${idOf(31)}`);
      expect(gone.status).toBe(404);

      setNow('2026-12-25T00:00:00Z');
      const restoredIdOf = await user.select(31, 32);
      expect(restoredIdOf(31)).toBe(idOf(31));
      const { data } = await user.call('get', `/chores/${idOf(31)}`);
      expect(data).toMatchObject({
        name: '변기 청소',
        wakeOn: '2027-01-01',
      });
    });

    it('온보딩에서 고르면 당일, 그 뒤에 넣으면 주기 뒤에 깨어난다', async () => {
      await user.select(31);
      const idOf = await user.select(31, 32);

      await getToday();
      const first = await user.call('get', `/chores/${idOf(31)}`);
      const added = await user.call('get', `/chores/${idOf(32)}`);
      expect(first.data).toMatchObject({ status: 'new', wakeOn: null });
      expect(added.data.wakeOn).toBe('2026-12-26');
    });

    it.each([
      [404, { templateIds: [1, 999] }],
      [400, { templateIds: [1, 1] }],
      [400, { templateIds: ['1'] }],
      [400, { templateIds: [99999999999] }],
      [400, {}],
    ])('%i: %j', async (status, body) => {
      const response = await user.call('put', '/chores/selection', body);

      expect(response.status).toBe(status);
      const { data } = await user.call('get', '/chores');
      expect(data.chores).toEqual([]);
    });
  });

  describe('추가와 수정', () => {
    it('직접 추가하면 추가한 날 + 주기에 깨어난다', async () => {
      const created = await user.call('post', '/chores', {
        name: ' 어항 물 갈기 ',
        zoneCode: 'living_window',
        cycleDays: 14,
        steps: ['물 절반 빼기', '새 물 채우기'],
      });

      expect(created).toEqual({
        status: 201,
        data: {
          id: 1,
          templateId: null,
          name: '어항 물 갈기',
          zoneCode: 'living_window',
          status: 'asleep',
          overdueDays: 0,
          cycleDays: 14,
          lastDoneAt: null,
          wakeOn: '2027-01-06',
          baseMinutes: 10,
          estimatedMinutes: 10,
          estimateBasis: 'base',
          isDoneToday: false,
          lastDurationSec: null,
          steps: ['물 절반 빼기', '새 물 채우기'],
          recentRecords: [],
        },
      });
    });

    it('추천에서 추가하면 뺀 값은 템플릿을 쓰고, 두 번은 409 다', async () => {
      const add = () =>
        user.call('post', '/chores', { templateId: 31, cycleDays: 10 });

      const responses = await Promise.all([add(), add(), add()]);
      expect(responses.map(({ status }) => status).sort()).toEqual([
        201, 409, 409,
      ]);
      expect(responses.find(({ status }) => status === 409)!.code).toBe(
        'CHORE_ALREADY_ADDED',
      );
      const { data } = responses.find(({ status }) => status === 201)!;
      expect(data).toMatchObject({
        name: '변기 청소',
        cycleDays: 10,
        wakeOn: '2027-01-02',
      });

      const deleted = await user.call('delete', `/chores/${data.id}`);
      expect(deleted).toEqual({ status: 204, data: undefined });
      const again = await add();
      expect(again).toMatchObject({ status: 201, data: { id: data.id } });
    });

    const custom = { name: '물', zoneCode: 'living_desk', cycleDays: 1 };
    it.each([
      [400, { ...custom, name: undefined }],
      [400, { ...custom, name: '   ' }],
      [400, { ...custom, name: '가'.repeat(31) }],
      [400, { ...custom, cycleDays: 91 }],
      [400, { ...custom, cycleDays: 1.5 }],
      [400, { ...custom, baseMinutes: 181 }],
      [400, { ...custom, steps: ['1', '2', '3', '4', '5', '6'] }],
      [400, { ...custom, steps: [''] }],
    ])('%i: %j', async (status, body) => {
      const response = await user.call('post', '/chores', body);

      expect(response).toMatchObject({ status, code: 'BAD_REQUEST' });
    });

    it.each([
      [400, 'CHORE_STEPS_NOT_EDITABLE', { templateId: 31, steps: ['x'] }],
      [400, 'CHORE_CYCLE_NOT_EDITABLE', { templateId: 43, cycleDays: 3 }],
      [404, 'ZONE_NOT_FOUND', { ...custom, zoneCode: 'nowhere' }],
      [404, 'CHORE_TEMPLATE_NOT_FOUND', { templateId: 999 }],
    ])('%i %s: %j', async (status, code, body) => {
      const response = await user.call('post', '/chores', body);

      expect(response).toMatchObject({ status, code });
    });

    it('주기를 바꾸면 마지막으로 한 날부터 다시 세고, 한 적 없으면 그대로다', async () => {
      const idOf = await user.select(31, 32);
      await getToday();
      await finish(idOf(31));

      const done = await user.call('patch', `/chores/${idOf(31)}`, {
        cycleDays: 3,
      });
      const never = await user.call('patch', `/chores/${idOf(32)}`, {
        cycleDays: 30,
      });

      expect(done.data.wakeOn).toBe('2026-12-26');
      expect(never.data).toMatchObject({ status: 'new', wakeOn: null });
    });

    it('예상 시간은 추가할 때만 정하고, 뒤에는 바꿀 수 없다', async () => {
      const { data } = await user.call('post', '/chores', {
        ...custom,
        baseMinutes: 20,
      });
      expect(data.baseMinutes).toBe(20);

      const patched = await user.call('patch', `/chores/${data.id}`, {
        baseMinutes: 30,
      });
      expect(patched.status).toBe(400);
    });

    it('동작은 직접 추가한 집안일만 바꿀 수 있다', async () => {
      const idOf = await user.select(31);
      const { data: mine } = await user.call('post', '/chores', {
        ...custom,
        steps: ['하나'],
      });

      const template = await user.call('patch', `/chores/${idOf(31)}`, {
        steps: ['x'],
      });
      expect(template).toMatchObject({
        status: 400,
        code: 'CHORE_STEPS_NOT_EDITABLE',
      });
      const cleared = await user.call('patch', `/chores/${mine.id}`, {
        steps: [],
      });
      expect(cleared.data.steps).toEqual([]);
    });

    it('다른 사용자의 집안일은 모두 404 다', async () => {
      const idOf = await user.select(31);
      const other = await E2eUser.create(app, 'other');
      const path = `/chores/${idOf(31)}`;

      const responses = [
        await other.call('get', path),
        await other.call('patch', path, { name: '남의 것' }),
        await other.call('delete', path),
        await other.call('put', `${path}/snooze`, { days: 1 }),
        await other.call('post', `${path}/wake`),
        await other.call('post', `${path}/records`, {
          requestId: crypto.randomUUID(),
          source: 'already_done',
        }),
      ];

      expect(responses.map(({ status }) => status)).toEqual(Array(6).fill(404));
      expect(responses.map(({ code }) => code)).toEqual(
        Array(6).fill('CHORE_NOT_FOUND'),
      );
    });
  });

  describe('빨래', () => {
    const WASH = 44;
    const HANG = 4;
    const FOLD = 43;
    const getChore = async (id: number): Promise<Data> => {
      const { data } = await user.call('get', `/chores/${id}`);

      return data;
    };

    const getDate = async (templateId: number): Promise<string | null> => {
      const [row] = await dataSource.query<{ date: string | null }[]>(
        'SELECT next_appear_on::text AS date FROM user_chores WHERE template_id = $1',
        [templateId],
      );

      return row.date;
    };
    const getFoldDate = () => getDate(FOLD);
    const getDates = async () => [await getDate(WASH), await getDate(HANG)];
    const listOf = async () => {
      const { data } = await user.call('get', '/chores');

      return (data.chores as { templateId: number }[]).map(
        (chore) => chore.templateId,
      );
    };

    it('개기는 널기를 끝낸 다음 날 깨어난다', async () => {
      const idOf = await user.select(HANG);
      const waiting = await getChore(idOf(FOLD));
      expect(waiting).toMatchObject({
        status: 'asleep',
        cycleDays: null,
        wakeOn: null,
      });
      expect(namesOf(await getToday())).toEqual(['빨래 돌리기', '빨래 널기']);

      await finish(idOf(WASH));
      expect(await getFoldDate()).toBeNull();
      await finish(idOf(HANG));
      const evening = await getToday();
      expect(evening).toMatchObject({
        todoCount: 0,
        nextWake: { name: '빨래 개기', wakeOn: '2026-12-24' },
      });

      setNow('2026-12-24T00:00:00Z');
      expect(namesOf(await getToday())).toEqual(['빨래 개기']);
      const folded = await finish(idOf(FOLD));
      expect(folded.data.nextAppearOn).toBeNull();
      expect(await getFoldDate()).toBeNull();

      await user.call('delete', `/records/${folded.data.recordId}`);
      expect(await getFoldDate()).toBe('2026-12-24');
    });

    it('안 갰는데 다시 널면 날짜가 그대로고, 널기를 되돌리면 그 기록이 정한 날짜만 지운다', async () => {
      const idOf = await user.select(HANG);
      const first = await finish(idOf(HANG));
      setNow('2026-12-23T01:00:00Z');
      const sameDay = await finish(idOf(HANG));
      setNow('2026-12-28T00:00:00Z');
      const later = await finish(idOf(HANG));
      expect(await getFoldDate()).toBe('2026-12-24');

      await user.call('delete', `/records/${later.data.recordId}`);
      expect(await getFoldDate()).toBe('2026-12-24');
      await user.call('delete', `/records/${sameDay.data.recordId}`);
      expect(await getFoldDate()).toBe('2026-12-24');
      await user.call('delete', `/records/${first.data.recordId}`);
      expect(await getFoldDate()).toBeNull();
    });

    it('대청소에서 널기와 개기를 함께 끝내면, 지금 넌 빨래의 개기는 다음 날이다', async () => {
      const idOf = await user.select(HANG);
      const choreIds = [idOf(HANG), idOf(FOLD)];

      const { status } = await user.call('post', '/deep-cleanings', {
        requestId: crypto.randomUUID(),
        choreIds,
        doneChoreIds: choreIds,
      });

      expect(status).toBe(201);
      expect(await getFoldDate()).toBe('2026-12-24');
    });

    it('하나만 보내도 셋을 고르고, 모두 빼면 셋이 빠진다', async () => {
      const put = (templateIds: number[]) =>
        user.call('put', '/chores/selection', { templateIds });

      for (const templateIds of [[WASH], [HANG], [FOLD], [WASH, HANG, FOLD]]) {
        expect((await put(templateIds)).data.choreCount).toBe(3);
      }
      expect((await put([31])).data.choreCount).toBe(1);
    });

    it.each([WASH, HANG, FOLD])(
      '추천에서 %i번을 추가하거나 삭제하면 셋이 함께 움직인다',
      async (templateId) => {
        const add = () => user.call('post', '/chores', { templateId });
        const { data: added } = await add();
        expect(await listOf()).toEqual([WASH, HANG, FOLD]);
        expect(await getDates()).toEqual(['2026-12-28', '2026-12-28']);
        expect((await add()).status).toBe(409);

        await user.call('delete', `/chores/${added.id}`);
        expect(await listOf()).toEqual([]);
        await add();
        expect(await listOf()).toEqual([WASH, HANG, FOLD]);
      },
    );

    it('추가하면서 정한 주기는 돌리기와 널기가 같이 쓴다', async () => {
      await user.call('post', '/chores', { templateId: WASH, cycleDays: 3 });

      expect(await getDates()).toEqual(['2026-12-26', '2026-12-26']);
    });

    it('둘의 다음 등장일은 널기를 끝낸 날부터 센다', async () => {
      const idOf = await user.select(HANG);
      await getToday();
      await finish(idOf(WASH));
      expect(await getDates()).toEqual(['2026-12-28', '2026-12-23']);

      setNow('2026-12-24T00:00:00Z');
      expect(namesOf(await getToday())).toEqual(['빨래 널기']);
      const hung = await finish(idOf(HANG));
      expect(await getDates()).toEqual(['2026-12-29', '2026-12-29']);

      await user.call('delete', `/records/${hung.data.recordId}`);
      expect(await getDates()).toEqual(['2026-12-28', '2026-12-23']);
    });

    it('돌리기를 안 적고 널기만 끝내도 같은 날로 가고, 되돌리면 같은 날로 돌아온다', async () => {
      const idOf = await user.select(HANG);
      const hung = await finish(idOf(HANG));
      expect(await getDates()).toEqual(['2026-12-28', '2026-12-28']);

      await user.call('delete', `/records/${hung.data.recordId}`);
      expect(await getDates()).toEqual(['2026-12-23', '2026-12-23']);
    });

    it('널기까지 끝낸 뒤 돌리기만 되돌려도 다음 등장일은 널기와 같다', async () => {
      const idOf = await user.select(HANG);
      const washed = await finish(idOf(WASH));
      await finish(idOf(HANG));

      await user.call('delete', `/records/${washed.data.recordId}`);

      expect(await getDates()).toEqual(['2026-12-28', '2026-12-28']);
    });

    it.each([WASH, HANG])(
      '%i번의 주기를 바꾸면 둘이 함께 바뀐다',
      async (templateId) => {
        const idOf = await user.select(HANG);
        const patch = (cycleDays: number) =>
          user.call('patch', `/chores/${idOf(templateId)}`, { cycleDays });

        await patch(4);
        expect(await getDates()).toEqual(['2026-12-23', '2026-12-23']);
        await finish(idOf(WASH));
        await patch(6);
        /** 돌리고 아직 안 널었으면 널기는 그대로 남는다. */
        expect(await getDates()).toEqual(['2026-12-29', '2026-12-23']);
        await finish(idOf(HANG));
        await patch(10);
        expect(await getDates()).toEqual(['2027-01-02', '2027-01-02']);
        for (const id of [WASH, HANG]) {
          expect(await getChore(idOf(id))).toMatchObject({ cycleDays: 10 });
        }
      },
    );

    it.each([WASH, HANG])(
      '%i번을 미루거나 깨우면 둘이 함께 움직인다',
      async (templateId) => {
        const idOf = await user.select(HANG);
        await getToday();
        const path = `/chores/${idOf(templateId)}`;

        await user.call('put', `${path}/snooze`, { days: 3 });
        expect((await getToday()).todoCount).toBe(0);
        for (const id of [WASH, HANG]) {
          expect(await getChore(idOf(id))).toMatchObject({
            wakeOn: '2026-12-26',
          });
        }

        await user.call('post', `${path}/wake`);
        expect(namesOf(await getToday())).toEqual(['빨래 돌리기', '빨래 널기']);
      },
    );

    it('직접 깨울 수 있고, 주기는 정할 수 없다', async () => {
      const idOf = await user.select(HANG);
      await getToday();

      const woken = await user.call('post', `/chores/${idOf(FOLD)}/wake`);
      expect(woken).toMatchObject({ status: 200, data: { overdueDays: 0 } });
      expect((await getToday()).todoCount).toBe(3);
      const patched = await user.call('patch', `/chores/${idOf(FOLD)}`, {
        cycleDays: 3,
      });
      expect(patched.status).toBe(400);
      const renamed = await user.call('patch', `/chores/${idOf(FOLD)}`, {
        name: '수건 개기',
      });
      expect(renamed.data).toMatchObject({
        name: '수건 개기',
        cycleDays: null,
      });
    });
  });

  describe('미루기와 깨우기', () => {
    it('미루면 자고, 지금 깨우면 미루기 전과 같다', async () => {
      const idOf = await user.select(31);
      const before = await getToday();
      const path = `/chores/${idOf(31)}/snooze`;

      const snoozed = await user.call('put', path, { days: 3 });
      expect(snoozed.data).toEqual({ id: 1, snoozedUntil: '2026-12-26' });
      const asleep = await getToday();
      expect(asleep).toMatchObject({
        todoCount: 0,
        zones: [{ awakeCount: 0 }],
        nextWake: { wakeOn: '2026-12-26' },
      });

      await user.call('post', `/chores/${idOf(31)}/wake`);
      expect(await getToday()).toEqual(before);
      const invalid = await user.call('put', path, { days: 2 });
      expect(invalid.status).toBe(400);
    });

    it('미룬 뒤 다시 깨어나면 원래 등장일부터 센다', async () => {
      const idOf = await user.select(31);
      await finish(idOf(31));
      setNow('2026-12-30T00:00:00Z');
      await user.call('put', `/chores/${idOf(31)}/snooze`, { days: 3 });

      setNow('2027-01-02T00:00:00Z');
      const today = await getToday();

      expect(today.chores[0]).toMatchObject({ overdueDays: 3 });
    });

    it('미뤄 둔 집안일을 끝내면 미루기가 풀려 다음 주기에 깨어난다', async () => {
      const idOf = await user.select(19);
      await user.call('put', `/chores/${idOf(19)}/snooze`, { days: 7 });
      await finish(idOf(19));

      const { data } = await user.call('get', `/chores/${idOf(19)}`);
      expect(data).toMatchObject({
        wakeOn: '2026-12-24',
      });
      setNow('2026-12-24T00:00:00Z');
      const nextDay = await getToday();
      expect(namesOf(nextDay)).toEqual(['설거지']);
    });

    it('한 번도 안 한 것을 미리 깨우면 new 고, 안 하고 하루가 지나면 다시 잔다', async () => {
      const { data: chore } = await user.call('post', '/chores', {
        name: '어항',
        zoneCode: 'living_window',
        cycleDays: 14,
      });
      await user.select();
      await getToday();

      const woken = await user.call('post', `/chores/${chore.id}/wake`);
      expect(woken).toMatchObject({ status: 200, data: { status: 'new' } });
      const again = await user.call('post', `/chores/${chore.id}/wake`);
      expect(again.status).toBe(200);
      const today = await getToday();
      expect(today.todoCount).toBe(1);

      setNow('2026-12-24T00:00:00Z');
      const nextDay = await getToday();
      expect(nextDay.todoCount).toBe(0);
    });

    it('오늘 이미 한 집안일은 깨울 수 없고, 전에 한 것을 미리 깨우면 today 다', async () => {
      const idOf = await user.select(31);
      await finish(idOf(31));
      const path = `/chores/${idOf(31)}/wake`;

      const sameDay = await user.call('post', path);
      expect(sameDay).toMatchObject({
        status: 409,
        code: 'CHORE_ALREADY_DONE_TODAY',
      });
      setNow('2026-12-24T00:00:00Z');
      const nextDay = await user.call('post', path);
      expect(nextDay.data).toMatchObject({ status: 'today', overdueDays: 0 });
    });
  });

  it('내 방은 섹션과 화분을 주고, 7일이 지나면 숙이며, 핀 꽃은 선반으로 간다', async () => {
    const idOf = await user.select(31);
    const empty = await user.call('get', '/users/me/room');
    expect(empty.data).toEqual({
      sectionCodes: ['living', 'kitchen', 'bath'],
      plant: { stage: 'seed', flowerCode: null, isWithered: false },
    });

    /** 같은 날 여러 개를 해도 하루다. 서울 12-23 ~ 12-25 */
    for (const day of ['23', '24', '25']) {
      setNow(`2026-12-${day}T00:00:00Z`);
      await finish(idOf(31));
      await finish(idOf(31));
    }
    setNow('2027-01-01T00:00:00Z');
    const withered = await user.call('get', '/users/me/room');
    expect(withered.data.plant).toEqual({
      stage: 'sprout',
      flowerCode: null,
      isWithered: true,
    });

    for (const day of ['01', '02', '03', '04', '05', '06']) {
      setNow(`2027-01-${day}T00:00:00Z`);
      await finish(idOf(31));
    }
    const flower = await user.call('get', '/users/me/room');
    expect(flower.data.plant).toEqual({
      stage: 'flower',
      flowerCode: 'tulip',
      isWithered: false,
    });
    const before = await user.call('get', '/rewards');
    expect(before.data.rewards).toEqual([]);

    /** 서울 2027-01-09 00:00. 핀 날부터 4일째다. */
    setNow('2027-01-08T15:00:00Z');
    const next = await user.call('get', '/users/me/room');
    expect(next.data.plant).toMatchObject({ stage: 'seed', flowerCode: null });
    const { data } = await user.call('get', '/rewards');
    expect(data.rewards).toEqual([
      {
        code: 'tulip',
        kind: 'flower',
        name: '튤립 화분',
        count: 1,
        lastEarnedAt: '2027-01-08T15:00:00.000Z',
      },
    ]);
  });
});
