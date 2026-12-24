import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  And,
  EntityManager,
  FindOptionsWhere,
  LessThan,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import { ESTIMATE_RECORDS_LIMIT } from '../const/chore-estimate.const';
import { ChoreRecordModel } from '../entities/chore-record.entity';

@Injectable()
export class ChoreRecordsRepository {
  constructor(
    @InjectRepository(ChoreRecordModel)
    private readonly choreRecordsRepository: Repository<ChoreRecordModel>,
  ) {}

  async findOneBy(
    where: FindOptionsWhere<ChoreRecordModel>,
    manager?: EntityManager,
  ): Promise<ChoreRecordModel | null> {
    return this.repositoryOf(manager).findOne({ where });
  }

  async findByCleaningEventId(
    cleaningEventId: number,
    manager?: EntityManager,
  ): Promise<ChoreRecordModel[]> {
    return this.repositoryOf(manager).find({ where: { cleaningEventId } });
  }

  /** `start` 이상 `end` 미만. 오래된 것부터. 삭제한 집안일의 기록도 준다. */
  async findBetween(
    userId: number,
    start: Date,
    end: Date,
    manager?: EntityManager,
  ): Promise<ChoreRecordModel[]> {
    return this.repositoryOf(manager).find({
      where: { userId, doneAt: And(MoreThanOrEqual(start), LessThan(end)) },
      relations: { userChore: true },
      order: { doneAt: 'ASC', id: 'ASC' },
      withDeleted: true,
    });
  }

  /** 최근 것부터. */
  async findRecentByChoreId(
    userChoreId: number,
    limit: number,
    manager?: EntityManager,
  ): Promise<ChoreRecordModel[]> {
    return this.repositoryOf(manager).find({
      where: { userChoreId },
      order: { doneAt: 'DESC', id: 'DESC' },
      take: limit,
    });
  }

  async findLatestByUserId(userId: number): Promise<ChoreRecordModel | null> {
    return this.choreRecordsRepository.findOne({
      where: { userId },
      order: { doneAt: 'DESC', id: 'DESC' },
    });
  }

  async countByUserId(userId: number): Promise<number> {
    return this.choreRecordsRepository.count({ where: { userId } });
  }

  async existsByUserId(
    userId: number,
    manager?: EntityManager,
  ): Promise<boolean> {
    return this.repositoryOf(manager).exists({ where: { userId } });
  }

  /** 그 기록까지(그 기록 포함) 몇 개를 했는지. */
  async countUntil(
    record: ChoreRecordModel,
    manager?: EntityManager,
  ): Promise<number> {
    return this.repositoryOf(manager)
      .createQueryBuilder('record')
      .where('record.userId = :userId', { userId: record.userId })
      .andWhere('(record.doneAt, record.id) <= (:doneAt, :id)', {
        doneAt: record.doneAt,
        id: record.id,
      })
      .getCount();
  }

  /** 집안일마다 걸린 시간(초)을 최근 것부터 최대 3개. */
  async findRecentDurations(
    choreIds: number[],
    manager?: EntityManager,
  ): Promise<Map<number, number[]>> {
    if (choreIds.length === 0) return new Map();

    const rows = await this.repositoryOf(manager).query<
      { choreId: number; durations: number[] }[]
    >(
      `SELECT user_chore_id AS "choreId",
              array_agg(duration_sec ORDER BY rank) AS "durations"
         FROM (SELECT user_chore_id, duration_sec,
                      row_number() OVER (PARTITION BY user_chore_id ORDER BY done_at DESC, id DESC) AS rank
                 FROM chore_records
                WHERE user_chore_id = ANY($1) AND duration_sec IS NOT NULL) ranked
        WHERE rank <= $2
        GROUP BY user_chore_id`,
      [choreIds, ESTIMATE_RECORDS_LIMIT],
    );

    return new Map(rows.map((row) => [row.choreId, row.durations]));
  }

  /** 그 기록까지의 걸린 시간(초)을 최근 것부터 최대 3개. */
  async findDurationsUntil(
    record: ChoreRecordModel,
    manager?: EntityManager,
  ): Promise<number[]> {
    const rows = await this.repositoryOf(manager)
      .createQueryBuilder('record')
      .where('record.userChoreId = :choreId', { choreId: record.userChoreId })
      .andWhere('record.durationSec IS NOT NULL')
      .andWhere('(record.doneAt, record.id) <= (:doneAt, :id)', {
        doneAt: record.doneAt,
        id: record.id,
      })
      .orderBy('record.doneAt', 'DESC')
      .addOrderBy('record.id', 'DESC')
      .take(ESTIMATE_RECORDS_LIMIT)
      .getMany();

    return rows.map((row) => row.durationSec as number);
  }

  /**
   * 기록마다 같은 집안일의 바로 다음 기록에 적힌 `prev_next_appear_on`. 다음 기록이 없으면 표에 없다.
   * 날짜를 text 로 바꾸는 것은 pg 가 raw 쿼리의 date 를 서버 시간대의 `Date` 로 주기 때문이다.
   */
  async findFollowingAppearOn(
    recordIds: number[],
    manager?: EntityManager,
  ): Promise<Map<number, string | null>> {
    if (recordIds.length === 0) return new Map();

    const rows = await this.repositoryOf(manager).query<
      { id: number; appearOn: string | null }[]
    >(
      `SELECT record.id, following.prev_next_appear_on::text AS "appearOn"
         FROM chore_records record
         JOIN LATERAL (SELECT prev_next_appear_on
                         FROM chore_records
                        WHERE user_chore_id = record.user_chore_id
                          AND (done_at, id) > (record.done_at, record.id)
                        ORDER BY done_at, id
                        LIMIT 1) following ON true
        WHERE record.id = ANY($1)`,
      [recordIds],
    );

    return new Map(rows.map((row) => [row.id, row.appearOn]));
  }

  private repositoryOf(manager?: EntityManager): Repository<ChoreRecordModel> {
    return (
      manager?.getRepository(ChoreRecordModel) ?? this.choreRecordsRepository
    );
  }
}
