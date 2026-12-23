export interface HealthComponentStatus {
  status: 'up' | 'down';
  responseTime?: number;
  error?: string;
}

export interface HealthCheckResult {
  status: 'ok' | 'error';
  uptime: number;
  timestamp: string;
  checks: { database: HealthComponentStatus };
}

/** 로드밸런서 헬스체크의 타임아웃보다 짧아야 503 본문이 나간다. */
export const HEALTH_PING_TIMEOUT_MS = 3000;
