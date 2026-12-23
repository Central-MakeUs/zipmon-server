# zip-mon-server

집안일 몬스터 API 서버. NestJS 11 + TypeORM + PostgreSQL 16.

## 처음 실행

```bash
nvm use                       # Node 22
npm install
cp .env.example .env.local    # 값 채우기
docker compose up -d          # 로컬 PostgreSQL
npm run migration:run         # 테이블 16개 생성
npm run seed:run              # 섹션·기본 집안일·기념품 넣기
npm run start:local           # http://localhost:3000/health , /api (Swagger)
```

## 명령어

| 명령 | 하는 일 |
| --- | --- |
| `npm run start:local` | 로컬 실행(watch) |
| `npm test` · `npm run lint` · `npm run build` | 검증 |
| `npm run migration:generate -- src/database/migrations/<이름>` | 엔티티와 DB 의 차이로 마이그레이션 생성 |
| `npm run migration:run` | 빌드 후 마이그레이션 적용 |
| `npm run migration:show` | 적용 여부 확인 |
| `npm run seed:run` | 빌드 후 마스터 데이터(`src/database/const/`)를 DB 에 맞춘다. 여러 번 돌려도 된다 |

## 문서

- `docs/db-spec.md` — DB 명세
- `docs/api-list.md` — API 목록
- `docs/references.md` — 기획 원본(Figma 화면설계서, 구글 시트) 링크
- `CLAUDE.md`, `.claude/rules/` — 구조와 코드 규칙
