/** 닉네임은 한글·영문·숫자 2~10자다(O-3). 컬럼 길이도 이 값을 쓴다. */
export const NICKNAME_MIN_LENGTH = 2;
export const NICKNAME_MAX_LENGTH = 10;

/** 몬스터 아바타는 1~6번이다(O-3). */
export const AVATAR_NO_MIN = 1;
export const AVATAR_NO_MAX = 6;

/** 기기 시간대를 아직 못 받은 계정의 기본값. 앱을 열 때마다 기기 값으로 갱신한다. */
export const DEFAULT_TIMEZONE = 'Asia/Seoul';

/** 완성된 한글·영문·숫자만 받는다. 자음·모음만 쓴 글자(ㅋㅋ)와 공백은 안 된다. */
export const NICKNAME_PATTERN = new RegExp(
  `^[가-힣a-zA-Z0-9]{${NICKNAME_MIN_LENGTH},${NICKNAME_MAX_LENGTH}}$`,
);

/** `users.timezone` 컬럼 길이. */
export const TIMEZONE_MAX_LENGTH = 40;

export enum NicknameUnavailableReason {
  INVALID = 'invalid',
  DUPLICATED = 'duplicated',
}
