import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ChoreTemplateModel } from '../entities/chore-template.entity';

@Injectable()
export class ChoreTemplatesRepository {
  constructor(
    @InjectRepository(ChoreTemplateModel)
    private readonly choreTemplatesRepository: Repository<ChoreTemplateModel>,
  ) {}

  async findAll(): Promise<ChoreTemplateModel[]> {
    return this.choreTemplatesRepository.find({
      relations: { zone: { section: true } },
      order: { zone: { section: { sort: 'ASC' }, sort: 'ASC' }, sort: 'ASC' },
    });
  }

  /** 준 id 의 집안일과, 그것을 끝내야 나타나는 집안일. */
  async findByIdsWithFollowers(ids: number[]): Promise<ChoreTemplateModel[]> {
    if (ids.length === 0) return [];

    return this.choreTemplatesRepository.find({
      where: [{ id: In(ids) }, { followsTemplateId: In(ids) }],
      order: { id: 'ASC' },
    });
  }
}
