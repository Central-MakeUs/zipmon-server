import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FurnitureModel } from './entities/furniture.entity';
import { MonsterTypeModel } from './entities/monster-type.entity';
import { SectionModel } from './entities/section.entity';
import { UserSectionModel } from './entities/user-section.entity';
import { ZoneModel } from './entities/zone.entity';
import { SectionsRepository } from './repositories/sections.repository';
import { SectionsController } from './sections.controller';
import { SectionsService } from './sections.service';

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
  exports: [SectionsService],
  controllers: [SectionsController],
  providers: [SectionsService, SectionsRepository],
})
export class SectionsModule {}
