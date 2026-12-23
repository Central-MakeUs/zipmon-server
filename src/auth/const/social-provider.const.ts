import { Provider } from 'src/users/const/providers.const';

export interface SocialProviderConfig {
  issuers: string[];
  jwksUrl: string;
  /** 허용할 클라이언트 ID 목록(콤마 구분)이 든 환경변수 이름. */
  clientIdsEnv: string;
}

export const SOCIAL_PROVIDERS: Record<Provider, SocialProviderConfig> = {
  [Provider.GOOGLE]: {
    /** 구글은 두 모양을 모두 쓴다. */
    issuers: ['https://accounts.google.com', 'accounts.google.com'],
    jwksUrl: 'https://www.googleapis.com/oauth2/v3/certs',
    clientIdsEnv: 'GOOGLE_CLIENT_IDS',
  },
  [Provider.APPLE]: {
    issuers: ['https://appleid.apple.com'],
    jwksUrl: 'https://appleid.apple.com/auth/keys',
    clientIdsEnv: 'APPLE_CLIENT_IDS',
  },
};
