export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
export const FCM_REQUEST_TIMEOUT_MS = 5000;

/** 만료 직전에 쓰다 실패하지 않게 1분 먼저 다시 받는다. */
export const FCM_TOKEN_REFRESH_MARGIN_MS = 60_000;

/** `user_devices.push_token` 컬럼 길이. */
export const PUSH_TOKEN_MAX_LENGTH = 255;

export interface PushMessage {
  title: string;
  body: string;
  /** 앱이 어느 화면을 열지 정하는 값. FCM 은 문자열만 받는다. */
  data: Record<string, string>;
}

export enum PushResult {
  SENT = 'sent',
  /** 앱을 지웠거나 토큰이 바뀌어 다시는 보낼 수 없다. */
  UNREGISTERED = 'unregistered',
  FAILED = 'failed',
}
