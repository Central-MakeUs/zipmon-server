# chores: 집안일

테이블: `chore_templates`, `user_chores`, `chore_records`, `users`(오늘 몫을 고른 날, 온보딩)

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| GET | `/chore-templates` | 없음 | `GetChoreTemplatesResponseDto` |
| GET | `/users/me/room` | 없음 | `GetMyRoomResponseDto` |
| GET | `/chores/today/summary` | 없음 | `GetTodaySummaryResponseDto` |
| GET | `/chores/today` | `GetTodayChoresQueryDto` | `GetTodayChoresResponseDto` |
| PUT | `/chores/selection` | `UpdateChoreSelectionDto` | `UpdateChoreSelectionResponseDto` |
| GET | `/chores` | 없음 | `GetChoresResponseDto` |
| GET | `/chores/{id}` | 없음 | `GetChoreDetailResponseDto` |
| POST | `/chores` | `CreateChoreDto` | `GetChoreDetailResponseDto` |
| PATCH | `/chores/{id}` | `UpdateChoreDto` | `GetChoreDetailResponseDto` |
| DELETE | `/chores/{id}` | 없음 | 없음 |
| PUT | `/chores/{id}/snooze` | `SnoozeChoreDto` | `SnoozeChoreResponseDto` |
| POST | `/chores/{id}/wake` | 없음 | `WakeChoreResponseDto` |

- `{id}`가 있는 API는 없거나, 삭제했거나, 다른 사용자의 집안일이면 404다.
- `/chores/today`, `/chores/today/summary`, `/chores/selection`은 `/chores/{id}`보다 먼저 등록한다.
- 처치 기록은 [records](records.md)에 있다.

## GET /chore-templates

기본 집안일 42개를 준다. 앱 실행, O-4, M-5. 인증: 없음.

응답 200

```json
{
  "choreTemplates": [
    {
      "id": 31,
      "name": "변기 청소",
      "zoneCode": "bath_toilet",
      "furnitureCode": "toilet",
      "cycleDays": 7,
      "followsTemplateId": null,
      "baseMinutes": 10,
      "steps": ["변기에 세제 뿌리기", "변기 안쪽 솔로 문지르기", "변좌와 겉면 닦고 물 내리기"]
    }
  ]
}
```

`GET /sections`처럼 `ETag`와 304를 쓴다. `steps`는 모두 3개다. 섹션 → 구역 → 구역 안의 순서로 준다.

`followsTemplateId`는 먼저 끝내야 하는 집안일이다. 지금은 빨래 개기(43) → 빨래 널기(4) 하나뿐이다. 빨래 개기는 주기가 없어서 `cycleDays`가 `null`이고, 널기를 끝낸 다음 날 나타난다.

빨래 돌리기(44), 널기(4), 개기(43)는 한 묶음이다. 앱은 하나를 고르면 셋을 선택하고, 하나를 해제하면 셋을 해제한다.

## GET /users/me/room

내 방의 모습이다. 화면 H-1, R-1. 경로만 유저 아래이고 코드는 `chores`에 둔다.

응답 200

```json
{
  "sectionCodes": ["living", "kitchen", "bath"],
  "plant": { "stage": "bud", "flowerCode": "tulip", "isWithered": false }
}
```

| 필드 | 설명 |
| --- | --- |
| plant.stage | `seed` / `sprout`(3일) / `bud`(6일) / `flower`(9일). 집안일을 하나라도 끝낸 날 수로 센다 |
| plant.flowerCode | `tulip` / `sunflower` / `daisy`. `bud`와 `flower`일 때만 값이 있고 나머지는 `null` |
| plant.isWithered | 마지막 처치에서 7일이 지났는지. `seed`면 마른 흙, `sprout`과 `bud`면 고개 숙인 모습을 그린다. `flower`이거나 기록이 하나도 없으면 `false` |

꽃은 핀 날부터 3일 동안 방에 있고, 4일째에 선반(`GET /rewards`)으로 간다. 그때 방의 화분은 `seed`가 된다.

## GET /chores/today/summary

전체 화면에 보이는 오늘의 요약이다. 화면 H-1, H-1c. `Cache-Control: no-store`.

응답 200

```json
{
  "todoCount": 1,
  "sections": [
    { "sectionCode": "bath", "todoCount": 1, "estimatedMinutes": 9 }
  ],
  "nextWake": null
}
```

