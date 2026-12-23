import { Injectable, NotFoundException } from '@nestjs/common';
import { Provider } from './const/providers.const';
import { USERS_MESSAGE } from './const/users-message.const';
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

  async findUserByProvider(
    provider: Provider,
    providerUid: string,
  ): Promise<UserModel | null> {
    return this.usersRepository.findByProvider(provider, providerUid);
  }

  /** 나머지 테이블은 `user_id` FK 의 ON DELETE CASCADE 로 함께 지워진다. */
  async deleteUser(id: number): Promise<void> {
    await this.usersRepository.deleteById(id);
  }
}
