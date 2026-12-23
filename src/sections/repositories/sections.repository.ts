import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FurnitureModel } from '../entities/furniture.entity';
import { SectionModel } from '../entities/section.entity';
import { UserSectionModel } from '../entities/user-section.entity';
import { ZoneModel } from '../entities/zone.entity';

@Injectable()
export class SectionsRepository {
  constructor(
    @InjectRepository(SectionModel)
    private readonly sectionsRepository: Repository<SectionModel>,
    @InjectRepository(ZoneModel)
    private readonly zonesRepository: Repository<ZoneModel>,
    @InjectRepository(FurnitureModel)
    private readonly furnitureRepository: Repository<FurnitureModel>,
    @InjectRepository(UserSectionModel)
    private readonly userSectionsRepository: Repository<UserSectionModel>,
  ) {}

  async findSectionsWithMonsterType(): Promise<SectionModel[]> {
    return this.sectionsRepository.find({
      relations: { monsterType: true },
      order: { sort: 'ASC' },
    });
  }

  async findZones(): Promise<ZoneModel[]> {
    return this.zonesRepository.find({ order: { sort: 'ASC' } });
  }

  async findFurniture(): Promise<FurnitureModel[]> {
    return this.furnitureRepository.find({
      order: { standOrder: { direction: 'ASC', nulls: 'LAST' }, code: 'ASC' },
    });
  }

  async findSectionCodesByUserId(userId: number): Promise<string[]> {
    const rows = await this.userSectionsRepository.find({
      where: { userId },
      relations: { section: true },
      order: { section: { sort: 'ASC' } },
    });

    return rows.map((row) => row.sectionCode);
  }
}
