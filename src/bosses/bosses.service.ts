import { BadRequestException, Injectable } from '@nestjs/common';
import { ChoreRecordModel } from 'src/chores/entities/chore-record.entity';
import { ChoreRecordsService } from 'src/chores/services/chore-records.service';
import {
  addDays,
  getLocalDate,
  getWeekStart,
} from 'src/common/utils/local-date';
import { RewardKind } from 'src/rewards/const/reward-kind.const';
import { RewardsService } from 'src/rewards/rewards.service';
import { UserModel } from 'src/users/entities/users.entity';
import { UsersService } from 'src/users/users.service';
import { DataSource, EntityManager } from 'typeorm';
import {
  BOSS_DAILY_CELL_LIMIT,
  BOSS_TOTAL_CELLS,
  getCellNumbers,
  getReducedCells,
  TOP_CHORES_LIMIT,
} from './const/boss.const';
import { BossStatus } from './const/boss-status.const';
import { BOSSES_MESSAGE } from './const/bosses-message.const';
import { BossRecordEffectResponseDto } from './dto/response/boss-record-effect-response.dto';
import { GetBossCellsResponseDto } from './dto/response/get-boss-cells-response.dto';
import { GetCurrentBossResponseDto } from './dto/response/get-current-boss-response.dto';
import {
  GetWeeklySummaryResponseDto,
  TopChoreResponseDto,
} from './dto/response/get-weekly-summary-response.dto';
import { WeeklyBossModel } from './entities/weekly-boss.entity';
import { WeeklyBossesRepository } from './repositories/weekly-bosses.repository';

