import { Injectable } from '@nestjs/common';
import { DEFAULT_SECTION_CODES } from 'src/sections/const/section.const';
import { UserSectionModel } from 'src/sections/entities/user-section.entity';
import { Provider } from 'src/users/const/providers.const';
import { UserModel } from 'src/users/entities/users.entity';
import { DataSource, MoreThan } from 'typeorm';
import { RefreshTokenModel } from '../entities/refresh-token.entity';

@Injectable()
export class AuthTransactionService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * 같은 소셜 계정의 첫 로그인이 겹치면 뒤에 온 쪽은 유니크에 걸려 아무것도 넣지 않고 null 을 돌려준다.
   * 그때는 먼저 만든 계정을 다시 찾으면 된다.
   */
  async createUserWithSections(
    authProvider: Provider,
    providerUid: string,
  ): Promise<UserModel | null> {
    return this.dataSource.transaction(async (manager) => {
      const inserted = await manager
        .createQueryBuilder()
        .insert()
        .into(UserModel)
        .values({ authProvider, providerUid, termsAgreedAt: new Date() })
        .orIgnore()
        .returning(['id'])
        .execute();
      const [row] = inserted.raw as { id: number }[];
      if (!row) return null;

      await manager.insert(
        UserSectionModel,
        DEFAULT_SECTION_CODES.map((sectionCode) => ({
          userId: row.id,
          sectionCode,
        })),
      );

      return manager.findOneByOrFail(UserModel, { id: row.id });
    });
  }

  /**
   * 쓰던 행을 지우고 새 행을 만든다. 없거나 만료됐으면 null.
   * 같은 토큰이 동시에 두 번 오면 지우는 데 성공한 쪽만 새 토큰을 받는다.
   */
  async rotateRefreshToken(
    oldTokenHash: string,
    newTokenHash: string,
    newExpiresAt: Date,
  ): Promise<number | null> {
    return this.dataSource.transaction(async (manager) => {
      const current = await manager.findOneBy(RefreshTokenModel, {
        tokenHash: oldTokenHash,
        expiresAt: MoreThan(new Date()),
      });
      if (!current) return null;

      const deleted = await manager.delete(RefreshTokenModel, {
        id: current.id,
      });
      if (deleted.affected !== 1) return null;

      await manager.insert(RefreshTokenModel, {
        userId: current.userId,
        tokenHash: newTokenHash,
        expiresAt: newExpiresAt,
      });

      return current.userId;
    });
  }
}
