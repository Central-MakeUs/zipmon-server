import migrationDataSource from 'src/database/data-source';
import { runSeed } from 'src/database/run-seed';

/** 이미 쓰던 사용자의 빨래가 셋으로 나뉘는지 본다. 앱을 띄우지 않고 마이그레이션만 돌린다. */
describe('빨래 나누기 마이그레이션 (e2e)', () => {
  beforeAll(async () => {
    await migrationDataSource.initialize();
    await migrationDataSource.dropDatabase();
    await migrationDataSource.runMigrations();
    await runSeed(migrationDataSource);
  });

  afterAll(async () => {
    await migrationDataSource.destroy();
  });

  it('널기에서 돌리기를 만들고, 되돌렸다가 다시 돌려도 된다', async () => {
    const run = (sql: string) => migrationDataSource.query<unknown[]>(sql);
    const migration = migrationDataSource.migrations.find(
      ({ name }) => name === 'SplitLaundry1798373000000',
    )!;
    const runner = migrationDataSource.createQueryRunner();
    await migration.down(runner);
    /** 나누기 전 시드의 순서로 되돌린다. 4번과 새로 넣는 44번의 순서가 잠시 겹친다. */
    await run(
      `UPDATE chore_templates SET sort = CASE id WHEN 4 THEN 3 WHEN 42 THEN 4 ELSE 5 END WHERE id IN (4, 42, 43)`,
    );
    await run(
      `INSERT INTO users (auth_provider, provider_uid) VALUES ('google', 'a'), ('google', 'b'), ('google', 'c')`,
    );
    await run(
      `INSERT INTO user_chores (user_id, zone_code, template_id, name, cycle_days, base_minutes, next_appear_on, last_done_at, deleted_at) VALUES
       (1, 'living_bed', 4, '빨래 돌리기·널기', 7, 10, '2026-12-30', '2026-12-23T00:00:00Z', NULL),
       (2, 'living_bed', 4, '수건 빨래', 5, 10, '2026-12-28', NULL, NULL),
       (3, 'living_bed', 4, '빨래 돌리기·널기', 5, 10, '2026-12-28', NULL, now())`,
    );

    await migration.up(runner);
    await runner.release();
    await runSeed(migrationDataSource);

    await expect(
      run(
        `SELECT id, name, sort FROM chore_templates WHERE zone_code = 'living_bed' ORDER BY sort`,
      ),
    ).resolves.toEqual([
      { id: 14, name: '침대 정리', sort: 1 },
      { id: 7, name: '이불 빨래', sort: 2 },
      { id: 44, name: '빨래 돌리기', sort: 3 },
      { id: 4, name: '빨래 널기', sort: 4 },
      { id: 42, name: '침대 시트 빨래', sort: 5 },
      { id: 43, name: '빨래 개기', sort: 6 },
    ]);
    await expect(
      run('SELECT count(*)::int AS count FROM chore_templates'),
    ).resolves.toEqual([{ count: 42 }]);
    await expect(
      run(
        `SELECT user_id, template_id, name, cycle_days, base_minutes, next_appear_on::text, last_done_at IS NOT NULL AS done
           FROM user_chores WHERE deleted_at IS NULL ORDER BY user_id, template_id`,
      ),
    ).resolves.toEqual(
      [
        [1, 4, '빨래 널기', 7, 10, '2026-12-30', true],
        [1, 44, '빨래 돌리기', 7, 5, '2026-12-30', true],
        [2, 4, '수건 빨래', 5, 10, '2026-12-28', false],
        [2, 44, '빨래 돌리기', 5, 5, '2026-12-28', false],
      ].map(([user_id, template_id, name, cycle, base, next, done]) => ({
        user_id,
        template_id,
        name,
        cycle_days: cycle,
        base_minutes: base,
        next_appear_on: next,
        done,
      })),
    );
  });

  it('엔티티와 마이그레이션의 구조가 같다', async () => {
    const { upQueries } = await migrationDataSource.driver
      .createSchemaBuilder()
      .log();

    expect(upQueries.map(({ query }) => query)).toEqual([]);
  });
});
