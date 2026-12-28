---
name: commit-conventions
description: 이 프로젝트에서 사용하는 Git 커밋 메시지 형식과 규칙. 커밋을 남길 때 항상 이 형식을 따릅니다.
---

# 커밋 규칙

> **초안** · 개발자끼리 확인하고 확정해요. 세 레포에 똑같이 적용해요.

널리 쓰는 [Conventional Commits](https://www.conventionalcommits.org/ko/v1.0.0/) 방식이에요.
형식은 `종류: 무엇을 했는지`예요. 한국어로, 50자 안쪽으로, 마침표 없이 써요.

| 종류 | 언제 | 예 |
|---|---|---|
| `feat` | 사용자가 쓰는 기능이나 화면을 추가·변경 | `feat: 몬스터를 누르면 줌인되도록 추가` |
| `fix` | 버그 수정 | `fix: 타이머가 0초에서 멈추지 않는 문제 수정` |
| `docs` | 문서만 변경 | `docs: 첫 출시 범위 정리` |
| `style` | 띄어쓰기, 줄바꿈 등 코드 모양만 변경 | `style: 들여쓰기 정리` |
| `refactor` | 동작은 그대로, 코드 구조만 변경 | `refactor: 몬스터 목록 컴포넌트 분리` |
| `test` | 테스트 추가·수정 | `test: 청소 주기 계산 테스트 추가` |
| `chore` | 설정, 패키지 등 나머지 | `chore: ESLint 설정 추가` |

버튼 색이나 간격처럼 화면이 달라지는 변경은 `style`이 아니라 `feat`나 `fix`예요.

- 한 커밋에는 한 가지 일만 담아요. 제목에 "그리고"가 들어가면 나눌 수 있는지 봐요.
- 이유가 바로 보이지 않으면 한 줄 띄우고 본문에 적어요.
- 커밋과 PR에 `Co-Authored-By: Claude`나 "Generated with Claude Code" 같은 AI 표시를 넣지 않아요.
