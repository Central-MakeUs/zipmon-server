import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BossesService } from 'src/bosses/bosses.service';
import { ChoreRecordSource } from 'src/chores/const/chore-record-source.const';
import { ChoreRecordsService } from 'src/chores/services/chore-records.service';
import { ChoresService } from 'src/chores/services/chores.service';
import { getLocalDate } from 'src/common/utils/local-date';
import { RecordsService } from 'src/records/records.service';
import { RewardKind } from 'src/rewards/const/reward-kind.const';
import { RewardsService } from 'src/rewards/rewards.service';
import { UserModel } from 'src/users/entities/users.entity';
import { UsersService } from 'src/users/users.service';
import { DataSource, EntityManager } from 'typeorm';
import { DeepCleaningStatus } from './const/deep-cleaning-status.const';
import { DEEP_CLEANINGS_MESSAGE } from './const/deep-cleanings-message.const';
import { TrophyResult } from './const/trophy-result.const';
import { CreateDeepCleaningDto } from './dto/request/create-deep-cleaning.dto';
import { CheckDeepCleaningChoreResponseDto } from './dto/response/check-deep-cleaning-chore-response.dto';
import {
  DeepCleaningTrophyResponseDto,
  FinishDeepCleaningResponseDto,
} from './dto/response/finish-deep-cleaning-response.dto';
import { GetDeepCleaningResponseDto } from './dto/response/get-deep-cleaning-response.dto';
import { UncheckDeepCleaningChoreResponseDto } from './dto/response/uncheck-deep-cleaning-chore-response.dto';
import { DeepCleaningModel } from './entities/deep-cleaning.entity';
import { DeepCleaningsRepository } from './repositories/deep-cleanings.repository';

