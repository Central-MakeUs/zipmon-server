# sections: 섹션·구역·가구

테이블: `sections`, `monster_types`, `zones`, `furniture`, `user_sections`

| 메서드 | 경로 | 요청 DTO | 응답 DTO |
| --- | --- | --- | --- |
| GET | `/sections` | 없음 | `GetSectionsResponseDto` |

사용자가 가진 섹션은 [chores](chores.md)의 `GET /users/me/room`이 준다.

## GET /sections

섹션 → 구역 → 가구를 한 트리로 준다. 앱을 켤 때 부른다. 인증: 없음.

응답 200

```json
{
  "sections": [
    {
      "code": "bath",
      "name": "화장실",
      "monsterType": { "code": "bubble", "name": "화장실 몬스터" },
      "zones": [
        {
          "code": "bath_toilet",
          "name": "변기",
          "monsterDesign": "a",
          "monsterColor": "aqua",
          "furniture": [
            { "code": "toilet", "name": "변기", "standOrder": 1 }
          ]
        }
      ]
    }
  ]
}
```

- 섹션과 구역은 보여 줄 순서대로 준다. 앱은 받은 순서대로 그린다.
- `monsterDesign`은 구역 몬스터의 디자인이다. 섹션마다 `a`와 `b` 2종이고 기타 구역은 `etc`다. 같은 디자인은 `monsterColor`로 구분한다. 대표 몬스터는 섹션마다 하나라 섹션 `code`로 고른다.
- 섹션마다 마지막 구역은 기타(`living_etc`·`kitchen_etc`·`bath_etc`)다. 직접 추가한 집안일이 다른 구역에 안 맞을 때 쓰며, 기본 집안일과 가구가 없다.
- `standOrder`가 `null`이면 몬스터가 그 가구 앞에 서지 않는다.
- `ETag`를 준다. 앱이 `If-None-Match`로 같은 값을 보내면 본문 없이 304다.
