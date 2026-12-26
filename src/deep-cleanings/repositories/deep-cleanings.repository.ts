import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, In, Repository } from 'typeorm';
import { DeepCleaningStatus } from '../const/deep-cleaning-status.const';
import { DeepCleaningModel } from '../entities/deep-cleaning.entity';

@Injectable()
export class DeepCleaningsRepository {
  constructor(
    @InjectRepository(DeepCleaningModel)
    private readonly deepCleaningsRepository: Repository<DeepCleaningModel>,
  ) {}

  async findByIdAndUserId(
    id: number,
    userId: number,
    manager?: EntityManager,
  ): Promise<DeepCleaningModel | null> {
    return this.repositoryOf(manager).findOne({ where: { id, userId } });
  }

  /** 예약했거나 진행 중인 것. 사용자마다 하나뿐이다. */
  async findOpenByUserId(
    userId: number,
    manager?: EntityManager,
  ): Promise<DeepCleaningModel | null> {
    return this.repositoryOf(manager).findOne({
      where: {
        userId,
        status: In([
          DeepCleaningStatus.SCHEDULED,
          DeepCleaningStatus.IN_PROGRESS,
        ]),
      },
    });
  }

  async create(
    values: DeepPartial<DeepCleaningModel>,
    manager: EntityManager,
  ): Promise<number> {
    const event = await this.repositoryOf(manager).save(values);

    return event.id;
  }

  async updateById(
    id: number,
    values: Partial<
      Pick<DeepCleaningModel, 'status' | 'startedAt' | 'finishedAt'>
    >,
    manager: EntityManager,
  ): Promise<void> {
    await this.repositoryOf(manager).update({ id }, values);
  }

  private repositoryOf(manager?: EntityManager): Repository<DeepCleaningModel> {
    return (
      manager?.getRepository(DeepCleaningModel) ?? this.deepCleaningsRepository
    );
  }
}
