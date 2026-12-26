import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { DeepCleaningModel } from '../entities/deep-cleaning.entity';

@Injectable()
export class DeepCleaningsRepository {
  constructor(
    @InjectRepository(DeepCleaningModel)
    private readonly deepCleaningsRepository: Repository<DeepCleaningModel>,
  ) {}

  async findByRequestId(
    requestId: string,
    userId: number,
    manager?: EntityManager,
  ): Promise<DeepCleaningModel | null> {
    return this.repositoryOf(manager).findOne({ where: { requestId, userId } });
  }

  async create(
    values: Pick<
      DeepCleaningModel,
      'userId' | 'requestId' | 'finishedAt' | 'choreIds'
    >,
    manager: EntityManager,
  ): Promise<DeepCleaningModel> {
    return this.repositoryOf(manager).save(values);
  }

  private repositoryOf(manager?: EntityManager): Repository<DeepCleaningModel> {
    return (
      manager?.getRepository(DeepCleaningModel) ?? this.deepCleaningsRepository
    );
  }
}
