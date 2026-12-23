import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, In, Repository } from 'typeorm';
import { CleaningStatus } from '../const/cleaning-status.const';
import { CleaningEventModel } from '../entities/cleaning-event.entity';

@Injectable()
export class CleaningEventsRepository {
  constructor(
    @InjectRepository(CleaningEventModel)
    private readonly cleaningEventsRepository: Repository<CleaningEventModel>,
  ) {}

  async findByIdAndUserId(
    id: number,
    userId: number,
    manager?: EntityManager,
  ): Promise<CleaningEventModel | null> {
    return this.repositoryOf(manager).findOne({ where: { id, userId } });
  }

  /** 예약했거나 진행 중인 것. 사용자마다 하나뿐이다. */
  async findOpenByUserId(
    userId: number,
    manager?: EntityManager,
  ): Promise<CleaningEventModel | null> {
    return this.repositoryOf(manager).findOne({
      where: {
        userId,
        status: In([CleaningStatus.SCHEDULED, CleaningStatus.IN_PROGRESS]),
      },
    });
  }

  async create(
    values: DeepPartial<CleaningEventModel>,
    manager: EntityManager,
  ): Promise<number> {
    const event = await this.repositoryOf(manager).save(values);

    return event.id;
  }

  async updateById(
    id: number,
    values: Partial<
      Pick<CleaningEventModel, 'status' | 'startedAt' | 'finishedAt'>
    >,
    manager: EntityManager,
  ): Promise<void> {
    await this.repositoryOf(manager).update({ id }, values);
  }

  private repositoryOf(
    manager?: EntityManager,
  ): Repository<CleaningEventModel> {
    return (
      manager?.getRepository(CleaningEventModel) ??
      this.cleaningEventsRepository
    );
  }
}