| 필드 | 설명 |
| --- | --- |
| todoCount | 모든 섹션의 오늘 할 일 수. 섹션 화면의 가운데 버튼에도 이 값을 쓴다 |
| sections | 내 집안일이 있는 섹션만 준다. 없는 섹션에는 대표 몬스터를 그리지 않는다 |
| sections.todoCount | 0이면 대표 몬스터가 잔다 |
| nextWake | 깨어 있는 집안일이 없을 때만 값이 있다 |

깨어 있는 집안일이 없을 때의 `nextWake`:

```json
{ "id": 45, "name": "책상 닦기", "zoneCode": "living_desk", "wakeOn": "2026-12-24", "estimatedMinutes": 5 }
```

`wakeOn`은 다음 등장일과 미룬 날짜 중 늦은 날이다. 하루 5구역에 못 들어 밀린 집안일은 내일로 준다 (제안).

집안일을 하나도 안 골랐으면 `sections`는 빈 배열이고 `nextWake`는 `null`이다.

## GET /chores/today

깨어 있는 집안일과 구역 몬스터다. 섹션 화면(H-1b, H-1d ~ H-1h, H-2c ~ H-2f, H-4)은 `sectionCode`를 보내고, 오늘 할 일 목록(H-3)은 빼고 부른다. `Cache-Control: no-store`.

| 쿼리 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| sectionCode | string | - | `living` / `kitchen` / `bath`. 빼면 모든 섹션. 없는 섹션이면 빈 배열을 준다 |

응답 200

```json
{
  "zones": [
    {
      "zoneCode": "bath_toilet",
      "awakeCount": 1,
      "isGrown": false,
      "isNew": false,
      "standFurnitureCode": "toilet"
    }
  ],
  "chores": [
    {
      "id": 31,
      "name": "변기 청소",
      "zoneCode": "bath_toilet",
      "status": "overdue",
      "overdueDays": 2,
      "estimatedMinutes": 9,
      "estimateBasis": "average",
      "lastDurationSec": 540,
      "steps": ["변기에 세제 뿌리기", "변기 안쪽 솔로 문지르기", "변좌와 겉면 닦고 물 내리기"]
    }
  ]
}
```

| 필드 | 설명 |
| --- | --- |
| zones | 내 집안일이 있는 구역만 준다. 없는 구역에는 몬스터를 그리지 않는다 |
| zones.awakeCount | 몬스터 머리 위 숫자. 0이면 자는 몬스터다 |
| zones.isGrown | 커진 모습. 3일 이상 밀린 집안일이 있음 |
| zones.isNew | 처음 모습. `isGrown`이 `true`면 `false` |
| zones.standFurnitureCode | 앞에 설 가구. `null`이면 구역 기본 자리 |
| chores | 깨어 있는 집안일만. 예정일이 오래 지난 순이고, 같으면 섹션 → 구역 순 |
| chores.lastDurationSec | 직전에 걸린 시간. 앱이 3배를 넘었는지 볼 때 쓴다. 없으면 `null` |

두 API 모두 그날 처음 부르면 오늘 깨어날 집안일을 고른다. 동시에 불러도 한 번만 고른다. 온보딩을 끝내기 전에는 고르지 않는다. 먼저 불러도 첫날 몬스터가 깨어나게 하기 위해서다 (제안).

집안일을 끝내거나 깨우거나 미룬 뒤에는 앱이 요약과 보고 있는 섹션을 다시 부른다.

## PUT /chores/selection

고른 기본 집안일 전체를 보낸다. 화면 O-4, C-1 "방 다시 꾸미기".

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| templateIds | number[] | O | 고른 기본 집안일의 id. 겹치면 400. 빈 배열도 된다 |

```json
{ "templateIds": [3, 12, 31] }
```

응답 200

```json
{ "choreCount": 4, "isOnboarded": true }
```

