# auth: 로그인과 계정 삭제

테이블: `refresh_tokens`, `users`, `user_sections`, `user_devices`

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| POST | `/auth/login` | `LoginDto` | `LoginResponseDto` |
| POST | `/auth/refresh` | `ReissueTokenDto` | `ReissueTokenResponseDto` |
| POST | `/auth/logout` | `LogoutDto` | 없음 |
| DELETE | `/users/me` | `DeleteMyAccountDto` | 없음 |

## POST /auth/login

ID 토큰을 검증하고 우리 서버의 토큰을 준다. 처음이면 계정을 만든다. 화면 O-2. 인증: 없음.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| provider | string | O | `google` / `apple` |
| idToken | string | O | 구글·애플이 준 ID 토큰 |

```json
{
  "provider": "apple",
  "idToken": "<ID 토큰>"
}
```

응답 200

```json
{
  "accessToken": "<액세스 토큰>",
  "refreshToken": "<재발급 토큰>",
  "isOnboarded": false
}
```

- 처음이면 `users` 1행과 `user_sections` 3행을 한 트랜잭션에서 만든다. 계정을 만들어도 200이다.
- 계정을 만들 때 약관 동의 시각을 적는다. 그러니 앱은 로그인 버튼과 함께 약관 안내 문구를 보여 줘야 한다.
- 액세스 토큰은 1시간, 재발급 토큰은 60일 동안 쓸 수 있다.
- `isOnboarded`가 `false`면 온보딩으로 보낸다. 닉네임까지 정했는지는 `GET /users/me`의 `nickname`으로 안다.

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 401 | `SOCIAL_LOGIN_FAILED` | ID 토큰 검증 실패 |
| 503 | `SOCIAL_PROVIDER_UNAVAILABLE` | 구글·애플의 공개키를 받지 못함. 잠시 뒤 다시 시도한다 |

## POST /auth/refresh

토큰을 다시 발급한다. 쓰던 재발급 토큰은 지운다. 인증: 없음(액세스 토큰이 만료됐을 때 부른다).

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| refreshToken | string | O | 가지고 있던 재발급 토큰 |

응답 200

```json
{
  "accessToken": "<새 액세스 토큰>",
  "refreshToken": "<새 재발급 토큰>"
}
```

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 401 | `LOGIN_EXPIRED` | 없거나, 이미 썼거나, 만료된 토큰. 앱은 로그인 화면으로 보낸다 |

## POST /auth/logout

이 기기에서 로그아웃한다. 화면 C-1. 인증: 없음. 액세스 토큰이 만료돼도 로그아웃할 수 있게 재발급 토큰으로 사용자를 찾는다.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| refreshToken | string | O | 지울 재발급 토큰 |
| pushToken | string | - | 이 기기의 푸시 토큰. 알림을 허용하지 않았으면 뺀다 |

응답 204, 본문 없음

- `pushToken`은 재발급 토큰의 주인이 가진 기기일 때만 지운다.
- 이미 지워진 재발급 토큰이어도 204다. 이때는 아무것도 지우지 않는다.

## DELETE /users/me

계정을 바로 지운다. 되돌릴 수 없다. 화면 C-3. 경로만 유저 아래이고 코드는 `auth`에 둔다.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| authorizationCode | string | 애플만 | 탈퇴 직전에 애플 인증을 한 번 더 해서 받은 값. 구글 계정은 본문 없이 보낸다 |

응답 204, 본문 없음

- 애플 계정이면 `authorizationCode`를 애플 토큰으로 바꿔 바로 폐기한다. 토큰은 저장하지 않는다.
- 바꿔서 받은 애플 계정(`sub`)이 지금 계정과 다르면 폐기하지 않는다 (제안).
- 폐기에 실패해도 계정은 지우고 로그를 남긴다 (제안).
- 나머지 데이터는 FK의 `ON DELETE CASCADE`로 지워진다.

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 400 | `APPLE_AUTHORIZATION_CODE_REQUIRED` | 애플 계정인데 `authorizationCode`가 없음 |
