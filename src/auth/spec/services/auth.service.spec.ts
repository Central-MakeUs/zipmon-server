import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthTokenService } from 'src/auth-token/auth-token.service';
import { NotificationsService } from 'src/notifications/services/notifications.service';
import { Provider } from 'src/users/const/providers.const';
import { UsersService } from 'src/users/users.service';
import { RefreshTokensRepository } from '../../repositories/refresh-tokens.repository';
import { AppleRevokeService } from '../../services/apple-revoke.service';
import { AuthTransactionService } from '../../services/auth-transaction.service';
import { AuthService } from '../../services/auth.service';
import { SocialIdTokenService } from '../../services/social-id-token.service';

async function build() {
  const socialIdTokenService = {
    getProviderUid: jest.fn().mockResolvedValue('uid-1'),
  };
  const appleRevokeService = { revoke: jest.fn() };
  const authTransactionService = {
    createUserWithSections: jest.fn(),
    rotateRefreshToken: jest.fn(),
  };
  const usersService = {
    findUserByProvider: jest.fn(),
    getUserById: jest.fn(),
    deleteUser: jest.fn(),
  };
  const notificationsService = { deleteDevice: jest.fn() };
  const refreshTokensRepository = {
    findByTokenHash: jest.fn(),
    create: jest.fn(),
    deleteById: jest.fn(),
  };
  const moduleRef = await Test.createTestingModule({
    providers: [
      AuthService,
      { provide: SocialIdTokenService, useValue: socialIdTokenService },
      { provide: AppleRevokeService, useValue: appleRevokeService },
      { provide: AuthTransactionService, useValue: authTransactionService },
      {
        provide: AuthTokenService,
        useValue: { issueAccessToken: (id: number) => `access-${id}` },
      },
      { provide: UsersService, useValue: usersService },
      { provide: NotificationsService, useValue: notificationsService },
      { provide: RefreshTokensRepository, useValue: refreshTokensRepository },
    ],
  }).compile();
  moduleRef.useLogger(false);

  return {
    service: moduleRef.get(AuthService),
    appleRevokeService,
    authTransactionService,
    usersService,
    notificationsService,
    refreshTokensRepository,
  };
}

describe('AuthService', () => {
  const loginBody = { provider: Provider.GOOGLE, idToken: 'id-token' };

  describe('login', () => {
    it('있던 계정이면 새로 만들지 않고, 재발급 토큰은 해시만 저장한다', async () => {
      const t = await build();
      t.usersService.findUserByProvider.mockResolvedValue({
        id: 7,
        onboardedAt: new Date(),
      });

      const result = await t.service.login(loginBody);

      expect(result).toMatchObject({
        accessToken: 'access-7',
        isOnboarded: true,
      });
      expect(
        t.authTransactionService.createUserWithSections,
      ).not.toHaveBeenCalled();
      const [userId, tokenHash] = t.refreshTokensRepository.create.mock
        .calls[0] as [number, string];
      expect(userId).toBe(7);
      expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);
      expect(tokenHash).not.toBe(result.refreshToken);
    });

    it('첫 로그인이 겹쳐 계정을 못 만들었으면 먼저 만든 계정을 쓴다', async () => {
      const t = await build();
      t.usersService.findUserByProvider
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 8, onboardedAt: null });
      t.authTransactionService.createUserWithSections.mockResolvedValue(null);

      await expect(t.service.login(loginBody)).resolves.toMatchObject({
        accessToken: 'access-8',
        isOnboarded: false,
      });
    });
  });

  it('쓸 수 없는 재발급 토큰이면 401 이다', async () => {
    const t = await build();
    t.authTransactionService.rotateRefreshToken.mockResolvedValue(null);

    await expect(t.service.reissueToken({ refreshToken: 'x' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  describe('logout', () => {
    it('재발급 토큰 주인의 기기만 지운다', async () => {
      const t = await build();
      t.refreshTokensRepository.findByTokenHash.mockResolvedValue({
        id: 3,
        userId: 7,
      });

      await t.service.logout({ refreshToken: 'x', pushToken: 'push' });

      expect(t.notificationsService.deleteDevice).toHaveBeenCalledWith(
        7,
        'push',
      );
      expect(t.refreshTokensRepository.deleteById).toHaveBeenCalledWith(3);
    });

    it('모르는 토큰이면 아무것도 지우지 않고 끝낸다', async () => {
      const t = await build();
      t.refreshTokensRepository.findByTokenHash.mockResolvedValue(null);

      await t.service.logout({ refreshToken: 'x', pushToken: 'push' });

      expect(t.notificationsService.deleteDevice).not.toHaveBeenCalled();
      expect(t.refreshTokensRepository.deleteById).not.toHaveBeenCalled();
    });
  });

  describe('deleteMyAccount', () => {
    const appleUser = { authProvider: Provider.APPLE, providerUid: 'uid-1' };

    it('구글 계정은 애플을 부르지 않고 지운다', async () => {
      const t = await build();
      t.usersService.getUserById.mockResolvedValue({
        authProvider: Provider.GOOGLE,
      });

      await t.service.deleteMyAccount({}, 7);

      expect(t.appleRevokeService.revoke).not.toHaveBeenCalled();
      expect(t.usersService.deleteUser).toHaveBeenCalledWith(7);
    });

    it('애플 계정인데 인증 코드가 없으면 400 이고 지우지 않는다', async () => {
      const t = await build();
      t.usersService.getUserById.mockResolvedValue(appleUser);

      await expect(t.service.deleteMyAccount({}, 7)).rejects.toThrow(
        BadRequestException,
      );
      expect(t.usersService.deleteUser).not.toHaveBeenCalled();
    });

    it('애플 폐기가 실패해도 계정은 지운다', async () => {
      const t = await build();
      t.usersService.getUserById.mockResolvedValue(appleUser);
      t.appleRevokeService.revoke.mockRejectedValue(new Error('invalid_grant'));

      await t.service.deleteMyAccount({ authorizationCode: 'code' }, 7);

      expect(t.appleRevokeService.revoke).toHaveBeenCalledWith('code', 'uid-1');
      expect(t.usersService.deleteUser).toHaveBeenCalledWith(7);
    });
  });
});
