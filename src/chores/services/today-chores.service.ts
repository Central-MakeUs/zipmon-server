import { ConflictException, Injectable } from '@nestjs/common';
import { getLocalDate } from 'src/common/utils/local-date';
import { ZoneInfo } from 'src/sections/const/section.const';
import { SectionsService } from 'src/sections/sections.service';
import { UserModel } from 'src/users/entities/users.entity';
import { UsersService } from 'src/users/users.service';
import { DataSource, EntityManager } from 'typeorm';
import { getChoreEstimate } from '../const/chore-estimate.const';
import {
  getChoreState,
  getWakeOn,
  GROWN_OVERDUE_DAYS,
} from '../const/chore-status.const';
import { CHORES_MESSAGE } from '../const/chores-message.const';
import { pickChoreIdsToWake, rankZones } from '../const/daily-pick.const';
import {
  GetTodayChoresResponseDto,
  TodayZoneResponseDto,
} from '../dto/response/get-today-chores-response.dto';
import {
  GetTodaySummaryResponseDto,
  NextWakeResponseDto,
} from '../dto/response/get-today-summary-response.dto';
import { WakeChoreResponseDto } from '../dto/response/wake-chore-response.dto';
import { UserChoreModel } from '../entities/user-chore.entity';
import { ChoreRecordsRepository } from '../repositories/chore-records.repository';
import { UserChoresRepository } from '../repositories/user-chores.repository';
import { ChoresService } from './chores.service';

