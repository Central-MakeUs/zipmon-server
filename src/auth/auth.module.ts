import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthTokenModule } from 'src/auth-token/auth-token.module';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { UsersModule } from 'src/users/users.module';
import { AuthController } from './auth.controller';
import { RefreshTokenModel } from './entities/refresh-token.entity';
import { RefreshTokensRepository } from './repositories/refresh-tokens.repository';
import { RefreshTokenCleanupScheduler } from './schedulers/refresh-token-cleanup.scheduler';
import { AppleRevokeService } from './services/apple-revoke.service';
import { AuthTransactionService } from './services/auth-transaction.service';
import { AuthService } from './services/auth.service';
import { SocialIdTokenService } from './services/social-id-token.service';
import { UserAccountController } from './user-account.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([RefreshTokenModel]),
    AuthTokenModule,
    UsersModule,
    NotificationsModule,
  ],
  controllers: [AuthController, UserAccountController],
  providers: [
    AuthService,
    AuthTransactionService,
    SocialIdTokenService,
    AppleRevokeService,
    RefreshTokensRepository,
    RefreshTokenCleanupScheduler,
  ],
})
export class AuthModule {}
