import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthTokenModule } from 'src/auth-token/auth-token.module';
import { SectionsModule } from 'src/sections/sections.module';
import { UsersModule } from 'src/users/users.module';
import { ChoreTemplatesController } from './chore-templates.controller';
import { ChoresController } from './chores.controller';
import { ChoreRecordModel } from './entities/chore-record.entity';
import { ChoreTemplateModel } from './entities/chore-template.entity';
import { UserChoreModel } from './entities/user-chore.entity';
import { ChoreRecordsRepository } from './repositories/chore-records.repository';
import { ChoreTemplatesRepository } from './repositories/chore-templates.repository';
import { UserChoresRepository } from './repositories/user-chores.repository';
import { ChoreRecordsService } from './services/chore-records.service';
import { ChoreSelectionService } from './services/chore-selection.service';
import { ChoresService } from './services/chores.service';
import { TodayChoresService } from './services/today-chores.service';
import { UserRoomController } from './user-room.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ChoreTemplateModel,
      UserChoreModel,
      ChoreRecordModel,
    ]),
    AuthTokenModule,
    SectionsModule,
    UsersModule,
  ],
  exports: [ChoresService, TodayChoresService, ChoreRecordsService],
  controllers: [ChoreTemplatesController, ChoresController, UserRoomController],
  providers: [
    ChoresService,
    ChoreSelectionService,
    TodayChoresService,
    ChoreRecordsService,
    ChoreTemplatesRepository,
    UserChoresRepository,
    ChoreRecordsRepository,
  ],
})
export class ChoresModule {}
