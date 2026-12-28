import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { AuthTokenService } from 'src/auth-token/auth-token.service';
import { NotificationsService } from 'src/notifications/services/notifications.service';
import { Provider } from 'src/users/const/providers.const';
import { UsersService } from 'src/users/users.service';
import { AUTH_MESSAGE } from '../const/auth-message.const';
import {
  REFRESH_TOKEN_BYTES,
  REFRESH_TOKEN_TTL_MS,
} from '../const/refresh-token.const';
import { DeleteMyAccountDto } from '../dto/request/delete-my-account.dto';
import { LoginDto } from '../dto/request/login.dto';
import { LogoutDto } from '../dto/request/logout.dto';
import { ReissueTokenDto } from '../dto/request/reissue-token.dto';
import { LoginResponseDto } from '../dto/response/login-response.dto';
import { ReissueTokenResponseDto } from '../dto/response/reissue-token-response.dto';
import { RefreshTokensRepository } from '../repositories/refresh-tokens.repository';
import { hashRefreshToken } from '../utils/hash-refresh-token';
import { AppleRevokeService } from './apple-revoke.service';
import { AuthTransactionService } from './auth-transaction.service';
import { SocialIdTokenService } from './social-id-token.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly socialIdTokenService: SocialIdTokenService,
    private readonly appleRevokeService: AppleRevokeService,
    private readonly authTransactionService: AuthTransactionService,
    private readonly authTokenService: AuthTokenService,
    private readonly usersService: UsersService,
    private readonly notificationsService: NotificationsService,
    private readonly refreshTokensRepository: RefreshTokensRepository,
  ) {}

  async login(body: LoginDto): Promise<LoginResponseDto> {
    const providerUid = await this.socialIdTokenService.getProviderUid(
      body.provider,
      body.idToken,
    );

    let user = await this.usersService.findUserByProvider(
      body.provider,
      providerUid,
    );
    user ??= await this.authTransactionService.createUserWithSections(
      body.provider,
      providerUid,
    );
    /** 첫 로그인이 겹쳐 다른 요청이 먼저 계정을 만들었다. */
    user ??= await this.usersService.findUserByProvider(
      body.provider,
      providerUid,
    );
    if (!user) {
      throw new UnauthorizedException(AUTH_MESSAGE.SOCIAL_LOGIN_FAILED);
    }

    const refreshToken = this.generateRefreshToken();
    await this.refreshTokensRepository.create(
      user.id,
      hashRefreshToken(refreshToken),
      new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    );
    const accessToken = await this.authTokenService.issueAccessToken(user.id);

    return {
      accessToken,
      refreshToken,
      isOnboarded: user.onboardedAt !== null,
    };
  }

  async reissueToken(body: ReissueTokenDto): Promise<ReissueTokenResponseDto> {
    const refreshToken = this.generateRefreshToken();
    const userId = await this.authTransactionService.rotateRefreshToken(
      hashRefreshToken(body.refreshToken),
      hashRefreshToken(refreshToken),
      new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    );
    if (userId === null) {
      throw new UnauthorizedException(AUTH_MESSAGE.LOGIN_EXPIRED);
    }

    const accessToken = await this.authTokenService.issueAccessToken(userId);

    return { accessToken, refreshToken };
  }

  /** 이미 지워진 토큰이어도 앱에서는 로그아웃된 것이라 에러를 내지 않는다. */
  async logout(body: LogoutDto): Promise<void> {
    const refreshToken = await this.refreshTokensRepository.findByTokenHash(
      hashRefreshToken(body.refreshToken),
    );
    if (!refreshToken) return;

    /** 토큰을 먼저 지우면, 기기를 지우다 실패했을 때 다시 요청해도 주인을 찾을 수 없다. */
    if (body.pushToken) {
      await this.notificationsService.deleteDevice(
        refreshToken.userId,
        body.pushToken,
      );
    }
    await this.refreshTokensRepository.deleteById(refreshToken.id);
  }

  async deleteMyAccount(
    body: DeleteMyAccountDto,
    userId: number,
  ): Promise<void> {
    const user = await this.usersService.getUserById(userId);

    if (user.authProvider === Provider.APPLE) {
      if (!body.authorizationCode) {
        throw new BadRequestException(
          AUTH_MESSAGE.APPLE_AUTHORIZATION_CODE_REQUIRED,
        );
      }

      /** 애플 쪽이 실패해도 사용자의 탈퇴는 막지 않는다. */
      try {
        await this.appleRevokeService.revoke(
          body.authorizationCode,
          user.providerUid,
        );
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        this.logger.error(`애플 토큰 폐기 실패(userId=${userId}): ${reason}`);
      }
    }

    await this.usersService.deleteUser(userId);
  }

  async deleteExpiredRefreshTokens(): Promise<number> {
    return this.refreshTokensRepository.deleteExpired(new Date());
  }

  private generateRefreshToken(): string {
    return randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
  }
}
