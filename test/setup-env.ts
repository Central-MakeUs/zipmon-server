import { generateKeyPairSync, randomBytes } from 'crypto';

/**
 * E2E 는 DB 를 통째로 비우므로 접속값을 여기서 고정한다. 프로세스 환경변수가 `.env*` 파일보다 먼저라서
 * 개발자의 `.env.local` 에 다른 DB(`DATABASE_URL` 포함)가 적혀 있어도 그쪽으로 붙지 않는다.
 */
Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: '',
  DB_HOST: '127.0.0.1',
  DB_PORT: '55433',
  DB_USERNAME: 'postgres',
  DB_PASSWORD: 'postgres',
  DB_DATABASE: 'zipmon_e2e',
  DB_SYNCHRONIZE: 'false',
  DB_LOGGING: 'false',
  JWT_ACCESS_SECRET: randomBytes(32).toString('hex'),
  GOOGLE_CLIENT_IDS: 'google-app',
  APPLE_CLIENT_IDS: 'apple-app',
  APPLE_TEAM_ID: 'TEAM',
  APPLE_KEY_ID: 'KEY',
  APPLE_PRIVATE_KEY: generateKeyPairSync('ec', {
    namedCurve: 'P-256',
  }).privateKey.export({ type: 'pkcs8', format: 'pem' }),
  FCM_PROJECT_ID: 'zip-mon-e2e',
  FCM_CLIENT_EMAIL: 'fcm@e2e.test',
  FCM_PRIVATE_KEY: generateKeyPairSync('rsa', {
    modulusLength: 2048,
  }).privateKey.export({ type: 'pkcs8', format: 'pem' }),
});
