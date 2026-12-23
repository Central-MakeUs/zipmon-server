import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CleaningEventModel } from './entities/cleaning-event.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CleaningEventModel])],
})
export class CleaningsModule {}
