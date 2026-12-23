/**
 * PostgreSQL `integer`(int4)의 범위. 엔티티 id 가 이 타입이다.
 *
 * id 를 받는 쿼리 값(`cursor` 등)에 `@Max` 로, 경로·쿼리 정수는 `ParsePgIntPipe` 로 건다.
 * 범위 밖 값이 그대로 내려가면 PostgreSQL 이 범위 오류(22003)를 내고 500 이 된다.
 */
export const PG_INT_MAX = 2_147_483_647;
export const PG_INT_MIN = -2_147_483_648;