- `choreCount`는 직접 추가한 것까지 합친 내 집안일 수다.
- 목록에 새로 들어온 것은 만든다. 다음 등장일은 온보딩에서 고르면 오늘, 그 뒤에 "방 다시 꾸미기"로 넣으면 오늘 + 주기다. 전에 뺀 것이면 그 행을 되살려 템플릿 값으로 되돌린다.
- 빨래 셋(44·4·43) 중 하나라도 목록에 있으면 셋을 모두 넣는다. 빼려면 셋을 모두 빼고 보낸다. 새로 넣은 개기는 온보딩이어도 다음 등장일이 없다.
- 목록에 없는 것은 삭제 처리한다. 추천에서 추가한 집안일(`templateId`가 있는 것)도 해당하므로, 앱은 `GET /chores`로 지금 고른 것을 먼저 표시한다.
- 직접 추가한 집안일은 건드리지 않는다.
- 되살린 집안일은 지난 기록과 마지막으로 한 날을 그대로 가진다 (제안).
- 처음 부르면 온보딩을 끝낸 것으로 기록한다. 거실·부엌·화장실 화면에서 고른 것을 모아 마지막에 한 번만 부른다.

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 404 | `CHORE_TEMPLATE_NOT_FOUND` | 없는 `templateId`가 있음 |

## GET /chores

내 집안일 전체를 준다. 깨어 있는 것이 먼저(오래 지난 순)고, 그다음 자는 것이 깨어날 날 순이다. 화면 M-1, S-8, H-4b, D-1, D-2.

응답 200

```json
{
  "chores": [
    {
      "id": 31,
      "templateId": 31,
      "name": "변기 청소",
      "zoneCode": "bath_toilet",
      "status": "asleep",
      "overdueDays": 0,
      "cycleDays": 7,
      "lastDoneAt": "2026-12-23T11:20:00.000Z",
      "wakeOn": "2026-12-30",
      "baseMinutes": 10,
      "estimatedMinutes": 9,
      "estimateBasis": "average",
      "isDoneToday": true
    }
  ]
}
```

| 필드 | 설명 |
| --- | --- |
| templateId | 직접 추가한 집안일은 `null` |
| cycleDays | 빨래 개기는 주기가 없어서 `null` |
| lastDoneAt | 한 번도 안 했으면 `null` |
| wakeOn | 자는 집안일이 깨어날 날. 다음 등장일과 미룬 날짜 중 늦은 날이고, 하루 5구역에 못 들어 밀린 것은 내일이다. 깨어 있으면 `null`. 빨래 개기가 널기를 기다리는 동안도 `null`이고 목록 맨 뒤에 온다 |
| baseMinutes | 처음 정한 시간. 화면의 "보통 걸린 시간"은 `estimatedMinutes`다 |
| isDoneToday | 오늘 이미 했는지. 깨우기 목록(S-8)에서 빼는 데 쓴다 (제안) |

## GET /chores/{id}

집안일 하나의 상세와 최근 기록 3건이다. 화면 M-3.

응답 200

```json
{
  "id": 31,
  "templateId": 31,
  "name": "변기 청소",
  "zoneCode": "bath_toilet",
  "status": "asleep",
  "overdueDays": 0,
  "cycleDays": 7,
  "lastDoneAt": "2026-12-23T11:20:00.000Z",
  "wakeOn": "2026-12-30",
  "baseMinutes": 10,
  "estimatedMinutes": 9,
  "estimateBasis": "average",
  "isDoneToday": true,
  "lastDurationSec": 540,
  "steps": ["변기에 세제 뿌리기", "변기 안쪽 솔로 문지르기", "변좌와 겉면 닦고 물 내리기"],
  "recentRecords": [
    {
      "id": 120,
      "doneAt": "2026-12-23T11:20:00.000Z",
      "source": "timer",
      "durationSec": 540,
      "daysSincePrevious": 7
    }
  ]
}
```

`daysSincePrevious`는 바로 앞 기록에서 며칠 만인지다. 첫 기록이면 `null`이다. `steps`는 기본 집안일이면 템플릿의 것, 직접 추가한 집안일이면 사용자가 적은 것이다.

## POST /chores

집안일을 추가한다. 화면 M-5.

| 필드 | 타입 | 직접 추가 | 추천에서 추가 | 설명 |
| --- | --- | --- | --- | --- |
| templateId | number | 보내지 않음 | 필수 | 고른 기본 집안일 |
| name | string | 필수 | 선택 | 1~30자 |
| zoneCode | string | 필수 | 선택 | 구역 코드 |
| cycleDays | number | 필수 | 선택 | 1~90 |
| baseMinutes | number | 선택 | 선택 | 1~180. 직접 추가할 때 빼면 10 |
| steps | string[] | 선택 | 보내면 400 | 0~5개, 한 줄 50자까지 |

추천에서 추가할 때 뺀 값은 템플릿 값을 쓴다.

