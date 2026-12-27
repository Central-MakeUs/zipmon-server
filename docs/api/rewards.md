# rewards: 기념품

테이블: `reward_items`, `user_rewards`, `chore_records`(꽃)

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| GET | `/reward-items` | 없음 | `GetRewardItemsResponseDto` |
| GET | `/rewards` | 없음 | `GetRewardsResponseDto` |

기념품을 받는 API는 없다. 작은 트로피는 [records](records.md)에서 큰 몬스터를 재울 때, 대청소 트로피는 [deep-cleanings](deep-cleanings.md)에서 대청소를 끝낼 때 받는다. 꽃은 방의 화분에서 핀 뒤 4일째에 선반으로 온다. 저장하지 않고 처치 기록에서 계산한다.

## GET /reward-items

기념품 종류를 준다. 앱을 켤 때 부른다. 인증: 없음. `ETag`와 304를 쓴다.

응답 200

```json
{
  "rewardItems": [
    { "code": "small_trophy", "kind": "weekly_trophy", "name": "작은 트로피" },
    { "code": "deep_cleaning_trophy", "kind": "deep_cleaning_trophy", "name": "대청소 트로피" },
    { "code": "tulip", "kind": "flower", "name": "튤립 화분" },
    { "code": "sunflower", "kind": "flower", "name": "해바라기 화분" },
    { "code": "daisy", "kind": "flower", "name": "데이지 화분" }
  ]
}
```

| kind | 받는 때 |
| --- | --- |
| `weekly_trophy` | 이번 주 큰 몬스터를 재움. 한 주에 한 번 |
| `deep_cleaning_trophy` | 대청소에서 절반 이상 함. 한 달에 한 번 |
| `flower` | 집안일을 끝낸 날이 9일이 되어 꽃이 피고, 핀 날부터 4일째 |

## GET /rewards

내 선반의 기념품이다. 화면 R-2.

응답 200

```json
{
  "rewards": [
    {
      "code": "small_trophy",
      "kind": "weekly_trophy",
      "name": "작은 트로피",
      "count": 3,
      "lastEarnedAt": "2026-12-20T09:00:00.000Z"
    }
  ]
}
```

- 종류마다 하나로 묶고 받은 횟수를 `count`로 준다("×3").
- `lastEarnedAt`은 가장 최근에 받은 시각이다. 선반에서 누르면 보여 준다. 꽃은 선반으로 간 날의 현지 0시다.
- 받은 적 없는 종류는 넣지 않는다. 하나도 없으면 빈 배열이다.
