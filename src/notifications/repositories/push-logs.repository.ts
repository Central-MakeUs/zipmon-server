import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PushLogModel } from '../entities/push-log.entity';

@Injectable()
export class PushLogsRepository {
  constructor(
    @InjectRepository(PushLogModel)
    private readonly pushLogsRepository: Repository<PushLogModel>,
  ) {}

  /** 같은 날 같은 알림이 이미 있으면 넣지 않고 false 를 준다. */
  async createIfAbsent(
    values: Pick<
      PushLogModel,
      'userId' | 'type' | 'sentOn' | 'body' | 'sentAt'
    >,
  ): Promise<boolean> {
    const result = await this.pushLogsRepository
      .createQueryBuilder()
      .insert()
      .values(values)
      .orIgnore()
      .returning(['id'])
      .execute();

    return (result.raw as unknown[]).length > 0;
  }
}
