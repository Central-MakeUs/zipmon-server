# deep-cleanings: 대청소

테이블: `deep_cleanings`, `chore_records`, `user_rewards`

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| POST | `/deep-cleanings` | `CreateDeepCleaningDto` | `GetDeepCleaningResponseDto` |
| GET | `/deep-cleanings/current` | 없음 | `GetDeepCleaningResponseDto` 또는 `null` |
| POST | `/deep-cleanings/{id}/start` | 없음 | `GetDeepCleaningResponseDto` |
| PUT | `/deep-cleanings/{id}/checks/{choreId}` | 없음 | `CheckDeepCleaningChoreResponseDto` |
| DELETE | `/deep-cleanings/{id}/checks/{choreId}` | 없음 | `UncheckDeepCleaningChoreResponseDto` |
| POST | `/deep-cleanings/{id}/finish` | 없음 | `FinishDeepCleaningResponseDto` |
| DELETE | `/deep-cleanings/{id}` | 없음 | 없음 |

`{id}`가 있는 API는 내 대청소가 아니면 404다. 공간과 체크리스트를 고르는 화면(D-1, D-2)은 [chores](chores.md)의 `GET /chores`로 그린다.

상태에 따라 할 수 있는 일:

| status | 시작 | 체크·취소 | 끝내기 | 그만두기 |
| --- | --- | --- | --- | --- |
| `scheduled` | O | 409 | 409 | O |
| `in_progress` | 409 | O | 체크가 1개 이상이면 O | 체크가 0개면 O |
| `finished`, `cancelled` | 409 | 409 | 409 | 409 |

## POST /deep-cleanings

대청소를 만든다. 화면 D-2.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| choreIds | number[] | O | 체크를 켜 둔 내 집안일의 id. 1개 이상, 겹치면 400. 배열 순서가 화면 순서 |
| scheduledAt | string | - | 시작 시각. 빼면 바로 시작한다. 지난 시각이거나 시간대(`Z`, `+09:00`)가 없으면 400 (제안) |

```json
{ "choreIds": [31, 45, 52], "scheduledAt": "2026-12-26T01:00:00.000Z" }
```

응답 201

```json
{
  "id": 8,
  "status": "scheduled",
  "scheduledAt": "2026-12-26T01:00:00.000Z",
  "startedAt": null,
  "checkedCount": 0,
  "totalCount": 3,
  "items": [
    { "choreId": 31, "name": "변기 청소", "zoneCode": "bath_toilet", "baseMinutes": 10, "isChecked": false },
    { "choreId": 45, "name": "책상 닦기", "zoneCode": "living_desk", "baseMinutes": 5, "isChecked": false },
    { "choreId": 52, "name": "어항 물 갈기", "zoneCode": "living_window", "baseMinutes": 20, "isChecked": false }
  ]
}
```

바로 시작하면 `status`는 `in_progress`, `scheduledAt`은 `null`이고 `startedAt`에 값이 있다.

| 코드 | 언제 |
| --- | --- |
| 404 | 내 집안일이 아니거나 삭제한 id가 있음 |
| 409 | 예약했거나 진행 중인 대청소가 있음 |

## GET /deep-cleanings/current

예약했거나 진행 중인 대청소를 준다. 홈, 화면 D-2b.

응답 200: `POST /deep-cleanings`와 같다. 없으면 404가 아니라 `data`가 `null`이다.

## POST /deep-cleanings/{id}/start

예약한 대청소를 시작한다. 예약 시각 전에도, 지난 뒤에도 된다. 화면 D-2b.

응답 200: `POST /deep-cleanings`와 같고 `status`는 `in_progress`다.

## PUT /deep-cleanings/{id}/checks/{choreId}

항목을 체크한다. 그 집안일을 끝낸 것으로 바로 기록한다. 화면 D-2b.

요청 본문 없음. 응답 200

```json
{
  "checkedCount": 1,
  "totalCount": 3,
  "record": {
    "recordId": 121,
    "nextAppearOn": "2027-01-02",
    "nextEstimatedMinutes": 9,
    "nextEstimateBasis": "average",
    "isFirstKill": false,
    "boss": { "isDefeatedNow": false, "reward": null },
    "plant": { "stage": "growing", "isStageUp": false }
  }
}
```

- `record`는 [records](records.md)의 `POST /chores/{id}/records` 응답과 같다. 체크하다가 큰 몬스터를 재우면 트로피도 이때 받는다.
- 이미 체크한 항목이면 기록을 더 만들지 않고 처음 결과를 준다.
- 만든 뒤에 삭제한 집안일도 체크할 수 있다. 이때 `nextAppearOn`은 `null`이다 (제안).

| 코드 | 언제 |
| --- | --- |
| 404 | 이 대청소의 체크리스트에 없는 집안일 |
| 409 | 진행 중이 아님 |

## DELETE /deep-cleanings/{id}/checks/{choreId}

체크를 취소하고 그 기록을 지운다. [되돌리기](records.md)와 똑같이 재운 큰 몬스터와 트로피도 취소될 수 있다. 화면 D-2b. 체크하지 않은 항목이면 아무것도 바꾸지 않고 200이다.

응답 200

```json
{ "checkedCount": 0, "totalCount": 3 }
```

| 코드 | 언제 |
| --- | --- |
| 404 | 이 대청소의 체크리스트에 없는 집안일 |
| 409 | 진행 중이 아님, 체크한 뒤에 그 집안일을 따로 또 기록함(최신 기록부터 되돌려야 한다) |

## POST /deep-cleanings/{id}/finish

한 것만 기록하고 끝낸다. 화면 D-2c, D-7b.

요청 본문 없음. 새로 만드는 것이 없으므로 200이다.

```json
{
  "id": 8,
  "finishedAt": "2026-12-26T02:00:00.000Z",
  "checkedCount": 2,
  "totalCount": 3,
  "boss": { "reducedCells": 2, "remainingCells": 2, "totalCells": 10, "status": "active" },
  "trophy": {
    "result": "earned",
    "reward": { "code": "deep_cleaning_trophy", "name": "대청소 트로피" }
  }
}
```

| trophy.result | 뜻 | reward |
| --- | --- | --- |
| `earned` | 이번에 받음 | 값 있음 |
| `already_earned` | 이번 달에 이미 받음 | 값 있음 |
| `not_enough` | 절반을 못 채움 | `null` |

`boss.reducedCells`는 이 대청소가 줄인 칸이다. 하루 4칸 상한 때문에 체크한 수보다 작을 수 있다.

| 코드 | 언제 |
| --- | --- |
| 409 | 체크가 하나도 없음, 진행 중이 아님 |

## DELETE /deep-cleanings/{id}

하나도 안 하고 그만두거나 예약을 취소한다. 행을 지우지 않고 `cancelled`로 바꾼다. 화면 D-2d.

응답 200, `data`는 `null`

| 코드 | 언제 |
| --- | --- |
| 409 | 체크가 하나라도 있음, 이미 끝났거나 취소함 |
