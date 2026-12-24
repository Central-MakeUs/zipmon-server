# bosses: 큰 몬스터와 한 주 요약

테이블: `weekly_bosses`, `chore_records`, `user_rewards`

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| GET | `/bosses/current` | 없음 | `GetCurrentBossResponseDto` |
| GET | `/weekly-summaries/{weekStart}` | 없음 | `GetWeeklySummaryResponseDto` |

칸을 줄이는 API는 없다. 처치 기록에서 계산한다. 한 주는 사용자의 현지 월요일부터 일요일까지다.

## GET /bosses/current

이번 주 큰 몬스터다. 화면 H-1의 띠, W-1, W-2, W-4 다시 보기, W-5. 그 주에 처음 부르면 만든다. `Cache-Control: no-store`.

응답 200

```json
{
  "boss": {
    "weekStart": "2026-12-21",
    "weekEnd": "2026-12-27",
    "status": "active",
    "totalCells": 10,
    "remainingCells": 9,
    "todayRemainingCells": 3,
    "defeatedAt": null,
    "reward": null
  },
  "records": [
    {
      "id": 120,
      "choreId": 31,
      "choreName": "변기 청소",
      "zoneCode": "bath_toilet",
      "source": "timer",
      "doneAt": "2026-12-23T11:20:00.000Z",
      "doneOn": "2026-12-23",
      "cellNo": 1
    }
  ],
  "lastWeek": {
    "weekStart": "2026-12-14",
    "totalCells": 10,
    "reducedCells": 6,
    "doneCount": 7,
    "activeDates": ["2026-12-14", "2026-12-16", "2026-12-19"]
  }
}
```

| 필드 | 설명 |
| --- | --- |
| boss.status | `active` / `defeated` |
| boss.remainingCells | 남은 칸. 재운 뒤에 기록을 되돌려도 0으로 준다 (제안) |
| boss.todayRemainingCells | 오늘 더 줄일 수 있는 칸. 하루 4칸과 남은 칸 중 작은 쪽. 재웠으면 0 |
| boss.reward | 재웠을 때 받은 기념품 `{ "code", "name", "earnedAt" }`. 아니면 `null` |
| records | 이번 주에 끝낸 집안일 전부. 날짜순 |
| records.cellNo | 이 집안일이 채운 칸의 번호(1~10). 하루 4칸을 넘겼거나 다 채운 뒤에 한 것은 `null`. W-2는 `null`이 아닌 것만 칸에 그린다. 기록을 되돌리면 번호를 다시 매긴다 |
| lastWeek | 지난주에 못 재웠을 때만 값이 있다. 이번 주 내내 같은 값을 준다. 재웠거나 지난주 큰 몬스터가 없으면 `null` |

W-5를 이미 보여 줬는지는 앱이 기억한다.

## GET /weekly-summaries/{weekStart}

한 주 요약(일요일 카드)이다. 화면 R-3.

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
  "otherCount": 3,
  "boss": { "totalCells": 10, "defeatedAt": "2026-12-26T01:10:00.000Z" }
}
```

| 필드 | 설명 |
| --- | --- |
| activeDates | 집안일을 한 날. 앱이 요일 점으로 그린다 |
| topChores | 많이 한 집안일 3개까지 |
| otherCount | 나머지를 합친 횟수("그 외") |
| boss | 그 주에 재웠을 때만 값이 있다. 아니면 `null` |

한 일이 없는 주는 404가 아니라 0과 빈 배열로 준다 (제안).
