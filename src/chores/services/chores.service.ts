import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  addDays,
  getDaysBetween,
  getLocalDate,
} from 'src/common/utils/local-date';
import { SectionsService } from 'src/sections/sections.service';
import { UsersService } from 'src/users/users.service';
import { DataSource, EntityManager } from 'typeorm';
import { RECENT_RECORDS_LIMIT } from '../const/chore.const';
import { getChoreEstimate } from '../const/chore-estimate.const';
import {
  ChoreStatus,
  getChoreState,
  getWakeOn,
} from '../const/chore-status.const';
import { CHORES_MESSAGE } from '../const/chores-message.const';
import {
  getPlantState,
  isPlantWithered,
  ShelvedFlower,
} from '../const/plant.const';
import {
  HANG_TEMPLATE_ID,
  isWaitingToHang,
  LAUNDRY_TEMPLATE_IDS,
  LaundryPair,
  WASH_TEMPLATE_ID,
} from '../const/laundry.const';
import { SnoozeChoreDto } from '../dto/request/snooze-chore.dto';
import { UpdateChoreDto } from '../dto/request/update-chore.dto';
import { GetChoreDetailResponseDto } from '../dto/response/get-chore-detail-response.dto';
import { GetChoreTemplatesResponseDto } from '../dto/response/get-chore-templates-response.dto';
import {
  ChoreResponseDto,
  GetChoresResponseDto,
} from '../dto/response/get-chores-response.dto';
import { GetMyRoomResponseDto } from '../dto/response/get-my-room-response.dto';
import { SnoozeChoreResponseDto } from '../dto/response/snooze-chore-response.dto';
import { UserChoreModel } from '../entities/user-chore.entity';
import { ChoreRecordsRepository } from '../repositories/chore-records.repository';
import { ChoreTemplatesRepository } from '../repositories/chore-templates.repository';
import { UserChoresRepository } from '../repositories/user-chores.repository';

