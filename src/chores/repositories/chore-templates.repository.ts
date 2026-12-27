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

  async findByIds(ids: number[]): Promise<ChoreTemplateModel[]> {
    if (ids.length === 0) return [];

    return this.choreTemplatesRepository.find({
      where: { id: In(ids) },
      order: { id: 'ASC' },
    });
  }
}
