import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BossesService } from 'src/bosses/bosses.service';
import { ChoreRecordSource } from 'src/chores/const/chore-record-source.const';
import { ChoreRecordModel } from 'src/chores/entities/chore-record.entity';
import { UserChoreModel } from 'src/chores/entities/user-chore.entity';
import { ChoreRecordsService } from 'src/chores/services/chore-records.service';
import { ChoresService } from 'src/chores/services/chores.service';
import { addDays, getLocalDate } from 'src/common/utils/local-date';
import { UserModel } from 'src/users/entities/users.entity';
import { UsersService } from 'src/users/users.service';
import { DataSource, EntityManager } from 'typeorm';
import { RECORDS_MESSAGE } from './const/records-message.const';
import { CreateRecordDto } from './dto/request/create-record.dto';
import { CreateRecordResponseDto } from './dto/response/create-record-response.dto';
import { GetRecordsResponseDto } from './dto/response/get-records-response.dto';

/**
 * 기록·다음 등장일·큰 몬스터·기념품을 한 트랜잭션으로 묶는다. `createRecordWith` 는 대청소가 자기 트랜잭션 안에서도
 * 부르며, 사용자 행을 잠근 뒤에 불러야 한다.
 */
@Injectable()
export class RecordsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly choresService: ChoresService,
    private readonly choreRecordsService: ChoreRecordsService,
    private readonly bossesService: BossesService,
  ) {}

  async createRecord(
    choreId: number,
    body: CreateRecordDto,
    userId: number,
  ): Promise<CreateRecordResponseDto> {
    if (
      body.source === ChoreRecordSource.ALREADY_DONE &&
      body.durationSec != null
    ) {
      throw new BadRequestException(RECORDS_MESSAGE.INVALID_DURATION);
    }

    return this.dataSource.transaction(async (manager) => {
      const user = await this.usersService.getUserForUpdate(manager, userId);
      const sameRequest = await this.choreRecordsService.findRecordByRequestId(
        body.requestId,
        userId,
        manager,
      );
      if (sameRequest && sameRequest.userChoreId !== choreId) {
        throw new ConflictException(RECORDS_MESSAGE.REQUEST_ID_REUSED);
      }
      if (sameRequest) {
        return this.getRecordResultWith(manager, user, sameRequest);
      }

      const chore = await this.choresService.getChore(choreId, userId, manager);

      const record = await this.createRecordWith(manager, user, chore, {
        source: body.source,
        doneAt: new Date(),
        durationSec: body.durationSec ?? null,
        requestId: body.requestId,
        deepCleaningId: null,
      });

      return this.getRecordResultWith(manager, user, record);
    });
  }

  /** 첫 처치·재운 시각·받은 시각에 모두 `doneAt` 을 적는다. 같은 요청이 다시 왔을 때 시각이 같은지로 처음 결과를 되살린다. */
  async createRecordWith(
    manager: EntityManager,
    user: UserModel,
    chore: UserChoreModel,
    values: Pick<
      ChoreRecordModel,
      'source' | 'doneAt' | 'durationSec' | 'requestId' | 'deepCleaningId'
    >,
  ): Promise<ChoreRecordModel> {
    const { doneAt } = values;
    const doneOn = getLocalDate(doneAt, user.timezone);
    const record = await manager.getRepository(ChoreRecordModel).save({
      ...values,
      userId: user.id,
      userChoreId: chore.id,
      prevNextAppearOn: chore.nextAppearOn,
    });
    await manager.update(
      UserChoreModel,
      { id: chore.id },
      {
        lastDoneAt: doneAt,
        nextAppearOn:
          chore.cycleDays === null ? null : addDays(doneOn, chore.cycleDays),
        snoozedUntil: null,
      },
    );
    await this.choresService.scheduleFollower(manager, chore, doneOn);
    await this.choresService.alignLaundryAfterRecord(manager, chore, doneOn);
    if (user.firstKillAt === null) {
      await manager.update(UserModel, { id: user.id }, { firstKillAt: doneAt });
    }
    await this.bossesService.applyRecord(manager, user, record);

    return record;
  }

  /** 그 기록으로 바뀐 것을 함께 돌린다. 기록하며 푼 미루기는 되살리지 않는다. */
  async deleteRecord(id: number, userId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const user = await this.usersService.getUserForUpdate(manager, userId);
      const record = await this.choreRecordsService.findRecordById(
        id,
        userId,
        manager,
      );
      if (!record) {
        throw new NotFoundException(RECORDS_MESSAGE.RECORD_NOT_FOUND);
      }
      if (record.source === ChoreRecordSource.DEEP_CLEANING) {
        throw new ConflictException(RECORDS_MESSAGE.RECORD_FROM_DEEP_CLEANING);
      }

      const latest = await this.choreRecordsService.findLatestRecordOfChore(
        record.userChoreId,
        manager,
      );
      if (latest?.id !== record.id) {
        throw new ConflictException(RECORDS_MESSAGE.RECORD_NOT_LATEST);
      }

      await manager.delete(ChoreRecordModel, { id: record.id });
      const previous = await this.choreRecordsService.findLatestRecordOfChore(
        record.userChoreId,
        manager,
      );
      const [chore] = await this.choresService.findChoresByIdsWithDeleted(
        [record.userChoreId],
        user.id,
        manager,
      );
      await manager.update(
        UserChoreModel,
        { id: chore.id },
        {
          lastDoneAt: previous?.doneAt ?? null,
          nextAppearOn: record.prevNextAppearOn ?? chore.nextAppearOn,
        },
      );
      await this.choresService.unscheduleFollower(
        manager,
        chore,
        getLocalDate(record.doneAt, user.timezone),
        previous?.doneAt ?? null,
        user.timezone,
      );
      await this.choresService.alignLaundryAfterUndo(
        manager,
        chore,
        getLocalDate(record.doneAt, user.timezone),
        user.timezone,
      );
      /** 남겨 두면 다음 처치가 첫 처치가 아니게 되어 알림 권한 요청(S-6)이 다시 뜨지 않는다. */
      const hasRecord = await this.choreRecordsService.existsRecord(
        user.id,
        manager,
      );
      if (!hasRecord) {
        await manager.update(UserModel, { id: user.id }, { firstKillAt: null });
      }
      await this.bossesService.revertRecord(manager, user, record);
    });
  }

  async findRecords(
    month: string,
    userId: number,
  ): Promise<GetRecordsResponseDto> {
    const user = await this.usersService.getUserById(userId);
    const from = `${month}-01`;
    /** 다음 달 1일의 하루 전. 1일에서 31일 뒤는 언제나 다음 달이다. */
    const to = addDays(`${addDays(from, 31).slice(0, 7)}-01`, -1);
    const records = await this.choreRecordsService.findRecordsBetween(
      userId,
      from,
      to,
      user.timezone,
    );
    const nextAppearOnMap = await this.choreRecordsService.findNextAppearOnMap(
      records,
      new Map(records.map((record) => [record.userChoreId, record.userChore])),
    );

    return {
      records: [...records].reverse().map((record) => ({
        id: record.id,
        choreId: record.userChoreId,
        choreName: record.userChore.name,
        zoneCode: record.userChore.zoneCode,
        doneAt: record.doneAt,
        doneOn: getLocalDate(record.doneAt, user.timezone),
        durationSec: record.durationSec,
        nextAppearOn: nextAppearOnMap.get(record.id) ?? null,
      })),
    };
  }

  /** 그 기록을 남긴 직후의 결과. 저장해 두지 않고 기록들에서 다시 계산한다. */
  private async getRecordResultWith(
    manager: EntityManager,
    user: UserModel,
    record: ChoreRecordModel,
  ): Promise<CreateRecordResponseDto> {
    const { firstKillAt } = await this.usersService.getUserForUpdate(
      manager,
      user.id,
    );
    const [chore] = await this.choresService.findChoresByIdsWithDeleted(
      [record.userChoreId],
      user.id,
      manager,
    );
    const nextAppearOnMap = await this.choreRecordsService.findNextAppearOnMap(
      [record],
      new Map([[chore.id, chore]]),
      manager,
    );
    const estimate = await this.choreRecordsService.getEstimateAfter(
      record,
      chore.baseMinutes,
      manager,
    );
    const boss = await this.bossesService.getRecordEffect(
      manager,
      user,
      record,
    );
    const plant = await this.choreRecordsService.getPlantAfter(
      record,
      user.timezone,
      manager,
    );

    return {
      recordId: record.id,
      nextAppearOn: nextAppearOnMap.get(record.id) ?? null,
      nextEstimatedMinutes: estimate.estimatedMinutes,
      nextEstimateBasis: estimate.estimateBasis,
      isFirstKill: firstKillAt?.getTime() === record.doneAt.getTime(),
      boss,
      plant,
    };
  }
}
