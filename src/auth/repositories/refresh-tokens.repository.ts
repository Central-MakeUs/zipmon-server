import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import { RefreshTokenModel } from '../entities/refresh-token.entity';

@Injectable()
export class RefreshTokensRepository {
  constructor(
    @InjectRepository(RefreshTokenModel)
    private readonly refreshTokensRepository: Repository<RefreshTokenModel>,
  ) {}

  async findByTokenHash(tokenHash: string): Promise<RefreshTokenModel | null> {
    return this.refreshTokensRepository.findOne({ where: { tokenHash } });
  }

  async create(
    userId: number,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.refreshTokensRepository.insert({ userId, tokenHash, expiresAt });
  }

  async deleteById(id: number): Promise<void> {
    await this.refreshTokensRepository.delete({ id });
  }

  async deleteExpired(now: Date): Promise<number> {
    const result = await this.refreshTokensRepository.delete({
      expiresAt: LessThanOrEqual(now),
    });

    return result.affected ?? 0;
  }
}