@Injectable()
export class TodayChoresService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly sectionsService: SectionsService,
    private readonly choresService: ChoresService,
    private readonly userChoresRepository: UserChoresRepository,
    private readonly choreRecordsRepository: ChoreRecordsRepository,
  ) {}

  async getTodaySummary(userId: number): Promise<GetTodaySummaryResponseDto> {
    const { today, zoneInfoMap, chores, awakeChores } =
      await this.findTodayChores(userId);
    const sectionOf = (zoneCode: string) =>
      zoneInfoMap.get(zoneCode)?.sectionCode ?? '';
    /** 할 일이 없는 섹션도 준다. 집안일이 있는 섹션이면 자는 대표 몬스터를 그려야 한다. */
    const sectionCodes = [
      ...new Set(chores.map(({ chore }) => sectionOf(chore.zoneCode))),
    ];
    const sections = sectionCodes.map((sectionCode) => {
      const awake = awakeChores.filter(
        ({ chore }) => sectionOf(chore.zoneCode) === sectionCode,
      );

      return {
        sectionCode,
        todoCount: awake.length,
        estimatedMinutes: awake.reduce(
          (sum, { estimate }) => sum + estimate.estimatedMinutes,
          0,
        ),
      };
    });

    let nextWake: NextWakeResponseDto | null = null;
    if (awakeChores.length === 0) {
      const next = chores
        .flatMap((item) => {
          const wakeOn = getWakeOn(item.chore, today);

          return wakeOn === null ? [] : [{ ...item, wakeOn }];
        })
        .sort((a, b) => a.wakeOn.localeCompare(b.wakeOn))
        .at(0);
      nextWake = next
        ? {
            id: next.chore.id,
            name: next.chore.name,
            zoneCode: next.chore.zoneCode,
            wakeOn: next.wakeOn,
            estimatedMinutes: next.estimate.estimatedMinutes,
          }
        : null;
    }

    return { todoCount: awakeChores.length, sections, nextWake };
  }

  async getTodayChores(
    sectionCode: string | undefined,
    userId: number,
  ): Promise<GetTodayChoresResponseDto> {
    const today = await this.findTodayChores(userId);
    const { zoneInfoMap } = today;
    const isInSection = ({ chore }: { chore: UserChoreModel }) =>
      sectionCode === undefined ||
      zoneInfoMap.get(chore.zoneCode)?.sectionCode === sectionCode;
    const chores = today.chores.filter(isInSection);
    const awakeChores = today.awakeChores.filter(isInSection);

    const zoneCodes = [...new Set(chores.map(({ chore }) => chore.zoneCode))];
    const zones = zoneCodes.map((zoneCode): TodayZoneResponseDto => {
      const zoneChores = chores.filter(
        ({ chore }) => chore.zoneCode === zoneCode,
      );
      const awake = zoneChores.filter(({ state }) => state.isAwake);
      const isGrown = awake.some(
        ({ state }) => state.daysPast >= GROWN_OVERDUE_DAYS,
      );
      /** 자기 구역의 가구만 본다. 다른 구역의 가구가 걸린 집안일(35·36·38번)은 여기서 걸러진다. */
      const standFurnitureCode = zoneInfoMap
        .get(zoneCode)
        ?.standFurnitureCodes.find((code) =>
          zoneChores.some(({ chore }) => chore.furnitureCode === code),
        );

      return {
        zoneCode,
        awakeCount: awake.length,
        isGrown,
        isNew:
          !isGrown &&
          awake.length > 0 &&
          awake.every(({ chore }) => chore.lastDoneAt === null),
        standFurnitureCode: standFurnitureCode ?? null,
      };
    });

    return {
      zones,
      chores: awakeChores.map((item) => this.toTodayChoreResponse(item)),
    };
  }

  async wakeChore(id: number, userId: number): Promise<WakeChoreResponseDto> {
    const { user, today } = await this.dataSource.transaction(
      async (manager) => {
        const lockedUser = await this.usersService.getUserForUpdate(
          manager,
          userId,
        );
        const date = getLocalDate(new Date(), lockedUser.timezone);
        const chore = await this.choresService.getChore(id, userId, manager);
        if (getChoreState(chore, date, lockedUser.timezone).isDoneToday) {
          throw new ConflictException(CHORES_MESSAGE.CHORE_ALREADY_DONE_TODAY);
        }

        await this.userChoresRepository.updateByIds(
          [id],
          { wokenOn: date, snoozedUntil: null },
          manager,
        );
        /** 빨래 돌리기와 널기는 같은 날 깨어난다. */
        const partner = await this.choresService.findLaundryPartner(
          chore,
          manager,
        );
        if (
          partner &&
          !getChoreState(partner, date, lockedUser.timezone).isDoneToday
        ) {
          await this.userChoresRepository.updateByIds(
            [partner.id],
            { wokenOn: date, snoozedUntil: null },
            manager,
          );
        }

        return { user: lockedUser, today: date };
      },
    );

    const chore = await this.choresService.getChore(id, userId);
    const durationsMap = await this.choreRecordsRepository.findRecentDurations([
      id,
    ]);
    const durations = durationsMap.get(id) ?? [];

    return this.toTodayChoreResponse({
      chore,
      durations,
      estimate: getChoreEstimate(chore.baseMinutes, durations),
      state: getChoreState(chore, today, user.timezone),
    });
  }

  /** 저녁 알림에 넣을 집안일 하나. 깨어 있는 집안일이 없으면 null 이다. */
  async findChoreToRemind(
    user: UserModel,
    today: string,
  ): Promise<{
    choreName: string;
    estimatedMinutes: number;
    monsterName: string;
  } | null> {
    const zoneInfoMap = await this.sectionsService.findZoneInfoMap();
    await this.pickTodayChores(user, today, zoneInfoMap);

    const chores = await this.findChoresWithState(user, today);
    const awakeChores = chores
      .filter(({ state }) => state.isAwake)
      .map(({ chore, estimate }) => ({
        ...chore,
        estimatedMinutes: estimate.estimatedMinutes,
      }));
    const zone = rankZones(awakeChores, zoneInfoMap, today, user.timezone).at(
      0,
    );
    if (!zone) return null;

    /** 등장일 순으로 조회했으므로 첫 집안일이 가장 오래 밀린 것이다. */
    return {
      choreName: zone.chores[0].name,
      estimatedMinutes: zone.chores[0].estimatedMinutes,
      monsterName: zoneInfoMap.get(zone.zoneCode)?.monsterName ?? '',
    };
  }

  /** 오늘 몫을 고르고 내 집안일을 구역 순으로 준다. `awakeChores` 는 깨어 있는 것만 오래 지난 순이다. */
  private async findTodayChores(userId: number) {
    const user = await this.usersService.getUserById(userId);
    const today = getLocalDate(new Date(), user.timezone);
    const zoneInfoMap = await this.sectionsService.findZoneInfoMap();
    await this.pickTodayChores(user, today, zoneInfoMap);

    const orderOf = (zoneCode: string) => zoneInfoMap.get(zoneCode)?.order ?? 0;
    const choresWithState = await this.findChoresWithState(user, today);
    const chores = choresWithState.sort(
      (a, b) => orderOf(a.chore.zoneCode) - orderOf(b.chore.zoneCode),
    );
    const awakeChores = chores
      .filter(({ state }) => state.isAwake)
      .sort((a, b) => b.state.daysPast - a.state.daysPast);

    return { today, zoneInfoMap, chores, awakeChores };
  }

  /**
   * 하루에 한 번만 고른다. 홈을 처음 열 때와 저녁 알림이 겹칠 수 있어서 사용자 행을 잠그고 다시 확인한다.
   * 온보딩 전에는 고르지 않는다 — 집안일을 고르기 전에 오늘 몫을 써 버리면 첫날 아무도 깨어나지 않는다.
   */
  private async pickTodayChores(
    user: UserModel,
    today: string,
    zoneInfoMap: Map<string, ZoneInfo>,
  ): Promise<void> {
    if (user.onboardedAt === null || user.lastPickedOn === today) return;

    await this.dataSource.transaction(async (manager) => {
      const lockedUser = await this.usersService.getUserForUpdate(
        manager,
        user.id,
      );
      if (lockedUser.lastPickedOn === today) return;

      const chores = await this.findChoresWithState(user, today, manager);
      const choreIds = pickChoreIdsToWake(
        chores.map(({ chore, estimate }) => ({
          ...chore,
          estimatedMinutes: estimate.estimatedMinutes,
        })),
        zoneInfoMap,
        today,
        user.timezone,
      );
      await this.userChoresRepository.updateByIds(
        choreIds,
        { wokenOn: today },
        manager,
      );
      await manager.update(UserModel, { id: user.id }, { lastPickedOn: today });
    });
  }

  private async findChoresWithState(
    user: UserModel,
    today: string,
    manager?: EntityManager,
  ) {
    const chores = await this.userChoresRepository.findByUserId(
      user.id,
      manager,
    );
    const durationsMap = await this.choreRecordsRepository.findRecentDurations(
      chores.map((chore) => chore.id),
      manager,
    );

    return chores.map((chore) => {
      const durations = durationsMap.get(chore.id) ?? [];

      return {
        chore,
        durations,
        estimate: getChoreEstimate(chore.baseMinutes, durations),
        state: getChoreState(chore, today, user.timezone),
      };
    });
  }

  private toTodayChoreResponse(item: {
    chore: UserChoreModel;
    durations: number[];
    estimate: ReturnType<typeof getChoreEstimate>;
    state: ReturnType<typeof getChoreState>;
  }): WakeChoreResponseDto {
    return {
      id: item.chore.id,
      name: item.chore.name,
      zoneCode: item.chore.zoneCode,
      status: item.state.status,
      overdueDays: item.state.overdueDays,
      estimatedMinutes: item.estimate.estimatedMinutes,
      estimateBasis: item.estimate.estimateBasis,
      lastDurationSec: item.durations[0] ?? null,
      steps: item.chore.template?.steps ?? item.chore.customSteps ?? [],
    };
  }
}
