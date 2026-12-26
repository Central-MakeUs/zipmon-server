# rewards: 기념품

테이블: `reward_items`, `user_rewards`

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| GET | `/reward-items` | 없음 | `GetRewardItemsResponseDto` |
| GET | `/rewards` | 없음 | `GetRewardsResponseDto` |

기념품을 받는 API는 없다. 작은 트로피는 [records](records.md)에서 큰 몬스터를 재울 때, 대청소 트로피는 [deep-cleanings](deep-cleanings.md)에서 대청소를 끝낼 때 받는다.

## GET /reward-items

기념품 종류를 준다. 앱을 켤 때 부른다. 인증: 없음. `ETag`와 304를 쓴다.

응답 200

```json
{
  "rewardItems": [
    { "code": "small_trophy", "kind": "weekly_trophy", "name": "작은 트로피" },
    { "code": "deep_cleaning_trophy", "kind": "deep_cleaning_trophy", "name": "대청소 트로피" }
  ]
}
```

| kind | 받는 때 |
| --- | --- |
| `weekly_trophy` | 이번 주 큰 몬스터를 재움. 한 주에 한 번 |
| `deep_cleaning_trophy` | 대청소에서 절반 이상 함. 한 달에 한 번 |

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
- `lastEarnedAt`은 가장 최근에 받은 시각이다. 선반에서 누르면 보여 준다.
- 받은 적 없는 종류는 넣지 않는다. 하나도 없으면 빈 배열이다.
