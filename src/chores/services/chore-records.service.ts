import { Injectable } from '@nestjs/common';
import {
  addDays,
  getLocalDate,
  getStartOfLocalDate,
} from 'src/common/utils/local-date';
import { EntityManager } from 'typeorm';
import { getPlantState, PlantState } from '../const/plant.const';
import { ChoreEstimate, getChoreEstimate } from '../const/chore-estimate.const';
import { ChoreRecordModel } from '../entities/chore-record.entity';
import { UserChoreModel } from '../entities/user-chore.entity';
import { ChoreRecordsRepository } from '../repositories/chore-records.repository';

/** 처치 기록을 읽는 곳. 만들고 지우는 것은 `records` 모듈이 한다. */
@Injectable()
export class ChoreRecordsService {
  constructor(
    private readonly choreRecordsRepository: ChoreRecordsRepository,
  ) {}

  async findRecordById(
    id: number,
    userId: number,
    manager?: EntityManager,
  ): Promise<ChoreRecordModel | null> {
    return this.choreRecordsRepository.findOneBy({ id, userId }, manager);
  }

  async existsRecord(
    userId: number,
    manager?: EntityManager,
  ): Promise<boolean> {
    return this.choreRecordsRepository.existsByUserId(userId, manager);
  }

  async findRecordByRequestId(
    requestId: string,
    userId: number,
    manager?: EntityManager,
  ): Promise<ChoreRecordModel | null> {
    return this.choreRecordsRepository.findOneBy(
      { requestId, userId },
      manager,
    );
  }

  async findRecordsByDeepCleaningId(
    deepCleaningId: number,
    manager?: EntityManager,
  ): Promise<ChoreRecordModel[]> {
    return this.choreRecordsRepository.findByDeepCleaningId(
      deepCleaningId,
      manager,
    );
  }

  /** 현지 날짜로 `from` 부터 `to` 까지(둘 다 포함). 오래된 것부터. */
  async findRecordsBetween(
    userId: number,
    from: string,
    to: string,
    timeZone: string,
    manager?: EntityManager,
  ): Promise<ChoreRecordModel[]> {
    return this.choreRecordsRepository.findBetween(
      userId,
      getStartOfLocalDate(from, timeZone),
      getStartOfLocalDate(addDays(to, 1), timeZone),
      manager,
    );
  }

  async findLatestRecordOfChore(
    choreId: number,
    manager?: EntityManager,
  ): Promise<ChoreRecordModel | null> {
    const [record] = await this.choreRecordsRepository.findRecentByChoreId(
      choreId,
      1,
      manager,
    );

    return record ?? null;
  }

  /** 기록마다 그때 정해진 다음 등장일. 삭제한 집안일의 가장 최근 기록이면 null 이다. */
  async findNextAppearOnMap(
    records: ChoreRecordModel[],
    choreMap: Map<number, UserChoreModel>,
    manager?: EntityManager,
  ): Promise<Map<number, string | null>> {
    const followingMap =
      await this.choreRecordsRepository.findFollowingAppearOn(
        records.map((record) => record.id),
        manager,
      );

    return new Map(
      records.map((record) => {
        const chore = choreMap.get(record.userChoreId);
        /** 앞 집안일을 끝내야 날짜가 정해지는 집안일은 끝낸 때에 다음 등장일이 없다. */
        if (chore?.cycleDays === null) return [record.id, null];

        if (followingMap.has(record.id)) {
          return [record.id, followingMap.get(record.id) ?? null];
        }

        return [
          record.id,
          chore && chore.deletedAt === null ? chore.nextAppearOn : null,
        ];
      }),
    );
  }

  /** 그 기록을 남긴 직후의 예상 시간. */
  async getEstimateAfter(
    record: ChoreRecordModel,
    baseMinutes: number,
    manager?: EntityManager,
  ): Promise<ChoreEstimate> {
    const durations = await this.choreRecordsRepository.findDurationsUntil(
      record,
      manager,
    );

    return getChoreEstimate(baseMinutes, durations);
  }

  /** 그 기록을 남긴 직후의 화분과, 그 기록으로 자랐는지. */
  async getPlantAfter(
    record: ChoreRecordModel,
    timeZone: string,
    manager?: EntityManager,
  ): Promise<Omit<PlantState, 'shelvedFlowers'> & { isStageUp: boolean }> {
    const doneOn = getLocalDate(record.doneAt, timeZone);
    const datesBefore = await this.choreRecordsRepository.findDoneDatesBefore(
      record,
      timeZone,
      manager,
    );
    const before = getPlantState(datesBefore, doneOn);
    const { stage, flowerCode } = getPlantState(
      [...new Set([...datesBefore, doneOn])],
      doneOn,
    );

    return { stage, flowerCode, isStageUp: stage !== before.stage };
  }
}
