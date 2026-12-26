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
import { getPlantStage, isPlantWithered } from '../const/plant.const';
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
    const [sectionCodes, doneCount, latestRecord] = await Promise.all([
      this.sectionsService.findUserSectionCodes(userId),
      this.choreRecordsRepository.countByUserId(userId),
      this.choreRecordsRepository.findLatestByUserId(userId),
    ]);

    return {
      sectionCodes,
      plant: {
        stage: getPlantStage(doneCount),
        isWithered: isPlantWithered(latestRecord?.doneAt ?? null, new Date()),
      },
    };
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
        throw new BadRequestException(CHORES_MESSAGE.STEPS_NOT_EDITABLE);
      }

      if (body.cycleDays != null && chore.cycleDays === null) {
        throw new BadRequestException(CHORES_MESSAGE.CYCLE_NOT_EDITABLE);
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
    });

    return this.getChoreDetail(id, userId);
  }

  async deleteChore(id: number, userId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.usersService.getUserForUpdate(manager, userId);
      const chore = await this.getChore(id, userId, manager);
      /** 앞 집안일이 없으면 다시 나타날 수 없어서 함께 지운다. */
      const follower = await this.findFollower(chore, manager);

      await this.userChoresRepository.updateByIds(
        follower ? [id, follower.id] : [id],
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
    const user = await this.usersService.getUserById(userId);
    await this.getChore(id, userId);

    const today = getLocalDate(new Date(), user.timezone);
    const snoozedUntil = addDays(today, body.days);
    await this.userChoresRepository.updateByIds([id], { snoozedUntil });

    return { id, snoozedUntil };
  }

  async unsnoozeChore(
    id: number,
    userId: number,
  ): Promise<SnoozeChoreResponseDto> {
    await this.getChore(id, userId);

    await this.userChoresRepository.updateByIds([id], { snoozedUntil: null });

    return { id, snoozedUntil: null };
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
