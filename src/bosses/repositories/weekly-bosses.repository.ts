import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, LessThan, Repository } from 'typeorm';
import { BossStatus } from '../const/boss-status.const';
import { WeeklyBossModel } from '../entities/weekly-boss.entity';

@Injectable()
export class WeeklyBossesRepository {
  constructor(
    @InjectRepository(WeeklyBossModel)
    private readonly weeklyBossesRepository: Repository<WeeklyBossModel>,
  ) {}

  async findByWeekStart(
    userId: number,
    weekStart: string,
    manager?: EntityManager,
  ): Promise<WeeklyBossModel | null> {
    return this.repositoryOf(manager).findOne({ where: { userId, weekStart } });
  }

  async create(
    userId: number,
    weekStart: string,
    totalCells: number,
    manager: EntityManager,
  ): Promise<WeeklyBossModel> {
    return this.repositoryOf(manager).save({ userId, weekStart, totalCells });
  }

  async expireBefore(
    userId: number,
    weekStart: string,
    manager: EntityManager,
  ): Promise<void> {
    await this.repositoryOf(manager).update(
      { userId, status: BossStatus.ACTIVE, weekStart: LessThan(weekStart) },
      { status: BossStatus.EXPIRED },
    );
  }

  async updateDefeated(
    id: number,
    defeatedAt: Date,
    manager: EntityManager,
  ): Promise<void> {
    await this.repositoryOf(manager).update(
      { id },
      { status: BossStatus.DEFEATED, defeatedAt },
    );
  }

  async updateUndefeated(
    id: number,
    status: BossStatus.ACTIVE | BossStatus.EXPIRED,
    manager: EntityManager,
  ): Promise<void> {
    await this.repositoryOf(manager).update(
      { id },
      { status, defeatedAt: null },
    );
  }

  private repositoryOf(manager?: EntityManager): Repository<WeeklyBossModel> {
    return (
      manager?.getRepository(WeeklyBossModel) ?? this.weeklyBossesRepository
    );
  }
}
