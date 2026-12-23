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
import { CleaningStatus } from './const/cleaning-status.const';
import { CLEANINGS_MESSAGE } from './const/cleanings-message.const';
import { SouvenirResult } from './const/souvenir-result.const';
import { CreateCleaningDto } from './dto/request/create-cleaning.dto';
import { CheckCleaningChoreResponseDto } from './dto/response/check-cleaning-chore-response.dto';
import {
  CleaningSouvenirResponseDto,
  FinishCleaningResponseDto,
} from './dto/response/finish-cleaning-response.dto';
import { GetCleaningResponseDto } from './dto/response/get-cleaning-response.dto';
import { UncheckCleaningChoreResponseDto } from './dto/response/uncheck-cleaning-chore-response.dto';
import { CleaningEventModel } from './entities/cleaning-event.entity';
import { CleaningEventsRepository } from './repositories/cleaning-events.repository';

@Injectable()
export class CleaningsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly choresService: ChoresService,
    private readonly choreRecordsService: ChoreRecordsService,
    private readonly recordsService: RecordsService,
    private readonly bossesService: BossesService,
    private readonly rewardsService: RewardsService,
    private readonly cleaningEventsRepository: CleaningEventsRepository,
  ) {}

  async createCleaning(
    body: CreateCleaningDto,
    userId: number,
  ): Promise<GetCleaningResponseDto> {
    const now = new Date();
    const scheduledAt =
      body.scheduledAt != null ? new Date(body.scheduledAt) : null;
    if (scheduledAt && Number.isNaN(scheduledAt.getTime())) {
      throw new BadRequestException(CLEANINGS_MESSAGE.INVALID_SCHEDULED_AT);
    }
    if (scheduledAt && scheduledAt < now) {
      throw new BadRequestException(CLEANINGS_MESSAGE.PAST_SCHEDULED_AT);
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
        throw new NotFoundException(CLEANINGS_MESSAGE.CHORE_NOT_FOUND);
      }

      const openEvent = await this.cleaningEventsRepository.findOpenByUserId(
        userId,
        manager,
      );
      if (openEvent) {
        throw new ConflictException(CLEANINGS_MESSAGE.ALREADY_OPEN);
      }

      const id = await this.cleaningEventsRepository.create(
        {
          userId,
          choreIds: body.choreIds,
          scheduledAt,
          status: scheduledAt
            ? CleaningStatus.SCHEDULED
            : CleaningStatus.IN_PROGRESS,
          startedAt: scheduledAt ? null : now,
        },
        manager,
      );
      const event = await this.getEvent(id, userId, manager);

      return this.toCleaningResponse(event, manager);
    });
  }

  async findCurrentCleaning(
    userId: number,
  ): Promise<GetCleaningResponseDto | null> {
    const event = await this.cleaningEventsRepository.findOpenByUserId(userId);
    if (!event) return null;

    return this.toCleaningResponse(event);
  }

  async startCleaning(
    id: number,
    userId: number,
  ): Promise<GetCleaningResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const { event } = await this.getEventForUpdate(manager, id, userId);
      if (event.status !== CleaningStatus.SCHEDULED) {
        throw new ConflictException(CLEANINGS_MESSAGE.NOT_SCHEDULED);
      }

      const values = {
        status: CleaningStatus.IN_PROGRESS,
        startedAt: new Date(),
      };
      await this.cleaningEventsRepository.updateById(id, values, manager);

      return this.toCleaningResponse({ ...event, ...values }, manager);
    });
  }

  async checkChore(
    id: number,
    choreId: number,
    userId: number,
  ): Promise<CheckCleaningChoreResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const { user, event } = await this.getEventForUpdate(manager, id, userId);
      this.validateCheckable(event, choreId);

      const records =
        await this.choreRecordsService.findRecordsByCleaningEventId(
          id,
          manager,
        );
      const checked = records.find((record) => record.userChoreId === choreId);
      if (checked) {
        const record = await this.recordsService.getRecordResultWith(
          manager,
          user,
          checked,
        );

        return {
          checkedCount: records.length,
          totalCount: event.choreIds.length,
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
          source: ChoreRecordSource.CLEANING,
          cleaningEventId: id,
          durationSec: null,
          requestId: null,
        },
      );

      return {
        checkedCount: records.length + 1,
        totalCount: event.choreIds.length,
        record,
      };
    });
  }

  async uncheckChore(
    id: number,
    choreId: number,
    userId: number,
  ): Promise<UncheckCleaningChoreResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const { user, event } = await this.getEventForUpdate(manager, id, userId);
      this.validateCheckable(event, choreId);

      const records =
        await this.choreRecordsService.findRecordsByCleaningEventId(
          id,
          manager,
        );
      const checked = records.find((record) => record.userChoreId === choreId);
      if (checked) {
        await this.recordsService.deleteRecordWith(manager, user, checked);
      }

      return {
        checkedCount: records.length - (checked ? 1 : 0),
        totalCount: event.choreIds.length,
      };
    });
  }

  async finishCleaning(
    id: number,
    userId: number,
  ): Promise<FinishCleaningResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const { user, event } = await this.getEventForUpdate(manager, id, userId);
      if (event.status !== CleaningStatus.IN_PROGRESS) {
        throw new ConflictException(CLEANINGS_MESSAGE.NOT_IN_PROGRESS);
      }

      const records =
        await this.choreRecordsService.findRecordsByCleaningEventId(
          id,
          manager,
        );
      if (records.length === 0) {
        throw new ConflictException(CLEANINGS_MESSAGE.NOTHING_CHECKED);
      }

      const finishedAt = new Date();
      await this.cleaningEventsRepository.updateById(
        id,
        { status: CleaningStatus.FINISHED, finishedAt },
        manager,
      );
      const cells = await this.bossesService.getCurrentCells(
        manager,
        user,
        finishedAt,
        id,
      );
      const isEnough = records.length * 2 >= event.choreIds.length;
      const souvenir = isEnough
        ? await this.grantSouvenir(manager, user, finishedAt)
        : { result: SouvenirResult.NOT_ENOUGH, reward: null };

      return {
        id,
        finishedAt,
        checkedCount: records.length,
        totalCount: event.choreIds.length,
        boss: {
          reducedCells: cells.reducedByCleaning,
          remainingCells: cells.remainingCells,
          totalCells: cells.totalCells,
          status: cells.status,
        },
        souvenir,
      };
    });
  }

  async cancelCleaning(id: number, userId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const { event } = await this.getEventForUpdate(manager, id, userId);
      if (
        event.status !== CleaningStatus.SCHEDULED &&
        event.status !== CleaningStatus.IN_PROGRESS
      ) {
        throw new ConflictException(CLEANINGS_MESSAGE.ALREADY_CLOSED);
      }

      const records =
        await this.choreRecordsService.findRecordsByCleaningEventId(
          id,
          manager,
        );
      if (records.length > 0) {
        throw new ConflictException(CLEANINGS_MESSAGE.ALREADY_CHECKED);
      }

      await this.cleaningEventsRepository.updateById(
        id,
        { status: CleaningStatus.CANCELLED },
        manager,
      );
    });
  }

  private async getEvent(
    id: number,
    userId: number,
    manager: EntityManager,
  ): Promise<CleaningEventModel> {
    const event = await this.cleaningEventsRepository.findByIdAndUserId(
      id,
      userId,
      manager,
    );
    if (!event) {
      throw new NotFoundException(CLEANINGS_MESSAGE.CLEANING_NOT_FOUND);
    }

    return event;
  }

  private async getEventForUpdate(
    manager: EntityManager,
    id: number,
    userId: number,
  ): Promise<{ user: UserModel; event: CleaningEventModel }> {
    const user = await this.usersService.getUserForUpdate(manager, userId);
    const event = await this.getEvent(id, userId, manager);

    return { user, event };
  }

  private validateCheckable(event: CleaningEventModel, choreId: number): void {
    if (!event.choreIds.includes(choreId)) {
      throw new NotFoundException(CLEANINGS_MESSAGE.NOT_IN_CHECKLIST);
    }
    if (event.status !== CleaningStatus.IN_PROGRESS) {
      throw new ConflictException(CLEANINGS_MESSAGE.NOT_IN_PROGRESS);
    }
  }

  /** 대청소 기념품은 한 달에 한 번이다. */
  private async grantSouvenir(
    manager: EntityManager,
    user: UserModel,
    finishedAt: Date,
  ): Promise<CleaningSouvenirResponseDto> {
    const month = getLocalDate(finishedAt, user.timezone).slice(0, 7);
    const alreadyEarned = await this.rewardsService.findEarnedReward(
      user.id,
      RewardKind.SOLO_SOUVENIR,
      month,
      manager,
    );
    if (!alreadyEarned) {
      await this.rewardsService.grantReward(
        manager,
        user.id,
        RewardKind.SOLO_SOUVENIR,
        month,
        finishedAt,
      );
    }

    const earned = await this.rewardsService.findEarnedReward(
      user.id,
      RewardKind.SOLO_SOUVENIR,
      month,
      manager,
    );

    return {
      result: alreadyEarned
        ? SouvenirResult.ALREADY_EARNED
        : SouvenirResult.EARNED,
      reward: earned
        ? { code: earned.reward.code, name: earned.reward.name }
        : null,
    };
  }

  private async toCleaningResponse(
    event: CleaningEventModel,
    manager?: EntityManager,
  ): Promise<GetCleaningResponseDto> {
    const chores = await this.choresService.findChoresByIdsWithDeleted(
      event.choreIds,
      event.userId,
      manager,
    );
    const records = await this.choreRecordsService.findRecordsByCleaningEventId(
      event.id,
      manager,
    );
    const checkedIds = new Set(records.map((record) => record.userChoreId));
    const choreMap = new Map(chores.map((chore) => [chore.id, chore]));

    return {
      id: event.id,
      status: event.status,
      scheduledAt: event.scheduledAt,
      startedAt: event.startedAt,
      checkedCount: records.length,
      totalCount: event.choreIds.length,
      items: event.choreIds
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
