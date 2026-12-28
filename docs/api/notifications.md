# notifications: 푸시 기기

테이블: `user_devices`, `push_logs`

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| PUT | `/devices` | `RegisterDeviceDto` | `RegisterDeviceResponseDto` |
| PATCH | `/devices/{id}` | `UpdateDeviceDto` | `UpdateDeviceResponseDto` |

알림을 언제 누구에게 보낼지는 `reminders`가 정하고, 여기서는 FCM 발송과 `push_logs` 기록을 맡는다.

앱이 받는 알림의 `data` (제안):

| 알림 | data | 여는 화면 |
| --- | --- | --- |
| 저녁 알림 | `{ "type": "daily" }` | H-1 |
| 한 주 요약 | `{ "type": "weekly_card", "weekStart": "2026-12-21" }` | R-3 |

- 문구는 저녁 알림이 "화장실 몬스터가 깨어 있어요. '변기 청소', 10분이면 끝나요.", 한 주 요약이 "이번 주에 집안일을 12번 끝냈어요. 한 주를 돌아볼까요?"다.
- 서버는 5분마다 돌며 현지 시각이 20:00~20:14(일요일 요약은 21:00~21:14)인 사용자에게 보낸다. 서버가 잠깐 멈춰도 놓치지 않게 하려는 것이고, 하루에 한 번만 나간다 (제안).
- FCM이 없는 토큰이라고 답하면 그 기기를 지운다 (제안).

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
{ "id": 7, "isPushOn": true }
```

- 처음 보는 토큰이면 `isPushOn`은 `true`다. 있던 토큰이면 꺼 둔 값을 유지한다.
- 다른 계정으로 등록된 토큰이면 지금 계정으로 옮긴다.
- 앱은 `id`를 기억했다가 아래 API에 쓴다.

## PATCH /devices/{id}

이 기기의 알림을 켜고 끈다. 화면 C-1.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| isPushOn | boolean | O | 알림을 받을지 |

응답 200

```json
{ "id": 7, "isPushOn": false }
```

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 404 | `DEVICE_NOT_FOUND` | 내 기기가 아님 |