@Injectable()
export class DeepCleaningsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly choresService: ChoresService,
    private readonly choreRecordsService: ChoreRecordsService,
    private readonly recordsService: RecordsService,
    private readonly bossesService: BossesService,
    private readonly rewardsService: RewardsService,
    private readonly deepCleaningsRepository: DeepCleaningsRepository,
  ) {}

  async createDeepCleaning(
    body: CreateDeepCleaningDto,
    userId: number,
  ): Promise<GetDeepCleaningResponseDto> {
    const now = new Date();
    const scheduledAt =
      body.scheduledAt != null ? new Date(body.scheduledAt) : null;
    if (scheduledAt && Number.isNaN(scheduledAt.getTime())) {
      throw new BadRequestException(
        DEEP_CLEANINGS_MESSAGE.INVALID_SCHEDULED_AT,
      );
    }
    if (scheduledAt && scheduledAt < now) {
      throw new BadRequestException(DEEP_CLEANINGS_MESSAGE.PAST_SCHEDULED_AT);
    }

    return this.dataSource.transaction(async (manager) => {
      await this.usersService.getUserForUpdate(manager, userId);
      const chores = await this.choresService.findChoresByIdsWithDeleted(
        body.choreIds,
        userId,
        manager,
      );
      const activeChores = chores.filter((chore) => chore.deletedAt === null);
      if (activeChores.length !== body.choreIds.length) {
        throw new NotFoundException(DEEP_CLEANINGS_MESSAGE.CHORE_NOT_FOUND);
      }

      const openDeepCleaning =
        await this.deepCleaningsRepository.findOpenByUserId(userId, manager);
      if (openDeepCleaning) {
        throw new ConflictException(DEEP_CLEANINGS_MESSAGE.ALREADY_OPEN);
      }

      const id = await this.deepCleaningsRepository.create(
        {
          userId,
          choreIds: body.choreIds,
          scheduledAt,
          status: scheduledAt
            ? DeepCleaningStatus.SCHEDULED
            : DeepCleaningStatus.IN_PROGRESS,
          startedAt: scheduledAt ? null : now,
        },
        manager,
      );
      const deepCleaning = await this.getDeepCleaning(id, userId, manager);

      return this.toDeepCleaningResponse(deepCleaning, manager);
    });
  }

  async findCurrentDeepCleaning(
    userId: number,
  ): Promise<GetDeepCleaningResponseDto | null> {
    const deepCleaning =
      await this.deepCleaningsRepository.findOpenByUserId(userId);
    if (!deepCleaning) return null;

    return this.toDeepCleaningResponse(deepCleaning);
  }

  async startDeepCleaning(
    id: number,
    userId: number,
  ): Promise<GetDeepCleaningResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const { deepCleaning } = await this.getDeepCleaningForUpdate(
        manager,
        id,
        userId,
      );
      if (deepCleaning.status !== DeepCleaningStatus.SCHEDULED) {
        throw new ConflictException(DEEP_CLEANINGS_MESSAGE.NOT_SCHEDULED);
      }

      const values = {
        status: DeepCleaningStatus.IN_PROGRESS,
        startedAt: new Date(),
      };
      await this.deepCleaningsRepository.updateById(id, values, manager);

      return this.toDeepCleaningResponse(
        { ...deepCleaning, ...values },
        manager,
      );
    });
  }

  async checkChore(
    id: number,
    choreId: number,
    userId: number,
  ): Promise<CheckDeepCleaningChoreResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const { user, deepCleaning } = await this.getDeepCleaningForUpdate(
        manager,
        id,
        userId,
      );
      this.validateCheckable(deepCleaning, choreId);

      const records =
        await this.choreRecordsService.findRecordsByDeepCleaningId(id, manager);
      const checked = records.find((record) => record.userChoreId === choreId);
      if (checked) {
        const record = await this.recordsService.getRecordResultWith(
          manager,
          user,
          checked,
        );

        return {
          checkedCount: records.length,
          totalCount: deepCleaning.choreIds.length,
          record,
        };
      }

      /** 만든 뒤에 삭제한 집안일도 체크리스트에는 남아 있으므로 기록할 수 있다. */
      const [chore] = await this.choresService.findChoresByIdsWithDeleted(
        [choreId],
        userId,
        manager,
      );
      const record = await this.recordsService.createRecordWith(
        manager,
        user,
        chore,
        {
          source: ChoreRecordSource.DEEP_CLEANING,
          deepCleaningId: id,
          durationSec: null,
          requestId: null,
        },
      );

      return {
        checkedCount: records.length + 1,
        totalCount: deepCleaning.choreIds.length,
        record,
      };
    });
  }

  async uncheckChore(
    id: number,
    choreId: number,
    userId: number,
  ): Promise<UncheckDeepCleaningChoreResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const { user, deepCleaning } = await this.getDeepCleaningForUpdate(
        manager,
        id,
        userId,
      );
      this.validateCheckable(deepCleaning, choreId);

      const records =
        await this.choreRecordsService.findRecordsByDeepCleaningId(id, manager);
      const checked = records.find((record) => record.userChoreId === choreId);
      if (checked) {
        await this.recordsService.deleteRecordWith(manager, user, checked);
      }

      return {
        checkedCount: records.length - (checked ? 1 : 0),
        totalCount: deepCleaning.choreIds.length,
      };
    });
  }

  async finishDeepCleaning(
    id: number,
    userId: number,
  ): Promise<FinishDeepCleaningResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const { user, deepCleaning } = await this.getDeepCleaningForUpdate(
        manager,
        id,
        userId,
      );
      if (deepCleaning.status !== DeepCleaningStatus.IN_PROGRESS) {
        throw new ConflictException(DEEP_CLEANINGS_MESSAGE.NOT_IN_PROGRESS);
      }

      const records =
        await this.choreRecordsService.findRecordsByDeepCleaningId(id, manager);
      if (records.length === 0) {
        throw new ConflictException(DEEP_CLEANINGS_MESSAGE.NOTHING_CHECKED);
      }

      const finishedAt = new Date();
      await this.deepCleaningsRepository.updateById(
        id,
        { status: DeepCleaningStatus.FINISHED, finishedAt },
        manager,
      );
      const cells = await this.bossesService.getCurrentCells(
        manager,
        user,
        finishedAt,
        id,
      );
      const isEnough = records.length * 2 >= deepCleaning.choreIds.length;
      const trophy = isEnough
        ? await this.grantTrophy(manager, user, finishedAt)
        : { result: TrophyResult.NOT_ENOUGH, reward: null };

      return {
        id,
        finishedAt,
        checkedCount: records.length,
        totalCount: deepCleaning.choreIds.length,
        boss: {
          reducedCells: cells.reducedByDeepCleaning,
          remainingCells: cells.remainingCells,
          totalCells: cells.totalCells,
          status: cells.status,
        },
        trophy,
      };
    });
  }

  async cancelDeepCleaning(id: number, userId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const { deepCleaning } = await this.getDeepCleaningForUpdate(
        manager,
        id,
        userId,
      );
      if (
        deepCleaning.status !== DeepCleaningStatus.SCHEDULED &&
        deepCleaning.status !== DeepCleaningStatus.IN_PROGRESS
      ) {
        throw new ConflictException(DEEP_CLEANINGS_MESSAGE.ALREADY_CLOSED);
      }

      const records =
        await this.choreRecordsService.findRecordsByDeepCleaningId(id, manager);
      if (records.length > 0) {
        throw new ConflictException(DEEP_CLEANINGS_MESSAGE.ALREADY_CHECKED);
      }

      await this.deepCleaningsRepository.updateById(
        id,
        { status: DeepCleaningStatus.CANCELLED },
        manager,
      );
    });
  }

  private async getDeepCleaning(
    id: number,
    userId: number,
    manager: EntityManager,
  ): Promise<DeepCleaningModel> {
    const deepCleaning = await this.deepCleaningsRepository.findByIdAndUserId(
      id,
      userId,
      manager,
    );
    if (!deepCleaning) {
      throw new NotFoundException(
        DEEP_CLEANINGS_MESSAGE.DEEP_CLEANING_NOT_FOUND,
      );
    }

    return deepCleaning;
  }

  private async getDeepCleaningForUpdate(
    manager: EntityManager,
    id: number,
    userId: number,
  ): Promise<{ user: UserModel; deepCleaning: DeepCleaningModel }> {
    const user = await this.usersService.getUserForUpdate(manager, userId);
    const deepCleaning = await this.getDeepCleaning(id, userId, manager);

    return { user, deepCleaning };
  }

  private validateCheckable(
    deepCleaning: DeepCleaningModel,
    choreId: number,
  ): void {
    if (!deepCleaning.choreIds.includes(choreId)) {
      throw new NotFoundException(DEEP_CLEANINGS_MESSAGE.NOT_IN_CHECKLIST);
    }
    if (deepCleaning.status !== DeepCleaningStatus.IN_PROGRESS) {
      throw new ConflictException(DEEP_CLEANINGS_MESSAGE.NOT_IN_PROGRESS);
    }
  }

  /** 대청소 트로피는 한 달에 한 번이다. */
  private async grantTrophy(
    manager: EntityManager,
    user: UserModel,
    finishedAt: Date,
  ): Promise<DeepCleaningTrophyResponseDto> {
    const month = getLocalDate(finishedAt, user.timezone).slice(0, 7);
    const alreadyEarned = await this.rewardsService.findEarnedReward(
      user.id,
      RewardKind.DEEP_CLEANING_TROPHY,
      month,
      manager,
    );
    if (!alreadyEarned) {
      await this.rewardsService.grantReward(
        manager,
        user.id,
        RewardKind.DEEP_CLEANING_TROPHY,
        month,
        finishedAt,
      );
    }

    const earned = await this.rewardsService.findEarnedReward(
      user.id,
      RewardKind.DEEP_CLEANING_TROPHY,
      month,
      manager,
    );

    return {
      result: alreadyEarned ? TrophyResult.ALREADY_EARNED : TrophyResult.EARNED,
      reward: earned
        ? { code: earned.reward.code, name: earned.reward.name }
        : null,
    };
  }

  private async toDeepCleaningResponse(
    deepCleaning: DeepCleaningModel,
    manager?: EntityManager,
  ): Promise<GetDeepCleaningResponseDto> {
    const chores = await this.choresService.findChoresByIdsWithDeleted(
      deepCleaning.choreIds,
      deepCleaning.userId,
      manager,
    );
    const records = await this.choreRecordsService.findRecordsByDeepCleaningId(
      deepCleaning.id,
      manager,
    );
    const checkedIds = new Set(records.map((record) => record.userChoreId));
    const choreMap = new Map(chores.map((chore) => [chore.id, chore]));

    return {
      id: deepCleaning.id,
      status: deepCleaning.status,
      scheduledAt: deepCleaning.scheduledAt,
      startedAt: deepCleaning.startedAt,
      checkedCount: records.length,
      totalCount: deepCleaning.choreIds.length,
      items: deepCleaning.choreIds
        .map((choreId) => choreMap.get(choreId))
        .filter((chore) => chore !== undefined)
        .map((chore) => ({
          choreId: chore.id,
          name: chore.name,
          zoneCode: chore.zoneCode,
          baseMinutes: chore.baseMinutes,
          isChecked: checkedIds.has(chore.id),
        })),
    };
  }
}
