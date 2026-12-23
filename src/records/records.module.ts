import { Module } from '@nestjs/common';
import { AuthTokenModule } from 'src/auth-token/auth-token.module';
import { BossesModule } from 'src/bosses/bosses.module';
import { ChoresModule } from 'src/chores/chores.module';
import { UsersModule } from 'src/users/users.module';
import { ChoreRecordsController } from './chore-records.controller';
import { RecordsController } from './records.controller';
import { RecordsService } from './records.service';

@Module({
  imports: [AuthTokenModule, BossesModule, ChoresModule, UsersModule],
  exports: [RecordsService],
  controllers: [RecordsController, ChoreRecordsController],
  providers: [RecordsService],
})
export class RecordsModule {}
