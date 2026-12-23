# users: 내 정보

테이블: `users`

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| GET | `/users/me` | 없음 | `GetMyProfileResponseDto` |
| GET | `/users/nickname-availability` | `GetNicknameAvailabilityQueryDto` | `GetNicknameAvailabilityResponseDto` |
| PATCH | `/users/me` | `UpdateUserDto` | `GetMyProfileResponseDto` |

`DELETE /users/me`는 [auth](auth.md)에 있다.

## GET /users/me

앱을 켤 때 부른다.

응답 200

```json
{
  "id": 1,
  "nickname": "먼지사냥꾼",
  "avatarNo": 3,
  "timezone": "Asia/Seoul",
  "isOnboarded": true,
  "hasFirstKill": true
}
```

| 필드 | 설명 |
| --- | --- |
| nickname | 아직 정하지 않았으면 `null` |
| isOnboarded | `onboarded_at`이 있는지 |
| hasFirstKill | `first_kill_at`이 있는지 |

## GET /users/nickname-availability

닉네임을 쓸 수 있는지 확인한다. 화면 O-3, C-2.

| 쿼리 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| nickname | string | O | 확인할 닉네임 |

응답 200

```json
{ "isAvailable": false, "reason": "duplicated" }
```

| reason | 뜻 |
| --- | --- |
| `null` | 쓸 수 있음 |
| `invalid` | 한글·영문·숫자 2~10자가 아님 |
| `duplicated` | 다른 사람이 쓰고 있음 |

규칙에 어긋나도 400이 아니라 `invalid`로 준다. 지금 내 닉네임은 쓸 수 있는 것으로 본다 (제안).

## PATCH /users/me

보낸 필드만 바꾼다. 화면 O-3, C-2, 앱 실행(시간대).

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| nickname | string | - | 한글·영문·숫자 2~10자 |
| avatarNo | number | - | 1~6 |
| timezone | string | - | IANA 이름. 예: `Asia/Seoul` |

```json
{ "nickname": "먼지사냥꾼", "avatarNo": 3 }
```

응답 200: `GET /users/me`와 같다.

시간대가 바뀌었으면 앱은 이 요청이 끝난 뒤 홈 API를 부른다.

| 코드 | 언제 |
| --- | --- |
| 409 | 다른 사람이 쓰는 닉네임 |
