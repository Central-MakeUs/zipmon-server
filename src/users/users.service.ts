import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUniqueViolation } from 'src/common/utils/is-unique-violation';
import { EntityManager } from 'typeorm';
import {
  NICKNAME_PATTERN,
  NicknameUnavailableReason,
} from './const/profile.const';
import { Provider } from './const/providers.const';
import { USERS_MESSAGE } from './const/users-message.const';
import { UpdateUserDto } from './dto/request/update-user.dto';
import { GetMyProfileResponseDto } from './dto/response/get-my-profile-response.dto';
import { GetNicknameAvailabilityResponseDto } from './dto/response/get-nickname-availability-response.dto';
import { UserModel } from './entities/users.entity';
import { UsersRepository } from './repositories/users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async getUserById(id: number): Promise<UserModel> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException(USERS_MESSAGE.USER_NOT_FOUND);
    }

    return user;
  }

  /**
   * 사용자 행을 잠그고 가져온다. 한 사용자의 집안일·기록·대청소·큰 몬스터를 바꾸는 트랜잭션은 모두 이것으로 시작해
   * 한 번에 하나씩 돈다 — 칸 수와 오늘 몫은 여러 행을 세어 정하므로 겹치면 틀어진다.
   */
  async getUserForUpdate(
    manager: EntityManager,
    id: number,
  ): Promise<UserModel> {
    const user = await manager.findOne(UserModel, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!user) {
      throw new NotFoundException(USERS_MESSAGE.USER_NOT_FOUND);
    }

    return user;
  }

  async findUserByProvider(
    provider: Provider,
    providerUid: string,
  ): Promise<UserModel | null> {
    return this.usersRepository.findByProvider(provider, providerUid);
  }

  async findTimeZones(): Promise<string[]> {
    return this.usersRepository.findTimeZones();
  }

  async findOnboardedUsersByTimeZones(
    timeZones: string[],
  ): Promise<UserModel[]> {
    return this.usersRepository.findOnboardedByTimeZones(timeZones);
  }

  async getMyProfile(userId: number): Promise<GetMyProfileResponseDto> {
    const user = await this.getUserById(userId);

    return {
      id: user.id,
      nickname: user.nickname,
      avatarNo: user.avatarNo,
      timezone: user.timezone,
      isOnboarded: user.onboardedAt !== null,
      hasFirstKill: user.firstKillAt !== null,
    };
  }

  async getNicknameAvailability(
    nickname: string,
    userId: number,
  ): Promise<GetNicknameAvailabilityResponseDto> {
    if (!NICKNAME_PATTERN.test(nickname)) {
      return { isAvailable: false, reason: NicknameUnavailableReason.INVALID };
    }

    const owner = await this.usersRepository.findByNickname(nickname);
    if (owner && owner.id !== userId) {
      return {
        isAvailable: false,
        reason: NicknameUnavailableReason.DUPLICATED,
      };
    }

    return { isAvailable: true, reason: null };
  }

  async updateUser(
    body: UpdateUserDto,
    userId: number,
  ): Promise<GetMyProfileResponseDto> {
    const user = await this.getUserById(userId);

    /** 확인과 저장 사이에 다른 사람이 먼저 쓸 수 있어서 중복은 DB 의 유니크로 판단한다. */
    try {
      await this.usersRepository.update(userId, {
        nickname: body.nickname ?? user.nickname,
        avatarNo: body.avatarNo ?? user.avatarNo,
        timezone: body.timezone ?? user.timezone,
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(USERS_MESSAGE.NICKNAME_TAKEN);
      }
      throw error;
    }

    return this.getMyProfile(userId);
  }

  /** 나머지 테이블은 `user_id` FK 의 ON DELETE CASCADE 로 함께 지워진다. */
  async deleteUser(id: number): Promise<void> {
    await this.usersRepository.deleteById(id);
  }
}
