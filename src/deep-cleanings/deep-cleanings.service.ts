import {
  BadRequestException,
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
import { DEEP_CLEANINGS_MESSAGE } from './const/deep-cleanings-message.const';
import { TrophyResult } from './const/trophy-result.const';
import { CreateDeepCleaningDto } from './dto/request/create-deep-cleaning.dto';
import {
  CreateDeepCleaningResponseDto,
  DeepCleaningTrophyResponseDto,
} from './dto/response/create-deep-cleaning-response.dto';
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
  ): Promise<CreateDeepCleaningResponseDto> {
    if (body.doneChoreIds.some((id) => !body.choreIds.includes(id))) {
      throw new BadRequestException(
        DEEP_CLEANINGS_MESSAGE.CHORE_NOT_IN_CHECKLIST,
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const user = await this.usersService.getUserForUpdate(manager, userId);
      const sameRequest = await this.deepCleaningsRepository.findByRequestId(
        body.requestId,
        userId,
        manager,
      );
      if (sameRequest) {
        return this.getDeepCleaningResultWith(manager, user, sameRequest);
      }

      /** 대청소하는 사이에 삭제한 집안일도 받는다. 거절하면 기기에만 있는 체크를 모두 잃는다. */
      const chores = await this.choresService.findChoresByIdsWithDeleted(
        body.choreIds,
        userId,
        manager,
      );
      if (chores.length !== body.choreIds.length) {
        throw new NotFoundException(DEEP_CLEANINGS_MESSAGE.CHORE_NOT_FOUND);
      }

      const finishedAt = new Date();
      const deepCleaning = await this.deepCleaningsRepository.create(
        {
          userId,
          requestId: body.requestId,
          finishedAt,
          choreIds: body.choreIds,
        },
        manager,
      );
      /** 빨래 개기를 널기보다 먼저 기록한다. 갠 것은 전에 넌 빨래이고, 지금 넌 빨래는 내일 개야 한다. */
      const doneChores = chores
        .filter((chore) => body.doneChoreIds.includes(chore.id))
        .sort(
          (a, b) => Number(a.cycleDays !== null) - Number(b.cycleDays !== null),
        );
      for (const chore of doneChores) {
        await this.recordsService.createRecordWith(manager, user, chore, {
          source: ChoreRecordSource.DEEP_CLEANING,
          doneAt: finishedAt,
          durationSec: null,
          requestId: null,
          deepCleaningId: deepCleaning.id,
        });
      }
      if (doneChores.length * 2 >= body.choreIds.length) {
        await this.rewardsService.grantReward(
          manager,
          userId,
          RewardKind.DEEP_CLEANING_TROPHY,
          getLocalDate(finishedAt, user.timezone).slice(0, 7),
          finishedAt,
        );
      }

      return this.getDeepCleaningResultWith(manager, user, deepCleaning);
    });
  }

  /** 끝낸 직후의 결과. 저장해 두지 않고 다시 계산하므로, 같은 요청이 다시 와도 처음과 같다. */
  private async getDeepCleaningResultWith(
    manager: EntityManager,
    user: UserModel,
    deepCleaning: DeepCleaningModel,
  ): Promise<CreateDeepCleaningResponseDto> {
    const { id, finishedAt } = deepCleaning;
    const { firstKillAt } = await this.usersService.getUserForUpdate(
      manager,
      user.id,
    );
    const records = await this.choreRecordsService.findRecordsByDeepCleaningId(
      id,
      manager,
    );
    /** 한 대청소의 기록은 시각이 모두 같아서 어느 것으로 봐도 결과가 같다. */
    const effect = await this.bossesService.getRecordEffect(
      manager,
      user,
      records[0],
    );
    const reducedCells = await this.bossesService.getCellsByDeepCleaning(
      manager,
      user,
      id,
      finishedAt,
    );
    /** 첫 기록으로 봐야 한다. 뒤의 기록으로 보면 오늘을 이미 센 날로 봐서 자란 것을 놓친다. */
    const plant = await this.choreRecordsService.getPlantAfter(
      records[0],
      user.timezone,
      manager,
    );
    const isEnough = records.length * 2 >= deepCleaning.choreIds.length;
    const trophy = isEnough
      ? await this.getTrophy(manager, user, finishedAt)
      : { result: TrophyResult.NOT_ENOUGH, reward: null };

    return {
      isFirstKill: firstKillAt?.getTime() === finishedAt.getTime(),
      boss: { reducedCells, ...effect },
      trophy,
      plant,
    };
  }

  /** 대청소 트로피는 한 달에 한 번이다. 받은 시각이 끝낸 시각과 같으면 이번에 받은 것이다. */
  private async getTrophy(
    manager: EntityManager,
    user: UserModel,
    finishedAt: Date,
  ): Promise<DeepCleaningTrophyResponseDto> {
    const earned = await this.rewardsService.findEarnedReward(
      user.id,
      RewardKind.DEEP_CLEANING_TROPHY,
      getLocalDate(finishedAt, user.timezone).slice(0, 7),
      manager,
    );

    return {
      result:
        earned?.earnedAt.getTime() === finishedAt.getTime()
          ? TrophyResult.EARNED
          : TrophyResult.ALREADY_EARNED,
      reward: earned
        ? { code: earned.reward.code, name: earned.reward.name }
        : null,
    };
  }
}
