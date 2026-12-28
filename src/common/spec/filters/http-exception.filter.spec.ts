import {
  ArgumentsHost,
  BadRequestException,
  ConflictException,
  HttpException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { HttpExceptionFilter } from '../../filters/http-exception.filter';

describe('HttpExceptionFilter', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => jest.restoreAllMocks());

  const send = (exception: unknown) => {
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', url: '/' }),
        getResponse: () => ({ status }),
      }),
    } as unknown as ArgumentsHost;

    new HttpExceptionFilter().catch(exception, host);

    return [status.mock.calls, json.mock.calls];
  };

  it.each([
    [
      '이유별 code 가 있으면 그대로 내보낸다',
      new ConflictException({ code: 'NICKNAME_TAKEN', message: '사용 중' }),
      409,
      { code: 'NICKNAME_TAKEN', message: '사용 중' },
    ],
    [
      'code 가 없으면 상태 이름을 쓴다',
      new NotFoundException('Cannot GET /'),
      404,
      { code: 'NOT_FOUND', message: 'Cannot GET /' },
    ],
    [
      '검증 문구가 여러 개면 하나로 합친다',
      new BadRequestException(['가', '나']),
      400,
      { code: 'BAD_REQUEST', message: '가, 나' },
    ],
    [
      '횟수 제한도 같은 모양이다',
      new HttpException('Too Many Requests', 429),
      429,
      { code: 'TOO_MANY_REQUESTS', message: 'Too Many Requests' },
    ],
    [
      '내부 오류의 내용은 내보내지 않는다',
      new Error('relation "users" does not exist'),
      500,
      { code: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' },
    ],
  ])('%s', (_name, exception, status, body) => {
    expect(send(exception)).toEqual([[[status]], [[body]]]);
  });
});