직접 추가:

```json
{
  "name": "어항 물 갈기",
  "zoneCode": "living_window",
  "cycleDays": 14,
  "baseMinutes": 20,
  "steps": ["물 절반 빼기", "새 물 채우기"]
}
```

추천에서 추가:

```json
{ "templateId": 31, "cycleDays": 10 }
```

응답 201: `GET /chores/{id}`와 같다. 다음 등장일은 추가한 날 + 주기다.

전에 뺀 기본 집안일이면 그 행을 되살리고, 보낸 값을 덮어쓴다.

빨래 셋 중 하나를 추가하면 나머지 둘도 함께 추가한다. 돌리기나 널기에 `cycleDays`를 보내면 둘이 같은 주기를 쓴다.

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 400 | `CHORE_STEPS_NOT_EDITABLE` | 기본 집안일인데 `steps`를 보냄 |
| 400 | `CHORE_CYCLE_NOT_EDITABLE` | 빨래 개기인데 `cycleDays`를 보냄 |
| 404 | `CHORE_TEMPLATE_NOT_FOUND` | 없는 `templateId` |
| 404 | `ZONE_NOT_FOUND` | 없는 `zoneCode` |
| 409 | `CHORE_ALREADY_ADDED` | 이미 내 집안일에 있는 `templateId` |

## PATCH /chores/{id}

보낸 필드만 고친다. 보통 걸린 시간은 기록으로 계산하므로 고칠 수 없다. 화면 M-4, M-4b.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| name | string | - | 1~30자 |
| zoneCode | string | - | 구역 코드 |
| cycleDays | number | - | 1~90 |
| steps | string[] | - | 직접 추가한 집안일만. 전체를 바꾼다 |

응답 200: `GET /chores/{id}`와 같다.

주기를 바꾸면 다음 등장일은 마지막으로 한 날 + 새 주기다. 한 번도 안 한 집안일이면 그대로 둔다.

빨래 돌리기나 널기의 주기를 바꾸면 다른 쪽도 함께 바뀐다. 이름과 구역은 따로 바뀐다.

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 400 | `CHORE_STEPS_NOT_EDITABLE` | 기본 집안일인데 `steps`를 보냄 |
| 400 | `CHORE_CYCLE_NOT_EDITABLE` | 빨래 개기인데 `cycleDays`를 보냄 |
| 404 | `ZONE_NOT_FOUND` | 없는 `zoneCode` |

## DELETE /chores/{id}

삭제 처리한다. 지난 기록은 남는다. 빨래 셋 중 하나를 삭제하면 셋을 함께 삭제한다. 화면 M-4.

응답 204, 본문 없음

## PUT /chores/{id}/snooze

오늘부터 며칠 미룬다. 화면 S-7.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| days | number | O | `1` / `3` / `7` |

응답 200

```json
{ "id": 31, "snoozedUntil": "2026-12-26" }
```

같은 날 여러 번 보내도 결과가 같다. 다음 등장일은 바꾸지 않으므로, 다시 깨어나면 원래 등장일부터 밀린 날을 센다. 미루기를 풀 때는 `POST /chores/{id}/wake`를 부른다.

빨래 돌리기나 널기를 미루면 다른 쪽도 같은 날로 미룬다(시트의 제안).

## POST /chores/{id}/wake

잠든 집안일을 지금 깨운다. 미뤄 둔 것도 풀린다. 하루 5구역에 세지 않는다. 화면 S-8, H-4b, M-3.

요청 본문 없음. 새로 만드는 것이 없으므로 200이다. 응답은 `GET /chores/today`의 `chores` 한 개와 같다.

```json
{
  "id": 45,
  "name": "책상 닦기",
  "zoneCode": "living_desk",
  "status": "today",
  "overdueDays": 0,
  "estimatedMinutes": 5,
  "estimateBasis": "base",
  "lastDurationSec": null,
  "steps": []
}
```

- 이미 깨어 있으면 그대로 200이다.
- 빨래 돌리기나 널기를 깨우면 다른 쪽도 함께 깨운다. 다른 쪽을 오늘 이미 했으면 그대로 둔다.
- 할 때가 안 된 집안일을 미리 깨우면 `status`는 `today`다. 한 번도 안 한 집안일이면 `new`가 먼저다 (제안).

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 409 | `CHORE_ALREADY_DONE_TODAY` | 오늘 이미 한 집안일 |
