import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChoreTemplateModel } from './entities/chore-template.entity';
import { UserChoreModel } from './entities/user-chore.entity';
import { ChoreRecordModel } from './entities/chore-record.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ChoreTemplateModel,
      UserChoreModel,
      ChoreRecordModel,
    ]),
  ],
})
export class ChoresModule {}
