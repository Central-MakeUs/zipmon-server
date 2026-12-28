import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { AppService } from '../app.service';

describe('AppService.checkHealth', () => {
  afterEach(() => jest.restoreAllMocks());

  async function build(query: jest.Mock) {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: getDataSourceToken(), useValue: { query } },
      ],
    }).compile();

    return moduleRef.get(AppService);
  }

  it('DB 가 끊기면 down 만 알리고, 내부 오류 문구는 로그에만 남긴다', async () => {
    const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const service = await build(
      jest.fn().mockRejectedValue(new Error('connect ECONNREFUSED 10.0.0.5')),
    );

    const health = await service.checkHealth();

    expect(health.status).toBe('error');
    expect(health.checks).toEqual({ database: { status: 'down' } });
    expect(logError).toHaveBeenCalledWith(
      expect.stringContaining('connect ECONNREFUSED 10.0.0.5'),
    );
  });

  it('DB 가 정상이면 응답 시간을 준다', async () => {
    const service = await build(jest.fn().mockResolvedValue([]));

    const health = await service.checkHealth();

    expect(health).toMatchObject({
      status: 'ok',
      checks: { database: { status: 'up', responseTime: expect.any(Number) } },
    });
  });
});