@Injectable()
export class BossesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly choreRecordsService: ChoreRecordsService,
    private readonly rewardsService: RewardsService,
    private readonly weeklyBossesRepository: WeeklyBossesRepository,
  ) {}

  async getCurrentBoss(userId: number): Promise<GetCurrentBossResponseDto> {
    const user = await this.usersService.getUserById(userId);
    const today = getLocalDate(new Date(), user.timezone);
    const weekStart = getWeekStart(today);
    const boss = await this.dataSource.transaction(async (manager) => {
      const lockedUser = await this.usersService.getUserForUpdate(
        manager,
        userId,
      );

      return this.findOrCreateBoss(manager, lockedUser, weekStart);
    });
    if (!boss) return { boss: null };

    const [records, reward] = await Promise.all([
      this.findWeekRecords(user, weekStart),
      this.rewardsService.findEarnedReward(
        userId,
        RewardKind.WEEKLY_TROPHY,
        weekStart,
      ),
    ]);
    const isDefeated = boss.status === BossStatus.DEFEATED;
    const doneDates = this.toDoneDates(records, user);
    const remainingCells = this.getRemainingCells(boss, doneDates);
    const todayCount = doneDates.filter((date) => date === today).length;

    return {
      boss: {
        weekStart,
        weekEnd: addDays(weekStart, 6),
        status: isDefeated ? BossStatus.DEFEATED : BossStatus.ACTIVE,
        totalCells: boss.totalCells,
        remainingCells,
        todayRemainingCells: Math.min(
          remainingCells,
          Math.max(0, BOSS_DAILY_CELL_LIMIT - todayCount),
        ),
        defeatedAt: boss.defeatedAt,
        reward:
          isDefeated && reward
            ? {
                code: reward.reward.code,
                name: reward.reward.name,
                earnedAt: reward.earnedAt,
              }
            : null,
      },
    };
  }

  async getCurrentBossCells(userId: number): Promise<GetBossCellsResponseDto> {
    const user = await this.usersService.getUserById(userId);
    const weekStart = getWeekStart(getLocalDate(new Date(), user.timezone));
    const [records, boss] = await Promise.all([
      this.findWeekRecords(user, weekStart),
      this.weeklyBossesRepository.findByWeekStart(userId, weekStart),
    ]);
    const doneDates = this.toDoneDates(records, user);
    /** 큰 몬스터가 없는 첫 주에는 채울 칸도 없다. */
    const cellNumbers = getCellNumbers(doneDates, boss?.totalCells ?? 0);

    return {
      weekStart,
      weekEnd: addDays(weekStart, 6),
      cells: records.flatMap((record, index) => {
        const cellNo = cellNumbers[index];
        if (cellNo === null) return [];

        return [
          {
            cellNo,
            choreName: record.userChore.name,
            doneOn: doneDates[index],
          },
        ];
      }),
    };
  }

  async getWeeklySummary(
    weekStart: string,
    userId: number,
  ): Promise<GetWeeklySummaryResponseDto> {
    /** 2026-02-31 처럼 없는 날짜는 다른 날로 바뀌어 나오므로 같은지 보면 함께 걸러진다. */
    if (
      !/^20\d{2}-\d{2}-\d{2}$/.test(weekStart) ||
      Number.isNaN(Date.parse(`${weekStart}T00:00:00Z`)) ||
      getWeekStart(weekStart) !== weekStart
    ) {
      throw new BadRequestException(BOSSES_MESSAGE.INVALID_WEEK_START);
    }

    const user = await this.usersService.getUserById(userId);
    const [records, boss] = await Promise.all([
      this.findWeekRecords(user, weekStart),
      this.weeklyBossesRepository.findByWeekStart(userId, weekStart),
    ]);

    const doneDates = this.toDoneDates(records, user);
    const choreMap = new Map<number, TopChoreResponseDto>();
    for (const { userChoreId, userChore } of records) {
      choreMap.set(userChoreId, {
        choreId: userChoreId,
        name: userChore.name,
        count: (choreMap.get(userChoreId)?.count ?? 0) + 1,
      });
    }
    const topChores = [...choreMap.values()]
      .sort((a, b) => b.count - a.count || a.choreId - b.choreId)
      .slice(0, TOP_CHORES_LIMIT);

    return {
      weekStart,
      weekEnd: addDays(weekStart, 6),
      doneCount: records.length,
      activeDates: [...new Set(doneDates)],
      topChores,
      otherChoreCount: choreMap.size - topChores.length,
      otherCount:
        records.length - topChores.reduce((sum, chore) => sum + chore.count, 0),
      boss: boss
        ? {
            totalCells: boss.totalCells,
            filledCells:
              boss.totalCells - this.getRemainingCells(boss, doneDates),
            defeatedAt: boss.defeatedAt,
          }
        : null,
    };
  }

  /** 새 처치 기록을 넣은 뒤에 부른다. 남은 칸이 0이 되면 재우고 기념품을 준다. 사용자 행이 잠겨 있어야 한다. */
  async applyRecord(
    manager: EntityManager,
    user: UserModel,
    record: ChoreRecordModel,
  ): Promise<void> {
    const weekStart = getWeekStart(getLocalDate(record.doneAt, user.timezone));
    const boss = await this.findOrCreateBoss(manager, user, weekStart);
    if (!boss || boss.status === BossStatus.DEFEATED) return;

    const records = await this.findWeekRecords(user, weekStart, manager);
    if (this.getRemainingCells(boss, this.toDoneDates(records, user)) > 0) {
      return;
    }

    await this.weeklyBossesRepository.updateDefeated(
      boss.id,
      record.doneAt,
      manager,
    );
    await this.rewardsService.grantReward(
      manager,
      user.id,
      RewardKind.WEEKLY_TROPHY,
      weekStart,
      record.doneAt,
    );
  }

  /**
   * 처치 기록을 지운 뒤에 부른다. 남은 기록으로 칸이 다 차지 않으면 재운 것과 받은 기념품을 취소한다.
   * 사용자 행이 잠겨 있어야 한다.
   */
  async revertRecord(
    manager: EntityManager,
    user: UserModel,
    record: ChoreRecordModel,
  ): Promise<void> {
    const weekStart = getWeekStart(getLocalDate(record.doneAt, user.timezone));
    const boss = await this.weeklyBossesRepository.findByWeekStart(
      user.id,
      weekStart,
      manager,
    );
    if (boss?.status !== BossStatus.DEFEATED) return;

    const records = await this.findWeekRecords(user, weekStart, manager);
    const reducedCells = getReducedCells(this.toDoneDates(records, user));
    if (reducedCells >= boss.totalCells) return;

    /** 지난주 것을 되살리면 진행 중인 큰 몬스터가 둘이 된다. */
    const thisWeekStart = getWeekStart(getLocalDate(new Date(), user.timezone));
    await this.weeklyBossesRepository.updateUndefeated(
      boss.id,
      weekStart < thisWeekStart ? BossStatus.EXPIRED : BossStatus.ACTIVE,
      manager,
    );
    await this.rewardsService.revokeReward(
      manager,
      user.id,
      RewardKind.WEEKLY_TROPHY,
      weekStart,
    );
  }

  /** 그 처치로 재웠는지. 저장하지 않고 재운 시각과 견준다 — 같은 요청이 다시 와도 처음과 같은 답을 준다. */
  async getRecordEffect(
    manager: EntityManager,
    user: UserModel,
    record: ChoreRecordModel,
  ): Promise<BossRecordEffectResponseDto> {
    const weekStart = getWeekStart(getLocalDate(record.doneAt, user.timezone));
    const boss = await this.weeklyBossesRepository.findByWeekStart(
      user.id,
      weekStart,
      manager,
    );
    if (boss?.defeatedAt?.getTime() !== record.doneAt.getTime()) {
      return { isDefeatedNow: false, reward: null };
    }

    const earned = await this.rewardsService.findEarnedReward(
      user.id,
      RewardKind.WEEKLY_TROPHY,
      weekStart,
      manager,
    );

    return {
      isDefeatedNow: true,
      reward: earned
        ? { code: earned.reward.code, name: earned.reward.name }
        : null,
    };
  }

  /** 그 대청소가 줄인 칸. 같은 요청이 다시 와도 처음과 같게, 끝낸 뒤에 한 것은 세지 않는다. */
  async getCellsByDeepCleaning(
    manager: EntityManager,
    user: UserModel,
    deepCleaningId: number,
    finishedAt: Date,
  ): Promise<number> {
    const weekStart = getWeekStart(getLocalDate(finishedAt, user.timezone));
    const boss = await this.findOrCreateBoss(manager, user, weekStart);
    if (!boss) return 0;

    const weekRecords = await this.findWeekRecords(user, weekStart, manager);
    const records = weekRecords.filter((record) => record.doneAt <= finishedAt);
    const others = records.filter(
      (record) => record.deepCleaningId !== deepCleaningId,
    );

    return (
      Math.min(
        boss.totalCells,
        getReducedCells(this.toDoneDates(records, user)),
      ) -
      Math.min(boss.totalCells, getReducedCells(this.toDoneDates(others, user)))
    );
  }

  /**
   * 새 주의 것을 만들면서 지난 것을 끝낸다. 온보딩을 끝낸 주에는 만들지 않고 null 을 준다.
   * 사용자 행이 잠겨 있어야 둘이 생기지 않는다.
   */
  private async findOrCreateBoss(
    manager: EntityManager,
    user: UserModel,
    weekStart: string,
  ): Promise<WeeklyBossModel | null> {
    const { id: userId, onboardedAt, timezone } = user;
    const boss = await this.weeklyBossesRepository.findByWeekStart(
      userId,
      weekStart,
      manager,
    );
    if (boss) return boss;

    if (
      onboardedAt === null ||
      weekStart <= getWeekStart(getLocalDate(onboardedAt, timezone))
    ) {
      return null;
    }

    await this.weeklyBossesRepository.expireBefore(userId, weekStart, manager);
    await this.weeklyBossesRepository.create(
      userId,
      weekStart,
      BOSS_TOTAL_CELLS,
      manager,
    );

    return manager.findOneByOrFail(WeeklyBossModel, { userId, weekStart });
  }

  private async findWeekRecords(
    user: UserModel,
    weekStart: string,
    manager?: EntityManager,
  ): Promise<ChoreRecordModel[]> {
    return this.choreRecordsService.findRecordsBetween(
      user.id,
      weekStart,
      addDays(weekStart, 6),
      user.timezone,
      manager,
    );
  }

  private toDoneDates(records: ChoreRecordModel[], user: UserModel): string[] {
    return records.map((record) => getLocalDate(record.doneAt, user.timezone));
  }

  /** 재운 뒤에 시간대가 바뀌면 날짜별 칸 수가 달라질 수 있어서, 재웠으면 세지 않고 0으로 본다. */
  private getRemainingCells(
    boss: WeeklyBossModel,
    doneDates: string[],
  ): number {
    if (boss.status === BossStatus.DEFEATED) return 0;

    return Math.max(0, boss.totalCells - getReducedCells(doneDates));
  }
}
