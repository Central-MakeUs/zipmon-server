# deep-cleanings: 대청소

테이블: `deep_cleanings`, `chore_records`, `user_rewards`

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| POST | `/deep-cleanings` | `CreateDeepCleaningDto` | `CreateDeepCleaningResponseDto` |

서버는 끝낸 대청소만 안다. 나머지는 앱이 한다.

| 화면 | 앱이 하는 일 |
| --- | --- |
| 공간·체크리스트 고르기 (D-1, D-2) | [chores](chores.md)의 `GET /chores`로 그린다 |
| 시간 정하기 (D-1) | 고른 시각을 기기에 저장하고, 알림도 기기에서 띄운다 |
| 진행 (D-2b) | 체크한 상태를 기기에 저장한다. 앱을 다시 켜면 이것으로 이어서 한다 |
| 하나도 안 하고 그만두기 (D-2d) | 저장한 것을 지운다. 서버를 부르지 않는다 |

## POST /deep-cleanings

대청소를 끝내고, 한 것을 한 번에 기록한다. "완료"나 "한 것만 기록하고 끝내기"를 누를 때 부른다. 화면 D-2b, D-2c, D-7b.

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| requestId | string(UUID) | O | 앱이 대청소마다 새로 만드는 값. 다시 보낼 때는 같은 값을 쓴다 |
| choreIds | number[] | O | **시작할 때** 체크리스트에 있던 내 집안일의 id 전부. 도중에 목록에서 뺀 것도 넣는다. 1개 이상, 겹치면 400 |
| doneChoreIds | number[] | O | 그중 끝낸 것. 1개 이상, 겹치거나 `choreIds`에 없는 것이 있으면 400 |

```json
{
  "requestId": "3f0c8a52-6f1e-4c55-9a53-0d6f0f6f2b11",
  "choreIds": [31, 45, 52],
  "doneChoreIds": [31, 45]
}
```

응답 201

```json
{
  "isFirstKill": false,
  "boss": { "reducedCells": 2, "isDefeatedNow": false, "reward": null },
  "trophy": {
    "result": "earned",
    "reward": { "code": "deep_cleaning_trophy", "name": "대청소 트로피" }
  },
  "plant": { "stage": "sprout", "flowerCode": null, "isStageUp": true }
}
```

| 필드 | 설명 |
| --- | --- |
| isFirstKill | 이 계정의 첫 처치인지. S-6을 띄운다 |
| boss.reducedCells | 이 대청소가 줄인 칸. 큰 몬스터가 없는 첫 주에는 0이다. 하루 8칸 상한 때문에 끝낸 수보다 작을 수 있다 |
| boss.isDefeatedNow | 이 대청소로 큰 몬스터를 재웠는지. "확인" 뒤에 W-4를 띄운다 |
| boss.reward | 재우고 받은 기념품. 없으면 `null` |
| plant.stage, plant.flowerCode | [chores](chores.md)의 `GET /users/me/room`과 같다 |
| plant.isStageUp | 이 대청소로 화분이 자랐는지. R-1 토스트를 띄운다 |

| trophy.result | 뜻 | reward |
| --- | --- | --- |
| `earned` | 이번에 받음 | 값 있음 |
| `already_earned` | 이번 달에 이미 받음 | 값 있음 |
| `not_enough` | 절반을 못 채움 | `null` |

- 트로피의 "절반 이상"은 `choreIds` 전체로 센다. 도중에 뺀 것을 빼고 보내면 절반을 못 채워도 트로피가 나가므로, 앱은 시작할 때의 목록을 기기에 남겨 둔다.
- 처치 시각은 모두 서버가 요청을 받은 시각이다. 자정을 넘겨 끝내면 끝낸 날의 기록이 된다.
- 기록마다 다음 등장일과 큰 몬스터 칸이 바뀌는 것은 [records](records.md)의 처치 기록과 같다. 걸린 시간은 재지 않는다.
- 빨래 널기와 개기를 함께 끝내면 개기는 전에 넌 빨래를 갠 것으로 본다. 지금 넌 빨래의 개기는 다음 날 나타난다 (제안).
- 대청소하는 사이에 삭제한 집안일도 기록한다 (제안).
- 같은 `requestId`가 다시 오면 새로 만들지 않고 처음 결과를 준다. 이때도 201이다.
- 끝낸 대청소는 되돌릴 수 없다.

| 상태 | `code` | 언제 |
| --- | --- | --- |
| 400 | `CHORE_NOT_IN_CHECKLIST` | 끝낸 집안일이 체크리스트에 없음 |
| 404 | `CHORE_NOT_FOUND` | 내 집안일이 아닌 id가 있음 |
