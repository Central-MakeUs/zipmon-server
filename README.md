# 🚧 이 프로젝트는 Spring으로 변환 예정입니다

# zip-mon-server

집안일 몬스터 API 서버. NestJS 11 + TypeORM + PostgreSQL 16.

## 처음 실행

```bash
nvm use                       # Node 22
npm install
cp .env.example .env.local    # 값 채우기
docker compose up -d          # 로컬 PostgreSQL. 5432 가 이미 쓰이면 아래 "포트가 겹칠 때"
npm run migration:run         # 테이블 16개 생성
npm run seed:run              # 섹션·기본 집안일·기념품 넣기
npm run start:local           # http://localhost:3000/health , /api (Swagger)
```

### 포트가 겹칠 때

이미 PostgreSQL 이 5432 를 쓰고 있으면 `POSTGRES_PORT=55432 docker compose up -d`로 띄우고, `.env.local`의 `DB_PORT`도 `55432`로 맞춘다.

## 명령어

| 명령 | 하는 일 |
| --- | --- |
| `npm run start:local` | 로컬 실행(watch) |
| `npm test` · `npm run lint` · `npm run build` | 검증 |
| `npm run test:e2e` | 전용 Docker DB(포트 55433)를 띄우고 HTTP 로 검증. 개발 DB 는 건드리지 않는다 |
| `npm run migration:generate -- src/database/migrations/<이름>` | 엔티티와 DB 의 차이로 마이그레이션 생성 |
| `npm run migration:run` | 빌드 후 마이그레이션 적용 |
| `npm run migration:show` | 적용 여부 확인 |
| `npm run seed:run` | 빌드 후 마스터 데이터(`src/database/const/`)를 DB 에 맞춘다. 여러 번 돌려도 된다 |

## 인증·푸시 환경변수

`.env.local`에 넣는다. 값은 코드·문서·커밋에 적지 않는다.

| 키 | 필요한 때 | 값 |
| --- | --- | --- |
| `JWT_ACCESS_SECRET` | 항상. 없으면 서버가 뜨지 않는다 | 32바이트 이상의 임의 문자열. `openssl rand -hex 32`로 만든다 |
| `GOOGLE_CLIENT_IDS` | 구글 로그인 | iOS·Android·웹 클라이언트 ID를 콤마로 구분 |
| `APPLE_CLIENT_IDS` | 애플 로그인 | 앱 번들 ID, 웹용 Services ID를 콤마로 구분. **앱 번들 ID를 맨 앞에** 둔다(탈퇴할 때 쓴다) |
| `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | 애플 계정 탈퇴 | 애플 개발자 계정의 Sign in with Apple 키. `.p8` 내용의 줄바꿈은 `\n`으로 적는다 |
| `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` | 푸시 알림. 하나라도 없으면 알림을 보내지 않는다 | Firebase 서비스 계정 JSON 의 `project_id`, `client_email`, `private_key` |

로그인하면 `user_sections`를 만들기 때문에 `npm run seed:run`을 먼저 돌려야 한다.

## 문서

- `docs/db-spec.md` — DB 명세
- `docs/api-list.md` — API 목록
- `docs/api/` — 모듈별 요청·응답 명세
- `docs/deploy.md` — Railway 배포
- `docs/references.md` — 기획 원본(Figma 화면설계서, 구글 시트) 링크
- `CLAUDE.md`, `.claude/rules/` — 구조와 코드 규칙
