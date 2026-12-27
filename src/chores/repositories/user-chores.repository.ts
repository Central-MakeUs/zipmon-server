import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DeepPartial,
  EntityManager,
  In,
  IsNull,
  Not,
  Repository,
} from 'typeorm';
import { UserChoreModel } from '../entities/user-chore.entity';

/** 조회는 이름에 `WithDeleted` 가 없으면 삭제한 집안일을 빼고 준다. */
@Injectable()
export class UserChoresRepository {
  constructor(
    @InjectRepository(UserChoreModel)
    private readonly userChoresRepository: Repository<UserChoreModel>,
  ) {}

  /** 등장일이 같으면 구역 안의 순서대로 준다 — 빨래 돌리기가 널기보다 먼저 보인다. */
  async findByUserId(
    userId: number,
    manager?: EntityManager,
  ): Promise<UserChoreModel[]> {
    return this.repositoryOf(manager).find({
      where: { userId },
      relations: { template: true },
      order: { nextAppearOn: 'ASC', template: { sort: 'ASC' }, id: 'ASC' },
    });
  }

  async findByIdAndUserId(
    id: number,
    userId: number,
    manager?: EntityManager,
  ): Promise<UserChoreModel | null> {
    return this.repositoryOf(manager).findOne({
      where: { id, userId },
      relations: { template: true },
    });
  }

  async findByIdsWithDeleted(
    ids: number[],
    userId: number,
    manager?: EntityManager,
  ): Promise<UserChoreModel[]> {
    if (ids.length === 0) return [];

    return this.repositoryOf(manager).find({
      where: { id: In(ids), userId },
      withDeleted: true,
    });
  }

  /** 그 기본 집안일을 끝내야 나타나는 내 집안일. */
  async findFollower(
    userId: number,
    templateId: number,
    manager: EntityManager,
  ): Promise<UserChoreModel | null> {
    return this.repositoryOf(manager).findOne({
      where: { userId, template: { followsTemplateId: templateId } },
    });
  }

  async findByTemplateIds(
    userId: number,
    templateIds: number[],
    manager: EntityManager,
  ): Promise<UserChoreModel[]> {
    if (templateIds.length === 0) return [];

    return this.repositoryOf(manager).find({
      where: { userId, templateId: In(templateIds) },
    });
  }

  /** 기본 집안일에서 온 것만. */
  async findFromTemplatesWithDeleted(
    userId: number,
    manager: EntityManager,
  ): Promise<UserChoreModel[]> {
    return this.repositoryOf(manager).find({
      where: { userId, templateId: Not(IsNull()) },
      order: { id: 'ASC' },
      withDeleted: true,
    });
  }

  async countByUserId(userId: number, manager: EntityManager): Promise<number> {
    return this.repositoryOf(manager).count({ where: { userId } });
  }

  async create(
    values: DeepPartial<UserChoreModel>,
    manager: EntityManager,
  ): Promise<number> {
    const chore = await this.repositoryOf(manager).save(values);

    return chore.id;
  }

  /** 삭제한 집안일도 고친다. */
  async updateByIds(
    ids: number[],
    values: Partial<
      Omit<UserChoreModel, 'id' | 'user' | 'zone' | 'template' | 'furniture'>
    >,
    manager?: EntityManager,
  ): Promise<void> {
    if (ids.length === 0) return;

    await this.repositoryOf(manager).update({ id: In(ids) }, values);
  }

  private repositoryOf(manager?: EntityManager): Repository<UserChoreModel> {
    return manager?.getRepository(UserChoreModel) ?? this.userChoresRepository;
  }
}
