export const AUTH_MESSAGE = {
  INVALID_PROVIDER: '지원하지 않는 로그인 방식입니다.',
  ID_TOKEN_REQUIRED: 'ID 토큰이 필요합니다.',
  REFRESH_TOKEN_REQUIRED: '재발급 토큰이 필요합니다.',
  INVALID_PUSH_TOKEN: '푸시 토큰이 올바르지 않습니다.',
  INVALID_AUTHORIZATION_CODE: '애플 인증 코드가 올바르지 않습니다.',
  APPLE_AUTHORIZATION_CODE_REQUIRED: {
    code: 'APPLE_AUTHORIZATION_CODE_REQUIRED',
    message: '애플 인증을 한 번 더 해야 탈퇴할 수 있습니다.',
  },
  SOCIAL_LOGIN_FAILED: {
    code: 'SOCIAL_LOGIN_FAILED',
    message: '소셜 로그인에 실패했습니다. 다시 시도해 주세요.',
  },
  SOCIAL_PROVIDER_UNAVAILABLE: {
    code: 'SOCIAL_PROVIDER_UNAVAILABLE',
    message:
      '소셜 로그인 서버에 연결할 수 없습니다. 잠시 뒤 다시 시도해 주세요.',
  },
  LOGIN_EXPIRED: {
    code: 'LOGIN_EXPIRED',
    message: '로그인이 만료되었습니다. 다시 로그인해 주세요.',
  },
};
