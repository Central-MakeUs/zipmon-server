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
import { DeleteRecordResponseDto } from './dto/response/delete-record-response.dto';
import { GetRecordsResponseDto } from './dto/response/get-records-response.dto';

/**
 * 기록·다음 등장일·큰 몬스터·기념품을 한 트랜잭션으로 묶는다. `…With` 메서드는 대청소가 자기 트랜잭션 안에서 부르며,
 * 사용자 행을 잠근 뒤에 불러야 한다.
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

      return this.createRecordWith(manager, user, chore, {
        source: body.source,
        durationSec: body.durationSec ?? null,
        requestId: body.requestId,
        cleaningEventId: null,
      });
    });
  }

  async createRecordWith(
    manager: EntityManager,
    user: UserModel,
    chore: UserChoreModel,
    values: Pick<
      ChoreRecordModel,
      'source' | 'durationSec' | 'requestId' | 'cleaningEventId'
    >,
  ): Promise<CreateRecordResponseDto> {
    /** 첫 처치·재운 시각·받은 시각에 모두 이 값을 적는다. 같은 요청이 다시 왔을 때 시각이 같은지로 처음 결과를 되살린다. */
    const doneAt = new Date();
    const record = await manager.getRepository(ChoreRecordModel).save({
      ...values,
      userId: user.id,
      userChoreId: chore.id,
      doneAt,
      prevNextAppearOn: chore.nextAppearOn,
    });
    await manager.update(
      UserChoreModel,
      { id: chore.id },
      {
        lastDoneAt: doneAt,
        nextAppearOn: addDays(
          getLocalDate(doneAt, user.timezone),
          chore.cycleDays,
        ),
        snoozedUntil: null,
      },
    );
    if (user.firstKillAt === null) {
      await manager.update(UserModel, { id: user.id }, { firstKillAt: doneAt });
    }
    await this.bossesService.applyRecord(manager, user, record);

    return this.getRecordResultWith(manager, user, record);
  }

  /** 그 기록을 남긴 직후의 결과. 저장해 두지 않고 기록들에서 다시 계산한다. */
  async getRecordResultWith(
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
    const plant = await this.choreRecordsService.getPlantAfter(record, manager);

    return {
      recordId: record.id,
      choreId: record.userChoreId,
      doneAt: record.doneAt,
      nextAppearOn: nextAppearOnMap.get(record.id) ?? null,
      nextEstimatedMinutes: estimate.estimatedMinutes,
      nextEstimateBasis: estimate.estimateBasis,
      isFirstKill: firstKillAt?.getTime() === record.doneAt.getTime(),
      boss,
      plant,
    };
  }

  async deleteRecord(
    id: number,
    userId: number,
  ): Promise<DeleteRecordResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const user = await this.usersService.getUserForUpdate(manager, userId);
      const record = await this.choreRecordsService.findRecordById(
        id,
        userId,
        manager,
      );
      if (!record) {
        throw new NotFoundException(RECORDS_MESSAGE.RECORD_NOT_FOUND);
      }
      if (record.source === ChoreRecordSource.CLEANING) {
        throw new ConflictException(RECORDS_MESSAGE.CLEANING_RECORD);
      }

      const chore = await this.deleteRecordWith(manager, user, record);
      const cells = await this.bossesService.getCurrentCells(
        manager,
        user,
        new Date(),
      );

      return {
        choreId: chore.id,
        lastDoneAt: chore.lastDoneAt,
        nextAppearOn: chore.nextAppearOn,
        boss: {
          remainingCells: cells.remainingCells,
          totalCells: cells.totalCells,
        },
      };
    });
  }

  /** 되돌린 뒤의 집안일을 준다. 재운 큰 몬스터·기념품·첫 처치 시각은 그대로 두고, 기록하며 푼 미루기도 되살리지 않는다. */
  async deleteRecordWith(
    manager: EntityManager,
    user: UserModel,
    record: ChoreRecordModel,
  ): Promise<UserChoreModel> {
    const latest = await this.choreRecordsService.findLatestRecordOfChore(
      record.userChoreId,
      manager,
    );
    if (latest?.id !== record.id) {
      throw new ConflictException(RECORDS_MESSAGE.NOT_LATEST);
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
    const values = {
      lastDoneAt: previous?.doneAt ?? null,
      nextAppearOn: record.prevNextAppearOn ?? chore.nextAppearOn,
    };
    await manager.update(UserChoreModel, { id: chore.id }, values);

    return { ...chore, ...values };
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
      month,
      records: [...records].reverse().map((record) => ({
        id: record.id,
        choreId: record.userChoreId,
        choreName: record.userChore.name,
        zoneCode: record.userChore.zoneCode,
        source: record.source,
        doneAt: record.doneAt,
        doneOn: getLocalDate(record.doneAt, user.timezone),
        durationSec: record.durationSec,
        nextAppearOn: nextAppearOnMap.get(record.id) ?? null,
      })),
    };
  }
}
