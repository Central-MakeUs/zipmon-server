# bosses: 큰 몬스터와 한 주 요약

테이블: `weekly_bosses`, `chore_records`, `user_rewards`

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| GET | `/bosses/current` | 없음 | `GetCurrentBossResponseDto` |
| GET | `/bosses/current/cells` | 없음 | `GetBossCellsResponseDto` |
| GET | `/weekly-summaries/{weekStart}` | 없음 | `GetWeeklySummaryResponseDto` |

칸을 줄이는 API는 없다. 처치 기록에서 계산한다. 한 주는 사용자의 현지 월요일부터 일요일까지다.

## GET /bosses/current

이번 주 큰 몬스터다. 화면 H-1의 띠, W-1, W-4 다시 보기. 그 주에 처음 부르면 만든다. `Cache-Control: no-store`.

응답 200

```json
{
  "boss": {
    "weekStart": "2026-12-21",
    "weekEnd": "2026-12-27",
    "status": "active",
    "totalCells": 15,
    "remainingCells": 14,
    "todayRemainingCells": 7,
    "defeatedAt": null,
    "reward": null
  }
}
```

| 필드 | 설명 |
| --- | --- |
| boss | 온보딩을 끝낸 주에는 `null`이다. 다음 월요일에 처음 나온다. W-6을 보여 준다 |
| boss.status | `active` / `defeated` |
| boss.remainingCells | 남은 칸. 재웠으면 0 |
| boss.todayRemainingCells | 오늘 더 줄일 수 있는 칸. 하루 8칸과 남은 칸 중 작은 쪽. 재웠으면 0 |
| boss.reward | 재웠을 때 받은 기념품 `{ "code", "name", "earnedAt" }`. 아니면 `null` |

## GET /bosses/current/cells

이번 주에 무엇을 해서 어느 칸을 채웠는지다. 화면 W-2. `Cache-Control: no-store`.

응답 200

```json
{
  "weekStart": "2026-12-21",
  "weekEnd": "2026-12-27",
  "cells": [
    { "cellNo": 1, "choreName": "설거지", "doneOn": "2026-12-21" },
    { "cellNo": 2, "choreName": "빨래 널기", "doneOn": "2026-12-21" }
  ]
}
```

- 채운 칸만 번호순으로 준다. 하루 8칸을 넘겼거나 다 채운 뒤에 한 집안일은 넣지 않는다.
- 기록을 되돌리면 번호를 다시 매긴다.
- 큰 몬스터가 없는 첫 주에는 `cells`가 빈 배열이다.
- 전체 칸 수와 남은 칸은 `GET /bosses/current`가 준다.

## GET /weekly-summaries/{weekStart}

한 주 요약이다. 일요일 카드(R-3)와 월요일 인사(W-5)에 쓴다. 월요일에 앱을 처음 열면 지난주 월요일 날짜로 부른다.

| 경로 | 타입 | 설명 |
| --- | --- | --- |
| weekStart | string | 그 주 월요일. `YYYY-MM-DD`. 월요일이 아니면 400 |

응답 200

```json
{
  "weekStart": "2026-12-21",
  "weekEnd": "2026-12-27",
  "doneCount": 12,
  "activeDates": ["2026-12-21", "2026-12-23", "2026-12-26"],
  "topChores": [
    { "choreId": 40, "name": "설거지", "count": 5 },
    { "choreId": 31, "name": "변기 청소", "count": 2 },
    { "choreId": 45, "name": "책상 닦기", "count": 2 }
  ],
  "otherChoreCount": 2,
  "otherCount": 3,
  "boss": { "totalCells": 15, "filledCells": 12, "defeatedAt": null }
}
```

| 필드 | 설명 |
| --- | --- |
| activeDates | 집안일을 한 날. 앱이 요일 점으로 그린다 |
| topChores | 많이 한 집안일 3개까지 |
| otherChoreCount | 나머지 집안일의 가짓수("그 외 2가지") |
| otherCount | 나머지 집안일을 한 횟수를 합친 것("3회") |
| boss.filledCells | 채운 칸 |
| boss.defeatedAt | 재운 시각. 못 재웠으면 `null`이고, 지난주가 그러면 W-5를 띄운다 |
| boss | 그 주에 큰 몬스터가 없었으면(온보딩을 끝낸 주, 앱을 쓰지 않은 주) `null` |

한 일이 없는 주는 404가 아니라 0과 빈 배열로 준다 (제안).

R-3과 W-5를 이미 보여 줬는지는 앱이 기억한다.
