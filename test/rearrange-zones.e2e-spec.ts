import migrationDataSource from 'src/database/data-source';
import { runSeed } from 'src/database/run-seed';

/** 이미 쓰던 사용자의 집안일이 새 구역으로 옮겨지는지 본다. 앱을 띄우지 않고 마이그레이션만 돌린다. */
describe('구역 재배치 마이그레이션 (e2e)', () => {
  const run = (sql: string) => migrationDataSource.query<unknown[]>(sql);

  beforeAll(async () => {
    await migrationDataSource.initialize();
    await migrationDataSource.dropDatabase();
    await migrationDataSource.runMigrations();
    await runSeed(migrationDataSource);
  });

  afterAll(async () => {
    await migrationDataSource.destroy();
  });

  it('없어지는 구역과 집안일을 정리하고, 되돌렸다가 다시 돌려도 된다', async () => {
    const migration = migrationDataSource.migrations.find(
      ({ name }) => name === 'RearrangeZones1798790400000',
    )!;
    const runner = migrationDataSource.createQueryRunner();
    await migration.down(runner);
    /** 이전 시드에만 있던 행. */
    await run(
      `INSERT INTO furniture (code, zone_code, name, stand_order) VALUES ('sofa', 'living_floor', '소파', 2)`,
    );
    await run(
      `INSERT INTO chore_templates (id, zone_code, furniture_code, name, cycle_days, base_minutes, steps, sort) VALUES
       (16, 'living_floor', 'sofa', '소파·쿠션 정리', 7, 5, '{}', 2),
       (28, 'kitchen_sink', 'sink', '수세미·행주 교체', 14, 5, '{}', 3)`,
    );
    await run(
      `INSERT INTO users (auth_provider, provider_uid) VALUES ('google', 'a')`,
    );
    await run(
      `INSERT INTO user_chores (id, user_id, zone_code, template_id, furniture_code, name, cycle_days, base_minutes, deleted_at) VALUES
       (1, 1, 'living_bed', 4, 'washer', '빨래 널기', 5, 10, NULL),
       (2, 1, 'bath_floor', 44, 'washer', '빨래 돌리기', 5, 5, NULL),
       (3, 1, 'living_window', 17, 'plant', '화분 물주기', 3, 5, NULL),
       (4, 1, 'living_trash', 15, 'shoe_rack', '현관 신발 정리', 7, 5, NULL),
       (5, 1, 'kitchen_trash', 20, 'food_waste_bin', '음식물쓰레기', 3, 5, now()),
       (6, 1, 'living_window', NULL, NULL, '어항 물 갈기', 7, 10, NULL),
       (7, 1, 'living_floor', 16, 'sofa', '소파·쿠션 정리', 7, 5, NULL),
       (8, 1, 'living_bed', NULL, NULL, '인형 빨래', 30, 10, NULL)`,
    );
    await run(
      `INSERT INTO chore_records (user_id, user_chore_id, source, done_at) VALUES (1, 7, 'already_done', now())`,
    );

    await migration.up(runner);
    await runner.release();
    await runSeed(migrationDataSource);

    const rows = (await run(
      `SELECT id, zone_code, template_id, deleted_at IS NOT NULL AS gone FROM user_chores ORDER BY id`,
    )) as Record<string, unknown>[];
    expect(rows.map((row) => Object.values(row))).toEqual([
      [1, 'kitchen_laundry', 4, false],
      /** 사용자가 직접 옮긴 구역은 그대로다. */
      [2, 'bath_floor', 44, false],
      [3, 'living_desk', 17, false],
      [4, 'living_floor', 15, false],
      [5, 'kitchen_sink', 20, true],
      [6, 'living_desk', null, false],
      [7, 'living_floor', null, true],
      [8, 'living_bed', null, false],
    ]);
    await expect(
      run(
        `SELECT (SELECT count(*)::int FROM zones) AS zones, (SELECT count(*)::int FROM furniture) AS furniture,
                (SELECT count(*)::int FROM chore_templates) AS templates, (SELECT count(*)::int FROM chore_records) AS records`,
      ),
    ).resolves.toEqual([
      { zones: 17, furniture: 25, templates: 40, records: 1 },
    ]);
  });
});
