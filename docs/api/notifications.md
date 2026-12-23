# notifications: 푸시 기기

테이블: `user_devices`, `push_logs`

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| PUT | `/devices` | `RegisterDeviceDto` | `RegisterDeviceResponseDto` |
| PATCH | `/devices/{id}` | `UpdateDeviceDto` | `UpdateDeviceResponseDto` |

알림을 언제 누구에게 보낼지는 `reminders`가 정하고, 여기서는 FCM 발송과 `push_logs` 기록을 맡는다.

## PUT /devices

푸시 토큰을 등록하거나 갱신한다. 화면 S-6, 앱 실행, C-1.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| platform | string | O | `ios` / `android` |
| pushToken | string | O | FCM 토큰. 255자까지 |

```json
{ "platform": "ios", "pushToken": "<FCM 토큰>" }
```

응답 200

```json
{ "id": 7, "pushOn": true }
```

- 처음 보는 토큰이면 `pushOn`은 `true`다. 있던 토큰이면 꺼 둔 값을 유지한다.
- 다른 계정으로 등록된 토큰이면 지금 계정으로 옮긴다.
- 앱은 `id`를 기억했다가 아래 API에 쓴다.

## PATCH /devices/{id}

이 기기의 알림을 켜고 끈다. 화면 C-1.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| pushOn | boolean | O | 알림을 받을지 |

응답 200

```json
{ "id": 7, "pushOn": false }
```

| 코드 | 언제 |
| --- | --- |
| 404 | 내 기기가 아님 |
