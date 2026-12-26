import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { addDays, getLocalDate } from 'src/common/utils/local-date';
import { SectionsService } from 'src/sections/sections.service';
import { UserModel } from 'src/users/entities/users.entity';
import { UsersService } from 'src/users/users.service';
import { DataSource, EntityManager } from 'typeorm';
import { CUSTOM_CHORE_BASE_MINUTES } from '../const/chore.const';
import { CHORES_MESSAGE } from '../const/chores-message.const';
import { CreateChoreDto } from '../dto/request/create-chore.dto';
import { UpdateChoreSelectionDto } from '../dto/request/update-chore-selection.dto';
import { GetChoreDetailResponseDto } from '../dto/response/get-chore-detail-response.dto';
import { UpdateChoreSelectionResponseDto } from '../dto/response/update-chore-selection-response.dto';
import { UserChoreModel } from '../entities/user-chore.entity';
import { ChoreTemplatesRepository } from '../repositories/chore-templates.repository';
import { UserChoresRepository } from '../repositories/user-chores.repository';
import { ChoresService } from './chores.service';

/** 내 집안일을 늘리고 줄이는 곳. 전에 뺀 기본 집안일은 새로 만들지 않고 그 행을 되살린다 — 지난 기록이 이어진다. */
@Injectable()
export class ChoreSelectionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly sectionsService: SectionsService,
    private readonly choresService: ChoresService,
    private readonly choreTemplatesRepository: ChoreTemplatesRepository,
    private readonly userChoresRepository: UserChoresRepository,
  ) {}

  async updateSelection(
    body: UpdateChoreSelectionDto,
    userId: number,
  ): Promise<UpdateChoreSelectionResponseDto> {
    const found = await this.choreTemplatesRepository.findByIdsWithFollowers(
      body.templateIds,
    );
    const foundIds = found.map((template) => template.id);
    if (!body.templateIds.every((id) => foundIds.includes(id))) {
      throw new NotFoundException(CHORES_MESSAGE.TEMPLATE_NOT_FOUND);
    }

    /** 앞 집안일이 있는 것은 보낸 목록에 있든 없든 앞 집안일을 따라간다. */
    const templates = found.filter(
      (template) =>
        template.followsTemplateId === null ||
        body.templateIds.includes(template.followsTemplateId),
    );
    const templateIds = templates.map((template) => template.id);

    return this.dataSource.transaction(async (manager) => {
      const user = await this.usersService.getUserForUpdate(manager, userId);
      const now = new Date();
      const today = getLocalDate(now, user.timezone);
      const chores =
        await this.userChoresRepository.findFromTemplatesWithDeleted(
          userId,
          manager,
        );
      const choreByTemplateId = new Map(
        chores.map((chore) => [chore.templateId, chore]),
      );

      const removedIds = chores
        .filter(
          (chore) =>
            chore.deletedAt === null &&
            !templateIds.includes(chore.templateId as number),
        )
        .map((chore) => chore.id);
      await this.userChoresRepository.updateByIds(
        removedIds,
        { deletedAt: now },
        manager,
      );

      for (const template of templates) {
        const chore = choreByTemplateId.get(template.id);
        const values = {
          zoneCode: template.zoneCode,
          furnitureCode: template.furnitureCode,
          name: template.name,
          cycleDays: template.cycleDays,
          baseMinutes: template.baseMinutes,
          /** 온보딩에서 고른 것만 당일이다 — 첫날부터 재울 몬스터가 있어야 한다. 그 뒤에는 직접 추가할 때와 같다. */
          nextAppearOn:
            user.onboardedAt === null && template.cycleDays !== null
              ? today
              : this.getFirstAppearOn(today, template.cycleDays),
        };
        if (!chore || chore.deletedAt !== null) {
          await this.saveFromTemplate(
            manager,
            userId,
            template.id,
            chore,
            values,
          );
        }
      }

      if (user.onboardedAt === null) {
        await manager.update(UserModel, { id: userId }, { onboardedAt: now });
      }

      const choreCount = await this.userChoresRepository.countByUserId(
        userId,
        manager,
      );

      return { choreCount, isOnboarded: true };
    });
  }

  async createChore(
    body: CreateChoreDto,
    userId: number,
  ): Promise<GetChoreDetailResponseDto> {
    if (body.templateId != null && body.steps != null) {
      throw new BadRequestException(CHORES_MESSAGE.STEPS_NOT_EDITABLE);
    }

    const templates =
      await this.choreTemplatesRepository.findByIdsWithFollowers(
        body.templateId != null ? [body.templateId] : [],
      );
    const template =
      templates.find((item) => item.id === body.templateId) ?? null;
    if (body.templateId != null && !template) {
      throw new NotFoundException(CHORES_MESSAGE.TEMPLATE_NOT_FOUND);
    }

    if (template?.cycleDays === null && body.cycleDays != null) {
      throw new BadRequestException(CHORES_MESSAGE.CYCLE_NOT_EDITABLE);
    }

    /** 직접 추가할 때 이름·구역·주기가 있는 것은 DTO 가 확인했다. */
    const zoneCode = (body.zoneCode ?? template?.zoneCode) as string;
    const cycleDays = body.cycleDays ?? template?.cycleDays ?? null;
    const zoneInfoMap = await this.sectionsService.findZoneInfoMap();
    if (!zoneInfoMap.has(zoneCode)) {
      throw new NotFoundException(CHORES_MESSAGE.ZONE_NOT_FOUND);
    }

    const choreId = await this.dataSource.transaction(async (manager) => {
      const user = await this.usersService.getUserForUpdate(manager, userId);
      const today = getLocalDate(new Date(), user.timezone);
      const values = {
        zoneCode,
        furnitureCode: template?.furnitureCode ?? null,
        name: body.name ?? template?.name,
        cycleDays,
        baseMinutes:
          body.baseMinutes ??
          template?.baseMinutes ??
          CUSTOM_CHORE_BASE_MINUTES,
        customSteps: body.steps?.length ? body.steps : null,
        nextAppearOn: this.getFirstAppearOn(today, cycleDays),
      };
      if (!template) {
        return this.userChoresRepository.create({ ...values, userId }, manager);
      }

      const chores =
        await this.userChoresRepository.findFromTemplatesWithDeleted(
          userId,
          manager,
        );
      const chore = chores.find((item) => item.templateId === template.id);
      if (chore && chore.deletedAt === null) {
        throw new ConflictException(CHORES_MESSAGE.ALREADY_ADDED);
      }

      for (const follower of templates.filter((item) => item !== template)) {
        const existing = chores.find((item) => item.templateId === follower.id);
        if (existing && existing.deletedAt === null) continue;

        await this.saveFromTemplate(manager, userId, follower.id, existing, {
          zoneCode: follower.zoneCode,
          furnitureCode: follower.furnitureCode,
          name: follower.name,
          cycleDays: follower.cycleDays,
          baseMinutes: follower.baseMinutes,
          nextAppearOn: this.getFirstAppearOn(today, follower.cycleDays),
        });
      }

      return this.saveFromTemplate(manager, userId, template.id, chore, values);
    });

    return this.choresService.getChoreDetail(choreId, userId);
  }

  /** 전에 뺀 행이 있으면 되살리고, 없으면 만든다. */
  private async saveFromTemplate(
    manager: EntityManager,
    userId: number,
    templateId: number,
    removedChore: UserChoreModel | undefined,
    values: Partial<
      Omit<UserChoreModel, 'id' | 'user' | 'zone' | 'template' | 'furniture'>
    >,
  ): Promise<number> {
    if (!removedChore) {
      return this.userChoresRepository.create(
        { ...values, userId, templateId },
        manager,
      );
    }

    await this.userChoresRepository.updateByIds(
      [removedChore.id],
      { ...values, wokenOn: null, snoozedUntil: null, deletedAt: null },
      manager,
    );

    return removedChore.id;
  }

  private getFirstAppearOn(
    today: string,
    cycleDays: number | null,
  ): string | null {
    return cycleDays === null ? null : addDays(today, cycleDays);
  }
}
