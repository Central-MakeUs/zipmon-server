import { INestApplication } from '@nestjs/common';
import { AuthTokenService } from 'src/auth-token/auth-token.service';
import { AuthTransactionService } from 'src/auth/services/auth-transaction.service';
import { Provider } from 'src/users/const/providers.const';
import request from 'supertest';
import { App } from 'supertest/types';

/** 응답은 테스트마다 모양이 달라서 느슨하게 받는다. */

export type Data = any;

export interface E2eResponse {
  status: number;
  data: Data;
  /** 실패했을 때만 있다. */
  code?: string;
}

/** `Date` 만 바꾼다. 타이머까지 멈추면 DB 연결이 멈춘다. */
export function setNow(now: string): void {
  jest.useFakeTimers({
    now: new Date(now),
    doNotFake: [
      'hrtime',
      'nextTick',
      'performance',
      'queueMicrotask',
      'setImmediate',
      'clearImmediate',
      'setInterval',
      'clearInterval',
      'setTimeout',
      'clearTimeout',
    ],
  });
}

/** 로그인 API 는 횟수 제한이 있어서 계정과 토큰을 서비스로 만든다. */
export class E2eUser {
  private constructor(
    private readonly app: INestApplication<App>,
    readonly id: number,
  ) {}

  static async create(
    app: INestApplication<App>,
    uid = 'user',
  ): Promise<E2eUser> {
    const user = await app
      .get(AuthTransactionService)
      .createUserWithSections(Provider.GOOGLE, uid);

    return new E2eUser(app, user!.id);
  }

  async call(
    method: 'get' | 'post' | 'put' | 'patch' | 'delete',
    path: string,
    body?: object,
  ): Promise<E2eResponse> {
    /** 시계를 돌려도 만료되지 않게 부를 때마다 새로 만든다. */
    const token = await this.app
      .get(AuthTokenService)
      .issueAccessToken(this.id);
    const response = await request(this.app.getHttpServer())
      [method](`/api/v1${path}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

    const { data, code } = response.body as { data: unknown; code?: string };

    return { status: response.status, data, code };
  }

  /** 기본 집안일을 고르고, 템플릿 id 로 내 집안일 id 를 찾는 함수를 준다. */
  async select(...templateIds: number[]): Promise<(id: number) => number> {
    await this.call('put', '/chores/selection', { templateIds });
    const { data } = await this.call('get', '/chores');
    const chores = data.chores as { id: number; templateId: number }[];

    return (templateId) =>
      chores.find((chore) => chore.templateId === templateId)!.id;
  }
}
