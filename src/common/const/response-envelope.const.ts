/** 본문이 있는 성공 응답의 봉투. */
export interface ResponseEnvelope<T = unknown> {
  statusCode: number;
  message: string;
  data: T;
}

/** 실패 응답. 봉투로 감싸지 않는다(집몬 팀 공통 규칙). 앱은 `code` 로 이유를 구분하고 `message` 를 보여 준다. */
export interface ErrorResponse {
  code: string;
  message: string;
}

export const SUCCESS_MESSAGE = 'Success';
