# records: 처치 기록

테이블: `chore_records`, `user_chores`, `weekly_bosses`, `user_rewards`, `users`(첫 처치)

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| POST | `/chores/{id}/records` | `CreateRecordDto` | `CreateRecordResponseDto` |
| DELETE | `/records/{id}` | 없음 | 없음 |
| GET | `/records` | `GetRecordsQueryDto` | `GetRecordsResponseDto` |

기록, 다음 등장일, 큰 몬스터, 기념품은 한 트랜잭션에서 바꾼다. [deep-cleanings](deep-cleanings.md)도 이 모듈의 서비스를 쓴다.

## POST /chores/{id}/records

집안일 하나를 끝냈다고 기록한다. 화면 S-2, S-3, S-5, H-4, H-1j.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| requestId | string(UUID) | O | 앱이 처치마다 새로 만드는 값. 다시 보낼 때는 같은 값을 쓴다 |
| source | string | O | `timer` / `already_done` |
| durationSec | number | `timer`만 | 걸린 시간. 1 이상. `already_done`이면 보내지 않는다 |

```json
{
  "requestId": "3f0c8a52-6f1e-4c55-9a53-0d6f0f6f2b11",
  "source": "timer",
  "durationSec": 540
}
```

응답 201

```json
{
  "recordId": 120,
  "nextAppearOn": "2026-12-30",
  "nextEstimatedMinutes": 9,
  "nextEstimateBasis": "average",
  "isFirstKill": false,
  "boss": {
    "isDefeatedNow": true,
    "reward": { "code": "small_trophy", "name": "작은 트로피" }
  },
  "plant": { "stage": "bud", "flowerCode": "tulip", "isStageUp": false }
}
```

| 필드 | 설명 |
| --- | --- |
| isFirstKill | 이 계정의 첫 처치인지. S-6을 띄운다 |
| boss.isDefeatedNow | 이번 처치로 재웠는지. W-4를 띄운다 |
| boss.reward | 이번에 받은 기념품. 없으면 `null` |
| plant.stage, plant.flowerCode | [chores](chores.md)의 `GET /users/me/room`과 같다 |
| plant.isStageUp | 이번 처치로 화분이 자랐는지. R-1 토스트를 띄운다 |

- 처치 시각은 서버가 요청을 받은 시각이다.
- 빨래 널기를 끝내면 빨래 돌리기의 다음 등장일도 널기와 같은 날로 정한다.
- 빨래 널기를 끝내면 빨래 개기의 다음 등장일을 다음 날로 정한다. 아직 안 갠 빨래가 있어서 이미 정해져 있으면 그대로 둔다 (제안). 빨래 개기를 끝내면 `nextAppearOn`은 `null`이다.
- 큰 몬스터의 남은 칸은 담지 않는다. 홈으로 돌아가 `GET /bosses/current`로 받는다.
- 잠든 집안일도, 오늘 이미 한 집안일도 기록할 수 있다.
- 이번 주 큰 몬스터가 없으면 이때 만든다. 온보딩을 끝낸 주에는 만들지 않는다.
- 미뤄 둔 집안일이면 미루기를 푼다. 대청소에서 끝낼 때도 같다.
- 같은 `requestId`가 다시 오면 새로 만들지 않고 처음 기록의 결과를 준다. 이때도 201이다. 처음 결과를 다시 계산할 수 있게 `done_at`, `first_kill_at`, `defeated_at`, `earned_at`에 같은 시각을 적는다 (제안).

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 404 | `CHORE_NOT_FOUND` | 내 집안일이 아니거나 삭제함 |
| 409 | `REQUEST_ID_REUSED` | 같은 `requestId`를 다른 집안일에 씀 |

## DELETE /records/{id}

처치를 되돌린다. 화면 S-4.

응답 204, 본문 없음

- 다음 등장일은 처치 직전 값으로, 마지막으로 한 날은 남은 기록 중 가장 최근 값으로 돌린다. 기록하면서 풀린 미루기는 되살리지 않는다 (제안).
- 빨래 널기를 되돌리면 그 기록이 정한 빨래 개기의 등장일도 지우고, 빨래 돌리기의 등장일도 돌린다.
- 되돌려서 칸이 다 차지 않으면 재운 큰 몬스터와 받은 트로피도 취소한다. 다시 채우면 다시 받는다.
- 남은 기록이 하나도 없으면 첫 처치도 취소한다. 다음 처치의 `isFirstKill`이 다시 `true`다.
- 앱은 되돌린 뒤 홈 API를 다시 부른다.

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 404 | `RECORD_NOT_FOUND` | 내 기록이 아님 |
| 409 | `RECORD_NOT_LATEST` | 그 집안일의 가장 최근 기록이 아님 |
| 409 | `RECORD_FROM_DEEP_CLEANING` | 대청소에서 만든 기록. 되돌릴 수 없다 |

## GET /records

한 달 치 기록이다. 화면 M-2의 달력과 그날 한 일을 앱이 이것으로 그린다.

| 쿼리 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| month | string | O | `YYYY-MM`. 사용자의 현지 날짜로 나눈다 |

응답 200

```json
{
  "records": [
    {
      "id": 120,
      "choreId": 31,
      "choreName": "변기 청소",
      "zoneCode": "bath_toilet",
      "doneAt": "2026-12-23T11:20:00.000Z",
      "doneOn": "2026-12-23",
      "durationSec": 540,
      "nextAppearOn": "2026-12-30"
    }
  ]
}
```

- 최근 기록부터 준다. 삭제한 집안일의 기록도 들어 있다.
- `doneOn`은 현지 날짜다. 앱이 날짜별로 묶을 때 쓴다.
- `durationSec`은 타이머로 잰 기록만 값이 있다. "이미 했어요"와 대청소는 `null`이다.
- `nextAppearOn`은 가장 최근 기록이면 `user_chores.next_appear_on`, 예전 기록이면 같은 집안일의 바로 다음 기록에 있는 `prev_next_appear_on`이다. 다음 기록이 다른 달에 있어도 찾아야 한다. 삭제한 집안일의 가장 최근 기록이면 `null`이다 (제안).
