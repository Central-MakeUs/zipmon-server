# Railway 배포

저장소의 `Dockerfile`로 배포한다. Railway는 `Dockerfile`이 있으면 자동으로 쓴다. `railway.json`은 2027-01-01에 지원이 끝나므로 만들지 않고, 아래 값은 대시보드에서 넣는다.

## 1. PostgreSQL

1. 프로젝트에 PostgreSQL을 추가한다. 개발 환경과 같은 **16**인지 확인한다(이미지 태그 `ghcr.io/railwayapp-templates/postgres-ssl:16`).
2. 리전은 한국에서 가장 가까운 **싱가포르**로 한다. API 서버도 같은 리전에 둔다.
3. Backups 탭에서 자동 백업이 켜져 있는지 확인한다. Pro 미만 요금제는 꺼진 채로 시작한다.

## 2. API 서버

| 설정 | 값 |
| --- | --- |
| Pre-deploy Command | `sh -c "node dist/database/run-migrations.js && node dist/database/run-seed.js"` |
| Healthcheck Path | `/health` |
| Serverless | 끔. 서버가 잠들면 알림 크론이 돌지 않는다 |

Pre-deploy Command가 실패하면 배포가 멈추고 이전 버전이 계속 돈다. 시드는 여러 번 돌려도 된다.

## 3. 환경변수

| 키 | 값 |
| --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}`. `Postgres`는 DB 서비스 이름이다. 외부용 `DATABASE_PUBLIC_URL`은 쓰지 않는다 |
| `JWT_ACCESS_SECRET` | 로컬과 다른 값을 새로 만든다. 바꾸면 쓰던 액세스 토큰이 모두 무효가 된다 |
| `CORS_ORIGINS` | 웹이 뜨는 주소. 콤마로 구분한다. 예: `https://app.example.com` |
| `GOOGLE_CLIENT_IDS`, `APPLE_*`, `FCM_*` | `README.md`의 표와 같다 |

- `PORT`는 Railway가 넣어 준다. `NODE_ENV`는 이미지에 `production`으로 들어 있고, 이때 Swagger는 뜨지 않는다.
- `DB_SYNCHRONIZE`는 넣지 않는다.

## 4. 배포한 뒤 확인할 것

- `GET /health`가 200이고 `database`가 `up`이다.
- `GET /api/v1/sections`에 섹션 3개가 나온다. 비어 있으면 시드가 안 돈 것이고, 로그인도 실패한다.
- 클라이언트가 `X-Real-IP`를 지어내 보내도 Railway가 실제 IP로 덮어쓰는지 확인한다. Railway 문서에 적혀 있지 않다. 덮어쓰지 않으면 로그인 횟수 제한을 피할 수 있다.
