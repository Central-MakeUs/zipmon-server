# 집안일 몬스터(zip-mon) 백엔드 — 에이전트 컨텍스트

집안일을 몬스터로 보여 주는 앱(웹을 React Native 웹뷰로 감싼 앱)이 쓰는 **NestJS + PostgreSQL REST API 서버**.

프로젝트 구조·코드 컨벤션·코드 단락 규칙은 아래 세 파일에 있고, 코드를 쓰기 전에 따른다.
spincell-server 에서 가져온 규칙이라 예시의 도메인 이름은 spincell 것이다 — 각 파일 머리의 "zip-mon 에서 다른 점"을 먼저 본다.

@.claude/rules/project-structure.md
@.claude/rules/code-conventions.md
@.claude/rules/code-paragraphs.md

---

## 1. 스택·명령어

| 항목 | 값 |
|---|---|
| 런타임 | Node **22 이상**(`.nvmrc`), npm >= 10 |
| 프레임워크 | NestJS 11, TypeORM 0.3, PostgreSQL 16 |
| 실행 | `docker compose up -d` → `npm run migration:run` → `npm run seed:run` → `npm run start:local` |
| 검증 | `npm test` · `npm run lint` · `npm run build` · `npm run test:e2e`(Docker 필요) |

환경은 `NODE_ENV`(local·development·production)로 `.env.${NODE_ENV}` → `.env` 순으로 읽는다. 키 목록은 `.env.example`.

---

## 2. 도메인 모듈

`src/`의 최상위 폴더 하나가 도메인 하나다. `app.module.ts`가 전부 import 한다.
API 31개와 알림 크론을 모두 만들었다. 요청·응답은 `docs/api/`의 모듈별 명세가 기준이다.

| 모듈 | 하는 일 | 엔티티 (테이블) |
|---|---|---|
| `users` | 계정·닉네임·아바타 | `UserModel`(users) |
| `auth` | 소셜 로그인(OIDC ID 토큰)·토큰 재발급 | `RefreshTokenModel`(refresh_tokens) |
| `notifications` | 푸시 기기·보낸 알림 기록 | `UserDeviceModel`(user_devices), `PushLogModel`(push_logs) |
| `sections` | 섹션·구역·가구 마스터, 사용자가 가진 섹션 | `SectionModel`(sections), `MonsterTypeModel`(monster_types), `ZoneModel`(zones), `FurnitureModel`(furniture), `UserSectionModel`(user_sections) |
| `chores` | 기본 집안일, 내 집안일, 처치 기록 | `ChoreTemplateModel`(chore_templates), `UserChoreModel`(user_chores), `ChoreRecordModel`(chore_records) |
| `deep-cleanings` | 혼자 대청소. 진행 중인 것은 앱이 기기에 두고, 끝낼 때 한 번에 받는다 | `DeepCleaningModel`(deep_cleanings) |
| `bosses` | 이번 주 큰 몬스터 | `WeeklyBossModel`(weekly_bosses) |
| `rewards` | 기념품. 화분에서 핀 꽃은 저장하지 않고 `chores`의 처치 기록에서 계산한다 | `RewardItemModel`(reward_items), `UserRewardModel`(user_rewards) |
| `records` | 처치 기록·되돌리기. 기록, 다음 등장일, 큰 몬스터 칸, 기념품을 한 트랜잭션으로 묶는다. `deep-cleanings`도 이것을 쓴다 (`ChoreRecordModel`은 `chores`에 둔다) | — |
| `reminders` | 저녁·일요일 알림 크론. 대상자와 문구를 정하고 발송은 `notifications`(FCM)에 맡긴다 | — |
| `auth-token` | 액세스 토큰 발급·검증과 `AccessTokenGuard`·`@UserId()`. 다른 도메인 모듈을 import 하지 않는다 | — |
| `common` | 봉투·예외 필터·파이프·설정 | `BaseModel` |
| `database` | 마이그레이션·마스터 시드 실행, 네이밍 전략 | — |

- 엔티티 클래스명은 **단수 + Model**. 테이블 이름은 `@Entity('user_chores')`처럼 DB 명세의 이름을 직접 적는다.
- 모든 엔티티는 `BaseModel` 상속(`id`, `createdAt`, `updatedAt`). 예외는 문자열이 PK 인 마스터 테이블 5개
  (`sections`·`monster_types`·`zones`·`furniture`·`reward_items`).
- 모듈 import 방향(위가 아래를 import 한다. 아래가 위를 import 하면 순환이다):

  ```
  상위   deep-cleanings · reminders
         records
         bosses
         rewards
         chores
         auth
         sections · notifications
  하위   users
  기반   auth-token
  ```

  엔티티 파일끼리의 import(`ChoreRecordModel` → `DeepCleaningModel`)는 모듈 import 가 아니라서 이 방향과 무관하다.
