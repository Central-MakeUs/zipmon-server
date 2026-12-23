/** 성공·실패 응답이 함께 쓰는 봉투. 앱은 이 모양 하나만 디코딩한다. */
export interface ResponseEnvelope<T = unknown> {
  statusCode: number;
  message: string;
  data: T;
}

export const SUCCESS_MESSAGE = 'Success';
