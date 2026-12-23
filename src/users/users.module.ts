import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModel } from './entities/users.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UserModel])],
})
export class UsersModule {}