- 한 사용자의 집안일·기록·대청소·큰 몬스터를 바꾸는 트랜잭션은 `UsersService.getUserForUpdate`로 사용자 행을 잠그고 시작한다. 칸 수와 오늘 몫을 여러 행에서 세기 때문이다.
- 빨래 돌리기·널기·개기는 한 묶음이다. 고르기·빼기, 돌리기와 널기의 날짜·주기·미루기를 함께 바꾼다. 번호와 판정은 `chores/const/laundry.const.ts`에 있다.
- 삭제한 집안일의 이름도 기록에 나와야 하므로, `user_chores`를 조인하는 기록 조회는 `withDeleted`를 쓴다.
- 경로와 모듈이 다른 핸들러가 셋 있다. `GET /users/me/room`은 `chores`, `POST /chores/{id}/records`는 `records`, `DELETE /users/me`는 애플 토큰을 폐기해야 해서 `auth`에 둔다.

---

## 3. API 계약

- 설계 기준은 `docs/db-spec.md`와 `docs/api-list.md`다. Figma 화면설계서는 UI 만 참고하고, 그 안의 기획 설명만으로 규칙을 만들지 않는다.
- 인증은 `Authorization: Bearer` 헤더다. 쿠키를 쓰지 않는다.
- 경로 앞에 `/api`나 버전을 붙이지 않는다 — `@Controller('chores')`. 화면이 웹이라 옛 버전 앱을 따로 받칠 일이 없다.
- 성공 응답은 `ResponseInterceptor`가 `{ statusCode, message, data }`로 감싼다. 돌려줄 것이 없는 핸들러(`Promise<void>`)는 `@HttpCode(204)`를 붙이고 본문을 보내지 않는다.
- 실패 응답은 `HttpExceptionFilter`가 봉투 없이 `{ code, message }`로 만든다. 이유별 `code`는 도메인의 `*_MESSAGE`에 문구와 함께 두고(`{ code, message }`, 키와 `code`는 같은 이름) 그대로 던진다. 형식 오류처럼 정한 `code`가 없으면 상태 이름(`BAD_REQUEST`)이 나간다. **`code`는 앱 계약이라 바꾸기 전에 FE에 알린다.**
- **에러 `message`는 언제나 문자열이다.** ValidationPipe 배열 메시지는 `to-message-string.ts`로 합쳐 내보낸다.
- 전역 `ValidationPipe`: `whitelist`, `forbidNonWhitelisted`, `transform`, `enableImplicitConversion: true`.
- Swagger 는 `/api`. 운영(`NODE_ENV=production`)에서도 띄운다.
- CORS 는 일단 모든 출처를 허용한다(`common/config/cors.config.ts`).

---

## 4. DB·엔티티

- PostgreSQL + TypeORM. `DATABASE_URL` 또는 개별 `DB_HOST` 등.
- **`autoLoadEntities`를 쓰지 않는다.** 새 엔티티는 `app.module.ts`의 `APP_ENTITIES` 배열에 **반드시** 추가한다.
  `src/spec/app.module.entities.spec.ts`가 전수 대조한다.
- **구조 변경은 마이그레이션으로만 한다.** `DB_SYNCHRONIZE=false`가 기본이다.
  엔티티 수정 → `npm run migration:generate -- src/database/migrations/<이름>` → SQL 검토 → `npm run migration:run` → 테스트.
  적용된 마이그레이션 파일은 고치지 않는다.
- 마스터 데이터는 `src/database/const/*-seed.const.ts`를 고치고 `npm run seed:run`으로 넣는다. 기본 집안일의 `id`는 `user_chores`가 가리키므로 바꾸거나 다시 쓰지 않는다.
- 엔티티 속성은 camelCase, DB 컬럼은 snake_case 다(`SnakeNamingStrategy`). 앱 연결과 마이그레이션 연결이 둘 다 이 전략을 쓴다.
- 날짜만 있는 컬럼(`date`)은 엔티티에서 `string`(`'2026-12-23'`)이다. 사용자의 현지 날짜이고 `users.timezone`으로 계산한다.
- **PostgreSQL은 FK에 인덱스를 만들지 않는다.** 새 FK로 조회하면 인덱스를 같이 본다.

### 4.1 `docs/db-spec.md`와 코드가 다른 곳

명세는 설계 문서고 코드는 spincell 규칙(`BaseModel`)을 따랐다. 다른 곳은 아래가 전부다.

| 명세 | 코드 | 이유 |
|---|---|---|
| id·FK 가 `BIGINT` | `integer` | `BaseModel`의 `@PrimaryGeneratedColumn()`. bigint 는 TypeORM 이 문자열로 돌려준다. `chore_ids`도 `int[]` |
| `created_at`만 있거나 없는 테이블 | 마스터 5개를 뺀 전부에 `created_at`·`updated_at` | `BaseModel` |
| `TIMESTAMP` | `timestamptz` | 사용자마다 시간대가 다르다 |

---

## 5. 테이블 없이 계산하는 것

몬스터 상태, 하루 5마리, 예상 시간, 큰 몬스터 남은 칸, 화분 단계, 일요일 카드는 저장하지 않고 `user_chores`·`chore_records`에서 계산한다.
규칙과 숫자는 `docs/db-spec.md`에 있고, 숫자는 각 도메인 `const/`에 둔다.

---

## 6. 금지사항

- **시크릿을 코드·문서·커밋에 넣지 않는다.** 환경변수로만.
- **레이어**: Controller → Service → Repository. 비즈니스 로직은 Service, Repository는 순수 데이터 접근.
- **새 `forwardRef()`를 만들지 않는다.**
- **커밋은 확인받고 한다.** 형식은 `.claude/skills/commit-conventions/`.
