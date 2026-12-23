import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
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

  async findByNickname(nickname: string): Promise<UserModel | null> {
    return this.usersRepository.findOne({ where: { nickname } });
  }

  async findTimeZones(): Promise<string[]> {
    const rows = await this.usersRepository
      .createQueryBuilder('user')
      .select('DISTINCT user.timezone', 'timezone')
      .getRawMany<{ timezone: string }>();

    return rows.map((row) => row.timezone);
  }

  async findOnboardedByTimeZones(timeZones: string[]): Promise<UserModel[]> {
    if (timeZones.length === 0) return [];

    return this.usersRepository.find({
      where: { timezone: In(timeZones), onboardedAt: Not(IsNull()) },
      order: { id: 'ASC' },
    });
  }

  async update(
    id: number,
    values: Partial<Pick<UserModel, 'nickname' | 'avatarNo' | 'timezone'>>,
  ): Promise<void> {
    await this.usersRepository.update({ id }, values);
  }

  async deleteById(id: number): Promise<void> {
    await this.usersRepository.delete({ id });
  }
}
