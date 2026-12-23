import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Provider } from '../const/providers.const';
import { UserModel } from '../entities/users.entity';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(UserModel)
    private readonly usersRepository: Repository<UserModel>,
  ) {}

  async findById(id: number): Promise<UserModel | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findByProvider(
    authProvider: Provider,
    providerUid: string,
  ): Promise<UserModel | null> {
    return this.usersRepository.findOne({
      where: { authProvider, providerUid },
    });
  }

  async deleteById(id: number): Promise<void> {
    await this.usersRepository.delete({ id });
  }
}
