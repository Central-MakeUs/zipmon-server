import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SectionModel } from './entities/section.entity';
import { MonsterTypeModel } from './entities/monster-type.entity';
import { ZoneModel } from './entities/zone.entity';
import { FurnitureModel } from './entities/furniture.entity';
import { UserSectionModel } from './entities/user-section.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SectionModel,
      MonsterTypeModel,
      ZoneModel,
      FurnitureModel,
      UserSectionModel,
    ]),
  ],
})
export class SectionsModule {}
