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
      "sort": 3,
      "monsterType": { "code": "bubble", "name": "거품 몬스터" },
      "zones": [
        {
          "code": "bath_toilet",
          "name": "변기",
          "monsterColor": "aqua",
          "sort": 1,
          "furniture": [
            { "code": "toilet", "name": "변기", "standOrder": 1 }
          ]
        }
      ]
    }
  ]
}
```

- 섹션과 구역은 `sort` 순서로 준다.
- `standOrder`가 `null`이면 몬스터가 그 가구 앞에 서지 않는다.
- `ETag`를 준다. 앱이 `If-None-Match`로 같은 값을 보내면 본문 없이 304다.