@Injectable()
export class ChoresService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly sectionsService: SectionsService,
    private readonly choreTemplatesRepository: ChoreTemplatesRepository,
    private readonly userChoresRepository: UserChoresRepository,
    private readonly choreRecordsRepository: ChoreRecordsRepository,
  ) {}

  async findChoreTemplates(): Promise<GetChoreTemplatesResponseDto> {
    const templates = await this.choreTemplatesRepository.findAll();

    return {
      choreTemplates: templates.map((template) => ({
        id: template.id,
        name: template.name,
        zoneCode: template.zoneCode,
        furnitureCode: template.furnitureCode,
        cycleDays: template.cycleDays,
        followsTemplateId: template.followsTemplateId,
        baseMinutes: template.baseMinutes,
        steps: template.steps,
      })),
    };
  }

  async getMyRoom(userId: number): Promise<GetMyRoomResponseDto> {
    const { timezone } = await this.usersService.getUserById(userId);
    const [sectionCodes, doneDates, latestRecord] = await Promise.all([
      this.sectionsService.findUserSectionCodes(userId),
      this.choreRecordsRepository.findDoneDates(userId, timezone),
      this.choreRecordsRepository.findLatestByUserId(userId),
    ]);
    const now = new Date();
    const { stage, flowerCode } = getPlantState(
      doneDates,
      getLocalDate(now, timezone),
    );

    return {
      sectionCodes,
      plant: {
        stage,
        flowerCode,
        isWithered: isPlantWithered(stage, latestRecord?.doneAt ?? null, now),
      },
    };
  }

  /** 화분에서 피어 선반으로 간 꽃. 오래된 것부터. 저장하지 않고 처치 기록에서 계산한다. */
  async findShelvedFlowers(userId: number): Promise<ShelvedFlower[]> {
    const { timezone } = await this.usersService.getUserById(userId);
    const doneDates = await this.choreRecordsRepository.findDoneDates(
      userId,
      timezone,
    );

    return getPlantState(doneDates, getLocalDate(new Date(), timezone))
      .shelvedFlowers;
  }

  async findChores(userId: number): Promise<GetChoresResponseDto> {
    const user = await this.usersService.getUserById(userId);
    const chores = await this.userChoresRepository.findByUserId(userId);
    const durationsMap = await this.choreRecordsRepository.findRecentDurations(
      chores.map((chore) => chore.id),
    );

    const responses = chores.map((chore) =>
      this.toChoreResponse(
        chore,
        durationsMap.get(chore.id) ?? [],
        user.timezone,
      ),
    );

    /** 등장일 순으로 조회했으므로 깨어 있는 것끼리는 이미 오래 밀린 순이다. 깨어날 날이 없는 것은 맨 뒤다. */
    const sortKeyOf = ({ status, wakeOn }: ChoreResponseDto) =>
      status === ChoreStatus.ASLEEP ? (wakeOn ?? '9999-12-31') : '';

    return {
      chores: responses.sort((a, b) =>
        sortKeyOf(a).localeCompare(sortKeyOf(b)),
      ),
    };
  }

  async getChoreDetail(
    id: number,
    userId: number,
  ): Promise<GetChoreDetailResponseDto> {
    const user = await this.usersService.getUserById(userId);
    const chore = await this.getChore(id, userId);
    /** 마지막으로 보여 줄 기록의 "며칠 만"을 알려면 그 앞 기록이 하나 더 필요하다. */
    const [durationsMap, records] = await Promise.all([
      this.choreRecordsRepository.findRecentDurations([id]),
      this.choreRecordsRepository.findRecentByChoreId(
        id,
        RECENT_RECORDS_LIMIT + 1,
      ),
    ]);
    const durations = durationsMap.get(id) ?? [];

    return {
      ...this.toChoreResponse(chore, durations, user.timezone),
      lastDurationSec: durations[0] ?? null,
      steps: chore.template?.steps ?? chore.customSteps ?? [],
      recentRecords: records
        .slice(0, RECENT_RECORDS_LIMIT)
        .map((record, index) => ({
          id: record.id,
          doneAt: record.doneAt,
          source: record.source,
          durationSec: record.durationSec,
          daysSincePrevious: records[index + 1]
            ? getDaysBetween(
                getLocalDate(records[index + 1].doneAt, user.timezone),
                getLocalDate(record.doneAt, user.timezone),
              )
            : null,
        })),
    };
  }

  async getChore(
    id: number,
    userId: number,
    manager?: EntityManager,
  ): Promise<UserChoreModel> {
    const chore = await this.userChoresRepository.findByIdAndUserId(
      id,
      userId,
      manager,
    );
    if (!chore) {
      throw new NotFoundException(CHORES_MESSAGE.CHORE_NOT_FOUND);
    }

    return chore;
  }

  async findChoresByIdsWithDeleted(
    ids: number[],
    userId: number,
    manager?: EntityManager,
  ): Promise<UserChoreModel[]> {
    return this.userChoresRepository.findByIdsWithDeleted(ids, userId, manager);
  }

  async updateChore(
    id: number,
    body: UpdateChoreDto,
    userId: number,
  ): Promise<GetChoreDetailResponseDto> {
    if (body.zoneCode != null) {
      const zoneInfoMap = await this.sectionsService.findZoneInfoMap();
      if (!zoneInfoMap.has(body.zoneCode)) {
        throw new NotFoundException(CHORES_MESSAGE.ZONE_NOT_FOUND);
      }
    }

    await this.dataSource.transaction(async (manager) => {
      const user = await this.usersService.getUserForUpdate(manager, userId);
      const chore = await this.getChore(id, userId, manager);
      if (body.steps != null && chore.templateId !== null) {
        throw new BadRequestException(CHORES_MESSAGE.CHORE_STEPS_NOT_EDITABLE);
      }

      if (body.cycleDays != null && chore.cycleDays === null) {
        throw new BadRequestException(CHORES_MESSAGE.CHORE_CYCLE_NOT_EDITABLE);
      }

      const cycleDays = body.cycleDays ?? chore.cycleDays;
      /** 한 번도 안 한 집안일은 셀 기준이 없어서 등장일을 그대로 둔다. */
      const nextAppearOn =
        cycleDays !== null &&
        cycleDays !== chore.cycleDays &&
        chore.lastDoneAt !== null
          ? addDays(getLocalDate(chore.lastDoneAt, user.timezone), cycleDays)
          : chore.nextAppearOn;
      const steps = body.steps ?? chore.customSteps ?? [];

      await this.userChoresRepository.updateByIds(
        [id],
        {
          name: body.name ?? chore.name,
          zoneCode: body.zoneCode ?? chore.zoneCode,
          cycleDays,
          nextAppearOn,
          customSteps: steps.length > 0 ? steps : null,
        },
        manager,
      );
      if (cycleDays !== null && cycleDays !== chore.cycleDays) {
        await this.updateLaundryCycle(manager, chore, cycleDays, user.timezone);
      }
    });

    return this.getChoreDetail(id, userId);
  }

  async deleteChore(id: number, userId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.usersService.getUserForUpdate(manager, userId);
      const chore = await this.getChore(id, userId, manager);
      /** 빨래는 셋을 함께 지운다. */
      const laundry = await this.findLaundry(chore, manager);

      await this.userChoresRepository.updateByIds(
        [...new Set([id, ...laundry.map((item) => item.id)])],
        { deletedAt: new Date() },
        manager,
      );
    });
  }

  /** 앞 집안일을 끝냈을 때 부른다. 이미 나타날 날이 있으면 그대로 둔다 — 아직 안 갠 빨래가 밀린 것이다. */
  async scheduleFollower(
    manager: EntityManager,
    chore: UserChoreModel,
    doneOn: string,
  ): Promise<void> {
    const follower = await this.findFollower(chore, manager);
    if (!follower || follower.nextAppearOn !== null) return;

    await this.userChoresRepository.updateByIds(
      [follower.id],
      { nextAppearOn: addDays(doneOn, 1) },
      manager,
    );
  }

  /** 앞 집안일의 기록을 지운 뒤에 부른다. 그 기록이 정한 등장일일 때만 비운다. */
  async unscheduleFollower(
    manager: EntityManager,
    chore: UserChoreModel,
    doneOn: string,
    previousDoneAt: Date | null,
    timeZone: string,
  ): Promise<void> {
    const follower = await this.findFollower(chore, manager);
    if (!follower || follower.nextAppearOn !== addDays(doneOn, 1)) return;

    /** 같은 날 먼저 끝낸 것이 있고 그 뒤로 뒤 집안일을 안 했으면, 등장일은 먼저 끝낸 쪽이 정한 것이다. */
    const isSetByPrevious =
      previousDoneAt !== null &&
      getLocalDate(previousDoneAt, timeZone) === doneOn &&
      (follower.lastDoneAt === null || follower.lastDoneAt < previousDoneAt);
    if (isSetByPrevious) return;

    await this.userChoresRepository.updateByIds(
      [follower.id],
      { nextAppearOn: null },
      manager,
    );
  }

  async snoozeChore(
    id: number,
    body: SnoozeChoreDto,
    userId: number,
  ): Promise<SnoozeChoreResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const user = await this.usersService.getUserForUpdate(manager, userId);
      const chore = await this.getChore(id, userId, manager);

      const today = getLocalDate(new Date(), user.timezone);
      const snoozedUntil = addDays(today, body.days);
      const partner = await this.findLaundryPartner(chore, manager);
      await this.userChoresRepository.updateByIds(
        partner ? [id, partner.id] : [id],
        { snoozedUntil },
        manager,
      );

      return { id, snoozedUntil };
    });
  }

  /** 빨래 돌리기면 널기, 널기면 돌리기. 다른 집안일이면 null 이다. */
  async findLaundryPartner(
    chore: UserChoreModel,
    manager: EntityManager,
  ): Promise<UserChoreModel | null> {
    const pair = await this.findLaundryPair(chore, manager);
    if (!pair) return null;

    return chore.templateId === WASH_TEMPLATE_ID ? pair.hang : pair.wash;
  }

  /** 빨래 돌리기나 널기를 끝낸 뒤에 부른다. 둘의 다음 등장일은 널기를 끝낸 날부터 센다. */
  async alignLaundryAfterRecord(
    manager: EntityManager,
    chore: UserChoreModel,
    doneOn: string,
  ): Promise<void> {
    const partner = await this.findLaundryPartner(chore, manager);
    if (!partner) return;

    /** 돌리기만 끝냈으면 널기가 남아 있다. 미뤄 뒀던 것이면 함께 푼다. */
    await this.userChoresRepository.updateByIds(
      [partner.id],
      chore.templateId === HANG_TEMPLATE_ID && chore.cycleDays !== null
        ? { nextAppearOn: addDays(doneOn, chore.cycleDays), snoozedUntil: null }
        : { snoozedUntil: null },
      manager,
    );
  }

  /** 빨래 돌리기나 널기의 기록을 지우고 그 행을 되돌린 뒤에 부른다. 돌리기의 등장일을 널기에 맞춘다. */
  async alignLaundryAfterUndo(
    manager: EntityManager,
    chore: UserChoreModel,
    doneOn: string,
    timeZone: string,
  ): Promise<void> {
    const pair = await this.findLaundryPair(chore, manager);
    if (!pair) return;

    const { wash, hang } = pair;
    let nextAppearOn = hang.nextAppearOn;
    if (chore.templateId === HANG_TEMPLATE_ID) {
      if (
        wash.lastDoneAt !== null &&
        wash.cycleDays !== null &&
        isWaitingToHang(pair, timeZone)
      ) {
        nextAppearOn = addDays(
          getLocalDate(wash.lastDoneAt, timeZone),
          wash.cycleDays,
        );
      }
    } else if (
      hang.lastDoneAt === null ||
      getLocalDate(hang.lastDoneAt, timeZone) < doneOn
    ) {
      /** 그 뒤로 널지 않았으면 돌리기는 이미 처치 직전 값으로 돌아갔다. */
      return;
    }

    await this.userChoresRepository.updateByIds(
      [wash.id],
      { nextAppearOn },
      manager,
    );
  }

  /** 돌리기와 널기의 주기를 함께 바꾼다. 돌리고 아직 안 널었으면 널기는 깨어 있어야 하므로 등장일을 둔다. */
  private async updateLaundryCycle(
    manager: EntityManager,
    chore: UserChoreModel,
    cycleDays: number,
    timeZone: string,
  ): Promise<void> {
    const pair = await this.findLaundryPair(chore, manager);
    if (!pair) return;

    const { wash, hang } = pair;
    const isWaiting = isWaitingToHang(pair, timeZone);
    const baseDoneAt = isWaiting ? wash.lastDoneAt : hang.lastDoneAt;
    /** 한 번도 안 했으면 셀 기준이 없어서 그대로 둔다. */
    const nextAppearOn =
      baseDoneAt === null
        ? wash.nextAppearOn
        : addDays(getLocalDate(baseDoneAt, timeZone), cycleDays);

    await this.userChoresRepository.updateByIds(
      [wash.id],
      { cycleDays, nextAppearOn },
      manager,
    );
    await this.userChoresRepository.updateByIds(
      [hang.id],
      {
        cycleDays,
        /** `chore` 는 고치기 전의 행이다. 널기를 고쳤으면 이미 바뀐 등장일을 되돌린다. */
        nextAppearOn: isWaiting
          ? chore.templateId === HANG_TEMPLATE_ID
            ? chore.nextAppearOn
            : hang.nextAppearOn
          : nextAppearOn,
      },
      manager,
    );
  }

  private async findLaundryPair(
    chore: UserChoreModel,
    manager: EntityManager,
  ): Promise<LaundryPair | null> {
    if (
      chore.templateId !== WASH_TEMPLATE_ID &&
      chore.templateId !== HANG_TEMPLATE_ID
    ) {
      return null;
    }

    const laundry = await this.findLaundry(chore, manager);
    const wash = laundry.find((item) => item.templateId === WASH_TEMPLATE_ID);
    const hang = laundry.find((item) => item.templateId === HANG_TEMPLATE_ID);

    return wash && hang ? { wash, hang } : null;
  }

  /** 빨래 셋 중 내 집안일에 있는 것. 빨래가 아니면 빈 배열이다. */
  private async findLaundry(
    chore: UserChoreModel,
    manager: EntityManager,
  ): Promise<UserChoreModel[]> {
    if (
      chore.templateId === null ||
      !LAUNDRY_TEMPLATE_IDS.includes(chore.templateId)
    ) {
      return [];
    }

    return this.userChoresRepository.findByTemplateIds(
      chore.userId,
      LAUNDRY_TEMPLATE_IDS,
      manager,
    );
  }

  private async findFollower(
    chore: UserChoreModel,
    manager: EntityManager,
  ): Promise<UserChoreModel | null> {
    if (chore.templateId === null) return null;

    return this.userChoresRepository.findFollower(
      chore.userId,
      chore.templateId,
      manager,
    );
  }

  private toChoreResponse(
    chore: UserChoreModel,
    durations: number[],
    timeZone: string,
  ): ChoreResponseDto {
    const today = getLocalDate(new Date(), timeZone);
    const state = getChoreState(chore, today, timeZone);
    const estimate = getChoreEstimate(chore.baseMinutes, durations);

    return {
      id: chore.id,
      templateId: chore.templateId,
      name: chore.name,
      zoneCode: chore.zoneCode,
      status: state.status,
      overdueDays: state.overdueDays,
      cycleDays: chore.cycleDays,
      lastDoneAt: chore.lastDoneAt,
      wakeOn: state.isAwake ? null : getWakeOn(chore, today),
      baseMinutes: chore.baseMinutes,
      estimatedMinutes: estimate.estimatedMinutes,
      estimateBasis: estimate.estimateBasis,
      isDoneToday: state.isDoneToday,
    };
  }
}
