# 집안일 몬스터 DB 명세 (2026-12-23)

1차 MVP 기준이다. 화면설계서 v3, 구글 시트(집구조-에셋-몬스터), 12/22 개발자 전달문과 12/23 기획 답변까지 반영했다. DB는 PostgreSQL이다.

## 테이블 목록

영역 6개에 테이블 16개다.

| 영역 | 테이블 | 역할 |
| --- | --- | --- |
| A. 계정 | users | 계정, 닉네임, 얼굴 |
| A. 계정 | user_devices | 푸시 토큰, 푸시 on/off |
| A. 계정 | refresh_tokens | 로그인을 유지하는 재발급 토큰 |
| B. 마스터 | sections | 섹션(거실, 부엌, 화장실)과 섹션의 몬스터 종류 |
| B. 마스터 | monster_types | 섹션의 몬스터 종류와 이름 |
| B. 마스터 | zones | 섹션 안의 구역 17개(기타 3개 포함), 구역의 몬스터 디자인과 색 |
| B. 마스터 | furniture | 집안일과 연결된 가구, 몬스터가 설 순서 |
| B. 마스터 | chore_templates | 기본 집안일 40개, 기본 주기, 기본 시간, 단계 |
| C. 내 방과 집안일 | user_sections | 사용자가 가진 섹션 |
| C. 내 방과 집안일 | user_chores | 사용자의 집안일, 주기, 다음 등장일 |
| C. 내 방과 집안일 | chore_records | 처치 기록 |
| D. 혼자 대청소 | deep_cleanings | 대청소 1회와 체크리스트 |
| E. 큰 몬스터와 보상 | weekly_bosses | 이번 주 큰 몬스터 |
| E. 큰 몬스터와 보상 | reward_items | 기념품 종류 |
| E. 큰 몬스터와 보상 | user_rewards | 선반에 놓인 기념품 |
| F. 알림 | push_logs | 보낸 알림 기록 |

테이블 없이 계산하는 것: 몬스터 상태(구역 단위), 하루 5마리, 예상 시간, 대청소에서 한 것과 보상, 큰 몬스터의 남은 칸, 화분 단계와 선반으로 간 꽃, 일요일 카드.

---

## 명세 A. 계정

계정은 3개 테이블이다. 구글·애플 소셜 로그인만 있어서 비밀번호 컬럼이 없고, 설정 테이블도 따로 없다.

### users

계정 한 개가 한 행이다. 행은 로그인(O-2)에서 생기고 닉네임은 그다음(O-3)에 정해지므로 nickname은 NULL을 허용한다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| auth_provider | VARCHAR(10) | NOT NULL | google / apple |
| provider_uid | VARCHAR(255) | NOT NULL, UNIQUE(auth_provider, provider_uid) | 소셜 계정 식별자 |
| nickname | VARCHAR(10) | NULL, UNIQUE | 한글·영문·숫자 2~10자. 온보딩 전에는 NULL |
| avatar_no | SMALLINT | NOT NULL, DEFAULT 1 | 사람 얼굴 아바타 1~16 |
| timezone | VARCHAR(40) | NOT NULL, DEFAULT 'Asia/Seoul' | 등장일과 알림 시각 계산 기준. 앱을 열 때마다 기기 값으로 갱신한다 |
| terms_agreed_at | TIMESTAMP | NULL | 약관에 동의한 시각. 로그인 화면(O-2)의 안내 문구로 동의를 받으므로 계정을 만들 때 적는다. 약관 버전은 저장하지 않는다 |
| onboarded_at | TIMESTAMP | NULL | 온보딩을 끝낸 시각. NULL이면 온보딩 화면으로 보낸다 |
| first_kill_at | TIMESTAMP | NULL | 첫 처치 시각. 기록 응답의 isFirstKill을 계산한다. 앱은 그 값으로 알림 권한 요청(S-6)을 띄운다 |
| last_picked_on | DATE | NULL | 오늘 깨어날 집안일을 마지막으로 고른 날. 사용자의 현지 날짜 |
| created_at | TIMESTAMP | NOT NULL |  |

계정을 삭제하면 행을 바로 지운다. user_id로 users를 가리키는 모든 테이블은 ON DELETE CASCADE로 함께 지워진다.

### user_devices

푸시를 보낼 기기다. FCM으로 보낸다. 알림 설정은 push_on 하나뿐이고 기기 단위로 둔다. 폰(OS)의 알림 허용 여부는 앱이 실행 때 폰에 직접 물어보므로 저장하지 않는다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| user_id | BIGINT | NOT NULL, FK users |  |
| platform | VARCHAR(10) | NOT NULL | ios / android |
| push_token | VARCHAR(255) | NOT NULL, UNIQUE | FCM 토큰. 기기를 이 값으로 구분한다. 다른 계정으로 로그인하면 user_id를 바꾼다 |
| push_on | BOOLEAN | NOT NULL, DEFAULT TRUE | 이 기기로 알림을 보낼지. 설정 화면의 on/off. 같은 토큰을 다시 등록해도 바꾸지 않는다 |
| updated_at | TIMESTAMP | NOT NULL |  |

### refresh_tokens

로그인을 유지하는 재발급 토큰이다. 로그인 한 번이 한 행이라 기기마다 따로 생긴다. 토큰 원문은 저장하지 않고 해시만 둔다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| user_id | BIGINT | NOT NULL, FK users (ON DELETE CASCADE) |  |
| token_hash | CHAR(64) | NOT NULL, UNIQUE | 토큰의 SHA-256 해시 |
| expires_at | TIMESTAMP | NOT NULL | 만료 시각. 지난 행은 주기적으로 지운다 |
| created_at | TIMESTAMP | NOT NULL |  |

인덱스: (user_id).

| 동작 | 처리 |
| --- | --- |
| 로그인 | 행을 하나 만든다 |
| 토큰 재발급 | 쓰던 행을 지우고 새 행을 만든다. 한 번 쓴 토큰은 다시 못 쓴다 |
| 로그아웃 | 그 토큰의 행을 지운다 |
| 모든 기기에서 로그아웃, 계정 삭제 | 그 사용자의 행을 모두 지운다 |

---

## 명세 B. 마스터

앱이 미리 넣어 두는 기준 데이터 5개 테이블이다. 사용자는 읽기만 한다. 시드 스크립트로 넣고 고치며, 관리자 API는 없다. 섹션 → 구역 → 가구·집안일 순으로 속한다. 섹션 대표 몬스터는 섹션이, 구역 몬스터의 디자인과 색은 구역이 정한다.

### sections

섹션의 룩업 테이블이다. 집은 1.5룸 하나이고 그 안을 거실·부엌·화장실 3개 섹션으로 나눈다. 홈의 섹션 탭 하나가 한 행이다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| code | VARCHAR(20) | PK | living / kitchen / bath |
| monster_type_code | VARCHAR(20) | NOT NULL, FK monster_types | 이 섹션에 그리는 몬스터 종류 |
| name | VARCHAR(20) | NOT NULL | 화면에 보이는 이름 (거실, 부엌, 화장실) |
| sort | SMALLINT | NOT NULL | 섹션 탭 순서. 하루 5마리 상한에서 동점일 때도 이 순서를 쓴다 |

### monster_types

섹션 몬스터의 룩업 테이블이다. 디자인은 모두 11개다: 섹션 대표 3, 구역 몬스터 6(섹션마다 a·b), 기타 구역 1(etc), 보스 1. 대표는 섹션마다 하나라 섹션으로 알 수 있고, 구역 몬스터의 a·b·etc는 zones.monster_design에 있다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| code | VARCHAR(20) | PK | cushion / pot / bubble |
| name | VARCHAR(20) | NOT NULL | 거실 몬스터, 부엌 몬스터, 화장실 몬스터. 저녁 알림 문구에도 쓴다 |

### zones

섹션 안의 구역이다. 14개(거실 5, 부엌 5, 화장실 4)와 섹션마다 기타 1개로 총 17개다. 기타는 직접 추가한 집안일이 어느 구역에도 안 맞을 때 쓰고, 기본 집안일과 가구가 없다. 몬스터는 구역마다 한 마리이고, 집안일은 구역 하나에만 속한다. 커스텀 집안일도 섹션을 고른 뒤 구역을 직접 골라 추가한다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| code | VARCHAR(20) | PK | living_desk / kitchen_sink / bath_toilet 등 |
| section_code | VARCHAR(20) | NOT NULL, FK sections | 이 구역이 있는 섹션 |
| name | VARCHAR(20) | NOT NULL | 화면에 보이는 이름. 집안일 추가에서 구역을 고를 때 쓴다 |
| monster_design | VARCHAR(10) | NOT NULL | 이 구역 몬스터의 디자인. a / b / etc |
| monster_color | VARCHAR(20) | NOT NULL | 이 구역 몬스터의 색. 같은 디자인을 색으로 구분한다 |
| sort | SMALLINT | NOT NULL | 섹션 안에서 구역을 보여 주는 순서. 하루 5마리 상한에서 동점일 때도 이 순서를 쓴다 |

들어가는 값은 아래 17행이다. 디자인 배정과 색은 제안 값이다.

| code | section_code | name | monster_design | monster_color | sort |
| --- | --- | --- | --- | --- | --- |
| living_desk | living | 책상·책장 | a | taupe (회갈색) | 1 |
| living_bed | living | 침대 | a | skyblue (하늘색) | 2 |
| living_closet | living | 옷장·거울 | b | taupe (회갈색) | 3 |
| living_trash | living | 쓰레기통 | a | yellow (노랑) | 4 |
| living_floor | living | 바닥·현관 | b | yellow (노랑) | 5 |
| living_etc | living | 기타 | etc | yellow (노랑) | 6 |
| kitchen_sink | kitchen | 싱크대 | a | orange (주황) | 1 |
| kitchen_fridge | kitchen | 냉장고·수납 | b | cream (크림) | 2 |
| kitchen_stove | kitchen | 조리대 | b | orange (주황) | 3 |
| kitchen_table | kitchen | 바닥·식탁 | a | cream (크림) | 4 |
| kitchen_laundry | kitchen | 세탁기 | a | lime (연두) | 5 |
| kitchen_etc | kitchen | 기타 | etc | orange (주황) | 6 |
| bath_toilet | bath | 변기 | a | aqua (하늘 파랑) | 1 |
| bath_basin | bath | 세면대 | b | mint (민트) | 2 |
| bath_shower | bath | 샤워실 | a | purple (보라) | 3 |
| bath_floor | bath | 바닥·매트 | b | aqua (하늘 파랑) | 4 |
| bath_etc | bath | 기타 | etc | aqua (하늘 파랑) | 5 |

### furniture

집안일과 연결된 가구다. 가구는 모든 사용자에게 처음부터 전부 있고 옮길 수 없으므로, 보일지 말지와 위치는 저장하지 않는다(위치는 앱의 방 그림이 가진다). 이 테이블은 집안일이 어느 가구의 일인지, 구역 몬스터가 어느 가구 앞에 설지를 정하는 데 쓴다. 집안일이 없는 장식(TV장, 의자, 수건걸이)은 넣지 않는다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| code | VARCHAR(30) | PK | sink / toilet / bed 등 |
| zone_code | VARCHAR(20) | NOT NULL, FK zones | 이 가구가 놓인 구역 |
| name | VARCHAR(30) | NOT NULL |  |
| stand_order | SMALLINT | NULL | 구역 몬스터가 앞에 설 순서. 1이 가장 먼저다. NULL이면 이 가구 앞에는 서지 않는다 |

가스레인지와 전자레인지는 집안일 하나를 같이 쓰므로 한 행으로 묶는다.

몬스터는 고른 집안일이 걸린 가구 중 stand_order가 가장 작은 가구 앞에 선다. 자기 구역의 가구만 보고, 걸린 가구가 없으면 구역의 기본 바닥 자리에 선다. 순서는 기획의 제안 값이다.

| 구역 | stand_order 순서 | 참고 |
| --- | --- | --- |
| living_desk | 책상 → 책장 → 선반·작은 테이블 | 화분은 NULL. 창문·화분 일만 고르면 기본 자리 |
| living_bed | 침대 |  |
| living_closet | 옷장 → 화장대 → 전신거울 |  |
| living_trash | 일반 쓰레기통 → 분리수거함 |  |
| living_floor | 러그 → 신발장 |  |
| kitchen_sink | 싱크대 → 음식물쓰레기통 |  |
| kitchen_fridge | 냉장고 → 수납장 |  |
| kitchen_stove | 가스레인지·전자레인지 → 레인지 후드 | 에어프라이어 청소만 고르면 기본 자리 |
| kitchen_table | 식탁 | 주방 바닥 청소만 고르면 기본 자리 |
| kitchen_laundry | 세탁기 |  |
| 기타 3곳 | 없음 | 항상 기본 자리 |
| bath_toilet | 변기 | 쓰레기통 비우기만 고르면 기본 자리 |
| bath_basin | 세면대 → 세면대 거울 |  |
| bath_shower | 샤워부스 | 수전 물때만 고르면 기본 자리 |
| bath_floor | 욕실 매트 | 매트 빨래가 없으면 기본 자리 |

### chore_templates

앱이 주는 기본 집안일 40개다(거실 16, 부엌 14, 화장실 10). 집안일마다 기본 주기와 기본 시간을 가진다. 온보딩(O-4)에서는 아무것도 체크돼 있지 않고, 사용자가 고르면 user_chores로 복사된다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| zone_code | VARCHAR(20) | NOT NULL, FK zones | 이 집안일이 속한 구역 |
| furniture_code | VARCHAR(30) | NULL, FK furniture | 관련 가구. 창문·바닥 청소처럼 가구가 없는 집안일은 NULL |
| name | VARCHAR(30) | NOT NULL | 변기 청소 등 |
| cycle_days | SMALLINT | NULL, CHECK 1~90 | 기본 주기(일). 1이면 매일 하는 일이고 하루 상한에 세지 않는다. 빨래 개기는 주기가 없어서 NULL |
| follows_template_id | BIGINT | NULL, FK chore_templates | 먼저 끝내야 하는 집안일. 빨래 개기만 빨래 널기를 가리킨다 |
| base_minutes | SMALLINT | NOT NULL | 기본 시간(분) |
| steps | TEXT[] | NOT NULL | 단계 문구 0~5개의 문자열 배열. 첫 값이 첫 동작 |
| sort | SMALLINT | NOT NULL | 구역 안에서의 순서 |

집안일의 구역은 가구가 아니라 zone_code로 정한다. 샤워부스처럼 가구 하나를 두 구역의 집안일이 같이 쓰는 경우가 있기 때문이다.

steps는 앱이 통째로 읽고, 서버가 안을 들여다보는 조회는 없다. 개수와 글자 수 규칙은 넣을 때 검사한다. 사용자가 고친 동작은 여기가 아니라 user_chores에 저장한다.

```json
["변기에 세제 뿌리기", "변기 안쪽 솔로 문지르기", "변좌와 겉면 닦고 물 내리기"]
```

---

## 명세 C. 내 방과 집안일

앱의 중심이 되는 3개 테이블이다. 저장은 집안일 단위로 하고, 몬스터는 구역에 속한 집안일의 상태를 보여 주는 역할이라 테이블이 없다. 가구는 모든 사용자에게 똑같이 있고 옮길 수 없으므로 사용자별 가구 테이블도 없다.

### user_sections

사용자가 가진 섹션 하나가 한 행이다. 섹션마다 하나씩 가질 수 있다. 1차는 거실·부엌·화장실 3개가 모두에게 고정이라 계정을 만들 때 3행을 함께 넣는다. 나중에 섹션을 고르거나 새 섹션을 더할 수 있게 하려고 둔다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| user_id | BIGINT | NOT NULL, FK users, UNIQUE(user_id, section_code) |  |
| section_code | VARCHAR(20) | NOT NULL, FK sections | living / kitchen / bath |
| created_at | TIMESTAMP | NOT NULL |  |

### user_chores

사용자의 집안일 한 개가 한 행이다. 기본 집안일을 고른 것과 직접 추가한 것이 같은 테이블에 들어간다. 다음 등장일 = 마지막 처치일 + 주기.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| user_id | BIGINT | NOT NULL, FK users |  |
| zone_code | VARCHAR(20) | NOT NULL, FK zones | 이 집안일이 속한 구역. 커스텀 집안일은 사용자가 직접 고른다. |
| template_id | BIGINT | NULL, FK chore_templates | 직접 추가한 집안일은 NULL |
| furniture_code | VARCHAR(30) | NULL, FK furniture | 관련 가구. 가구가 없거나 직접 추가한 집안일은 NULL |
| name | VARCHAR(30) | NOT NULL |  |
| cycle_days | SMALLINT | NULL, CHECK 1~90 | 템플릿에서 복사, 사용자가 수정 가능. 1이면 매일 하는 일. 빨래 개기는 NULL이고 고칠 수 없다 |
| base_minutes | SMALLINT | NOT NULL | 템플릿에서 복사하거나 추가할 때 정한다. 직접 추가하면서 안 적으면 10. 그 뒤에는 고칠 수 없다 |
| custom_steps | TEXT[] | NULL | 직접 추가한 집안일의 동작 0~5개. 첫 값이 첫 동작. 앱이 만든 집안일은 항상 NULL이고 템플릿의 steps를 쓴다 |
| last_done_at | TIMESTAMP | NULL | NULL이면 한 번도 안 한 집안일 |
| next_appear_on | DATE | NULL | 다음 등장일. 빨래 개기가 널기를 기다리는 동안은 NULL. 온보딩에서 고르면 그날, 나중에 추가하거나 "방 다시 꾸미기"로 넣으면 그날 + 주기 |
| woken_on | DATE | NULL | 마지막으로 깨어난 날. 오늘이면 오늘 깨어난 집안일 |
| snoozed_until | DATE | NULL | 미루기. 집안일 하나 단위로 미루고, 이 날짜에 다시 깨어날 수 있다. 그 전에 집안일을 끝내면 비운다 |
| deleted_at | TIMESTAMP | NULL | 삭제 시각. 지난 기록이 남아야 해서 행을 지우지 않는다 |
| created_at | TIMESTAMP | NOT NULL |  |

인덱스: (user_id, next_appear_on), (user_id, zone_code). 부분 유니크: (user_id, template_id) WHERE deleted_at IS NULL. 같은 기본 집안일이 둘 생기지 않게 한다. 뺐던 기본 집안일을 다시 고르면 새로 만들지 않고 지운 행을 되살린다.

custom_steps는 직접 추가한 집안일만 쓴다. 집안일 추가(M-5)와 수정(M-4)에서 단계를 더하고 지운다. 앱이 만든 집안일은 동작을 고칠 수 없고(이름·구역·주기는 고칠 수 있다) 템플릿의 steps를 그대로 보여 준다. 동작을 하나도 안 적으면 NULL로 둔다.

```json
["세제 뿌려 두기", "10분 뒤 닦아 내기", "마른 수건으로 물기 닦기"]
```

### 빨래

빨래는 돌리기(44), 널기(4), 개기(43) 3개이고 따로 기록한다(12/27). 하나를 고르거나 추가하면 셋이 함께 들어가고, 하나를 빼거나 삭제하면 셋이 함께 빠진다.

돌리기와 널기는 같은 날 깨어난다. 둘의 다음 등장일은 널기를 끝낸 날부터 센다.

| 언제 | 돌리기와 널기 |
| --- | --- |
| 돌리기를 끝냄 | 널기는 그대로 남는다. 미뤄 뒀으면 푼다 |
| 널기를 끝냄 | 둘 다 끝낸 날 + 주기. 돌리기를 안 적었어도 같다 |
| 널기를 되돌림 | 널기는 처치 직전 값. 돌리기는 돌리고 아직 안 넌 것이면 돌린 날 + 주기, 아니면 널기와 같은 날 |
| 돌리기를 되돌림 | 처치 직전 값. 그날이나 그 뒤에 널었으면 널기와 같은 날 |
| 한쪽을 미루거나 직접 깨움 | 다른 쪽도 같다 |
| 한쪽의 주기를 바꿈 | 다른 쪽도 같다. 돌리고 아직 안 널었으면 널기의 등장일은 그대로 둔다 |

개기는 주기가 없고 널기를 끝낸 다음 날 나타난다(12/25).

| 언제 | 빨래 개기의 next_appear_on |
| --- | --- |
| 고름, 추가함 | NULL |
| 널기를 끝냄 | NULL이면 다음 날. 이미 날짜가 있으면(아직 안 갬) 그대로 둔다 (제안) |
| 개기를 끝냄 | NULL |
| 널기를 되돌림 | 그 기록이 정한 날짜일 때만 NULL |

### 오늘 깨어날 집안일 고르기

하루에 깨어나는 몬스터는 구역 5마리까지다. 조회할 때마다 계산하면 한 마리를 재울 때마다 여섯 번째가 깨어나므로, 하루에 한 번만 골라 woken_on에 오늘 날짜를 적고, users.last_picked_on에도 오늘을 적는다. 그날 처음 앱을 열 때와 20:00 알림을 보낼 때 중 먼저 오는 쪽에서 고른다. last_picked_on이 오늘이면 다시 고르지 않는다. 두 쪽이 겹칠 수 있으므로 users 행을 잠그고 확인한다. woken_on으로 판단하지 않는 것은 직접 깨우기도 woken_on에 오늘을 적기 때문이다.

"할 때가 된 집안일"은 next_appear_on이 오늘이거나 지났고, snoozed_until이 없거나 오늘이거나 지났고, 삭제되지 않은 user_chores다.

| 순서 | 대상 | 규칙 |
| --- | --- | --- |
| 1 | 매일 하는 일 (cycle_days = 1) | 할 때가 됐으면 모두 깨운다. 5마리에 세지 않는다 |
| 2 | 나머지 집안일 | 구역으로 묶어 5구역까지 고르고, 고른 구역의 할 때가 된 집안일을 모두 깨운다 |
| 3 | 직접 깨우기 (S-8) | 사용자가 고른 집안일의 woken_on에 오늘을 적고 snoozed_until을 비운다. 5마리에 세지 않는다. 오늘 이미 한 집안일은 고를 수 없다 |

구역이 5개를 넘으면 아래 순서로 고른다.

1. 전에 깨어났는데 일이 남은 구역
2. 가장 오래 밀린 집안일의 지난 날 수가 큰 구역
3. 예상 시간이 짧은 구역
4. 섹션 순서 (sections.sort)
5. 구역 순서 (zones.sort)

직접 깨운 집안일을 안 하고 하루가 지나면 다시 잔다. 단, 그날 할 때가 됐으면 위 규칙대로 다시 고른다. 미룬 집안일은 다시 깨어났을 때 원래 등장일(next_appear_on)부터 밀린 날을 센다.

### 몬스터 상태 계산

구역 하나가 몬스터 한 마리다. 디자인은 zones.monster_design, 색은 zones.monster_color가 정한다. 상태는 저장하지 않고 두 단계로 계산한다.

"깨어 있는 집안일"은 woken_on이 오늘이고, 오늘 아직 하지 않았고, 미루지 않았고, 삭제되지 않은 user_chores다.

| 단위 | 보이는 것 | 계산 |
| --- | --- | --- |
| 집안일 | 처음 | 깨어 있고 last_done_at이 NULL |
| 집안일 | 오늘 | 깨어 있고 next_appear_on이 오늘이거나 아직 안 됨(미리 깨운 집안일) |
| 집안일 | N일째 | 깨어 있고 next_appear_on에서 N일 지남 |
| 집안일 | 잠듦 | 깨어 있지 않음 |
| 구역(몬스터) | 깨어 있음 | 구역에 깨어 있는 집안일이 1개 이상 |
| 구역(몬스터) | 머리 위 숫자 | 구역의 깨어 있는 집안일 수 |
| 구역(몬스터) | 커진 모습 | 깨어 있는 집안일 중 next_appear_on에서 3일 이상 지난 것이 있음 |
| 구역(몬스터) | 처음 모습 | 깨어 있는 집안일이 모두 한 번도 안 한 것. 커진 모습이 먼저다 |
| 구역(몬스터) | 잠듦 | 사용자의 집안일은 있는데 깨어 있는 것이 0개 |
| 구역(몬스터) | 방에 없음 | 구역에 사용자의 집안일이 하나도 없음. 가구는 그대로 있다 |
| 구역(몬스터) | 서는 자리 | 사용자의 집안일이 걸린 가구 중 furniture.stand_order가 가장 작은 가구 앞. 없으면 구역 기본 자리 |
| 섹션 | 대표 몬스터 | 섹션에 깨어 있는 집안일이 하나라도 있으면 깨어 있고, 없으면 잠듦. 섹션에 사용자의 집안일이 하나도 없으면 그리지 않음 |
| 전체 | "오늘 할 일" 숫자 | 깨어 있는 집안일 수 |

몬스터를 누르면 그 구역의 깨어 있는 집안일이 목록으로 나오고, 하나를 고르면 그 집안일의 시작 카드로 간다.

### chore_records

처치 한 번이 한 행이다. 날짜별 기록, 집안일 상세, 다음 예상 시간이 모두 여기서 나온다. 처치 전·후 사진은 1차에 없다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| user_id | BIGINT | NOT NULL, FK users | 기간별 조회(날짜별 기록, 이번 주 카드)를 JOIN 없이 하려고 둔다 |
| user_chore_id | BIGINT | NOT NULL, FK user_chores | 처치한 집안일 |
| source | VARCHAR(20) | NOT NULL | timer / already_done / deep_cleaning |
| deep_cleaning_id | BIGINT | NULL, FK deep_cleanings, UNIQUE(deep_cleaning_id, user_chore_id) | source가 deep_cleaning일 때 어느 대청소였는지. 행이 있으면 그 대청소에서 한 것이다 |
| done_at | TIMESTAMP | NOT NULL | 처치 시각. 서버가 요청을 받은 시각이다. 다음 등장일과 기간별 조회의 기준 |
| duration_sec | INT | NULL | 걸린 시간. timer만 값이 있고, S-5에서 고치면 고친 값이 들어간다 |
| prev_next_appear_on | DATE | NULL | 처치 직전의 다음 등장일. 되돌리기와 지난 기록의 다음 등장일(M-2)에 쓴다 |
| request_id | UUID | NULL, UNIQUE(user_id, request_id) | 앱이 요청마다 만든 id. 연속으로 눌러도 한 번만 기록한다. 대청소에서 한 것은 NULL이고 deep_cleanings에 있다 |

인덱스: (user_chore_id, done_at), (user_id, done_at).

예상 시간은 duration_sec이 있는 기록으로만 계산한다. 0건이면 base_minutes, 1건이면 그 값, 2건부터는 최근 기록 평균(최대 3건)이다.

되돌리기는 이 행을 지우고 next_appear_on을 prev_next_appear_on으로, last_done_at을 남은 기록 중 가장 최근 값으로 돌린다. 그 집안일의 가장 최근 기록만 되돌릴 수 있다. 남은 기록이 하나도 없으면 users.first_kill_at도 비운다.

같은 집안일을 하루에 두 번 기록할 수 있다. 잠든 집안일도 기록할 수 있다(대청소).

기록 목록(M-2)에 보이는 다음 등장일은 저장하지 않는다. 가장 최근 기록이면 user_chores.next_appear_on이고, 그보다 예전이면 같은 집안일의 바로 다음 기록에 있는 prev_next_appear_on이다.

### 여러 개 골라 한 번에 시작 (H-1d~H-1l)

한 번에 4개까지 담을 수 있고, 섹션을 섞어도 된다. 타이머는 1개이고 담은 순서대로 하나씩 한다. 하나를 끝내면 앱이 3초를 센 뒤 다음 일을 시작한다(H-1m). 끝낸 집안일마다 따로 기록하므로, 하나만 했을 때와 똑같이 저장하고 함께 시작했다는 값은 두지 않는다. 개수는 앱이 막고 서버는 검사하지 않는다. 3초와 "잠깐 멈춤"으로 멈춘 시간은 앱이 빼고 duration_sec을 보낸다.

| 동작 | 처리 |
| --- | --- |
| 하나를 끝냄 (H-1k) | chore_records에 source = timer로 한 행을 만들고, 그 집안일의 duration_sec과 다음 등장일을 기록한다 |
| 중간에 그만둠 | 이미 끝낸 집안일의 기록은 그대로 남는다. 나머지는 깨어 있는 그대로 둔다 |
| 예상 시간이 지남 (H-1l) | 앱이 화면에만 표시한다. 서버에는 남지 않는다 |

---

## 명세 D. 혼자 대청소

혼자 하는 대청소(D-1, D-2, D-2b, D-2c, D-2d, D-7b)는 1개 테이블이다. 친구를 부르지 않으므로 참여자, QR, 맡은 사람 컬럼이 없다. 1차는 종류를 고르지 않고 섹션만 고른다. 체크리스트는 고른 섹션의 내 집안일(고른 기본 집안일 + 직접 추가한 집안일)로 만들기 때문에 항목 테이블도, 체크리스트용 마스터 테이블도 두지 않는다.

### deep_cleanings

끝낸 대청소 한 번이 한 행이다. 진행 중인 대청소는 서버에 없다. 시작 시각, 체크한 상태, 이어서 하기는 앱이 기기에 저장하고, 끝낼 때 한 번에 보낸다. 하나도 안 하고 그만두면 아무것도 남지 않는다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| user_id | BIGINT | NOT NULL, FK users |  |
| request_id | UUID | NOT NULL, UNIQUE(user_id, request_id) | 앱이 대청소마다 만든 id. 연속으로 눌러도 한 번만 기록한다 |
| finished_at | TIMESTAMP | NOT NULL | 끝낸 시각. 서버가 요청을 받은 시각이다 |
| chore_ids | BIGINT[] | NOT NULL | 체크리스트에 있던 user_chores.id 배열 |
| created_at | TIMESTAMP | NOT NULL |  |

고른 섹션은 따로 저장하지 않는다. chore_ids에 있는 집안일의 섹션이 고른 섹션이다. 배열 안의 id는 FK로 막을 수 없으므로 서버가 그 사용자의 집안일인지 확인한다. 대청소하는 사이에 삭제한 집안일은 받는다.

### 끝낼 때 하는 일

아래를 한 트랜잭션으로 처리한다.

| 동작 | 처리 |
| --- | --- |
| 끝낸 집안일 | 하나마다 chore_records에 source = deep_cleaning으로 한 행을 만들고 다음 등장일을 다시 계산한다. done_at은 모두 finished_at과 같다 |
| 체크하지 않은 집안일 | 바꾸지 않는다. 깨어 있으면 그대로 깨어 있다 |
| 빨래 널기와 개기를 함께 끝냄 | 개기를 먼저 기록한다. 지금 넌 빨래의 개기는 다음 날 나타난다 |
| 보상 | 끝낸 것이 시작할 때 목록(chore_ids, 도중에 뺀 것도 포함)의 절반 이상이면 대청소 트로피를 준다. 한 달에 한 번이고 명세 E의 user_rewards에 남긴다 |

항목별로 시간을 재지 않으므로 chore_records.duration_sec은 NULL이고, 다음 예상 시간 계산에 쓰지 않는다. 끝낸 대청소는 되돌릴 수 없다.

---

## 명세 E. 큰 몬스터와 보상

이번 주 큰 몬스터가 1개, 보상이 2개 테이블이다. 큰 몬스터는 혼자만 상대하므로 멤버·응원 테이블이 없다. 칸을 줄인 내역과 화분 단계는 처치 기록(chore_records)에서 계산하므로 테이블이 없다.

### weekly_bosses

사용자의 한 주 큰 몬스터 한 마리다. 온보딩을 끝낸 주에는 없고, 다음 월요일에 처음 나온다. 첫 주는 users.onboarded_at의 현지 날짜로 정한다. 그 뒤로는 그 주에 처음 앱을 열 때 만든다. 앱을 켠 채 월요일이 되는 경우가 있어, 처치를 기록할 때 이번 주 행이 없으면 그때도 만든다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| user_id | BIGINT | NOT NULL, FK users, UNIQUE(user_id, week_start) | 한 주에 한 마리 |
| week_start | DATE | NOT NULL | 그 주 월요일. 일요일 밤에 끝난다 |
| total_cells | SMALLINT | NOT NULL | 체력(칸 수). 1차는 15로 고정이다. 나중에 값을 바꿔도 지난 주가 틀어지지 않게 만들 때의 값을 적어 둔다 |
| status | VARCHAR(10) | NOT NULL, DEFAULT 'active' | active / defeated(재움) / expired(일요일 끝) |
| defeated_at | TIMESTAMP | NULL |  |

expired는 다음 주 큰 몬스터를 만들 때 지난주 것이 active로 남아 있으면 바꾼다. 남은 칸은 다음 주로 넘어가지 않는다.

### 남은 칸 계산

끝낸 집안일 1개가 1칸이다. 타이머로 끝낸 것, "이미 했어요", 대청소에서 한 것을 똑같이 센다. 대청소 전용 칸은 없다. 하루에 8칸까지만 줄어든다.

```
줄인 칸 = 이번 주 날짜마다 min(8, 그날의 chore_records 수)를 더한 값
남은 칸 = max(0, total_cells - 줄인 칸)
```

날짜는 사용자의 현지 날짜(users.timezone)로 나눈다.

| 경우 | 처리 |
| --- | --- |
| 집안일을 끝냄 | 남은 칸을 다시 계산한다. 0이 되면 status를 defeated로 바꾸고 defeated_at을 적고 기념품을 준다 |
| 되돌리기, 대청소 체크 취소 | chore_records 행이 지워지므로 남은 칸이 저절로 돌아온다 |
| 재운 뒤에 되돌려서 칸이 덜 참 | status를 active로(지난주 것이면 expired로) 돌리고 defeated_at을 비우고, 그 주의 트로피를 지운다 |
| 다 재운 뒤 일요일까지 | status가 defeated면 홈의 띠에 잠든 큰 몬스터를 보여 주고, 누르면 결과 화면(W-4)을 다시 연다 |
| 칸마다 끝낸 집안일 (W-2) | 이번 주 chore_records를 시간순으로 세어, 칸을 채운 것에 1번부터 번호를 매긴다 |
| 대청소 결과의 "N칸 줄였어요" (D-7b) | 대청소를 끝낼 때의 줄인 칸에서, 이 대청소의 기록을 빼고 계산한 줄인 칸을 뺀다 |

### reward_items

기념품의 종류다(마스터).

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| code | VARCHAR(30) | PK | small_trophy / deep_cleaning_trophy / tulip / sunflower / daisy |
| kind | VARCHAR(20) | NOT NULL | weekly_trophy(큰 몬스터) / deep_cleaning_trophy(혼자 대청소) / flower(화분) |
| name | VARCHAR(30) | NOT NULL | 작은 트로피, 대청소 트로피, 튤립 화분, 해바라기 화분, 데이지 화분 |

### user_rewards

사용자가 받은 기념품이다. 큰 몬스터 기념품은 한 주에 한 번, 대청소 기념품은 한 달에 한 번 받는다. 선반(R-2)에는 종류마다 하나만 놓고 행 수를 "×3"처럼 보여 주므로 자리를 저장하지 않는다. 트로피는 매주 같은 모양이다. 꽃은 여기에 넣지 않고 처치 기록에서 계산한다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| user_id | BIGINT | NOT NULL, FK users, UNIQUE(user_id, reward_code, earned_period) | 같은 기간에 같은 기념품을 두 번 받지 못한다 |
| reward_code | VARCHAR(30) | NOT NULL, FK reward_items |  |
| earned_period | VARCHAR(10) | NOT NULL | 받은 기간. 큰 몬스터는 그 주 월요일('2026-12-21'), 대청소는 그 달('2026-12') |
| earned_at | TIMESTAMP | NOT NULL | 받은 시각. 선반에서 누르면 보여 준다 |

### 화분과 일요일 카드 계산

저장하지 않고 chore_records에서 계산한다. "끝낸 집안일 수"는 chore_records의 행 수다. 대청소로 끝낸 집안일도 센다.

| 보이는 것 | 계산 |
| --- | --- |
| 화분 단계 (씨앗 → 새싹 → 봉오리 → 꽃) | 집안일을 하나라도 끝낸 날이 3일이면 새싹, 6일이면 봉오리, 9일이면 꽃. 하루에 몇 개를 해도 1일이고, 이어진 날이 아니어도 된다. 큰 몬스터와 상관없다 |
| 꽃 종류 | 튤립 → 해바라기 → 데이지 순서로 되풀이한다. 봉오리부터 보인다 |
| 선반으로 간 꽃 (R-2) | 핀 날부터 3일은 방에 있고 4일째에 선반으로 간다. 방은 새 씨앗이 된다. 꽃이 방에 있는 동안 끝낸 날은 새 씨앗에 세지 않는다 |
| 화분이 시든 모습 | 마지막 chore_records.done_at에서 7일이 지남. 할 일이 없던 날도 센다. 씨앗은 마른 흙, 새싹과 봉오리는 고개 숙인 모습이고 꽃은 시들지 않는다. 단계는 그대로고, 하나 끝내면 돌아온다 |
| "화분이 자랐어요" 토스트 | 이번 처치로 단계가 바뀌었을 때 한 번 |
| 일요일 카드(R-3): 끝낸 집안일 수 | 이번 주 월요일부터의 행 수 |
| 일요일 카드(R-3): 요일 점 | 이번 주에 행이 있는 날짜 |
| 일요일 카드(R-3): 많이 한 집안일 | user_chore_id로 묶어 횟수가 많은 3개. 나머지는 "그 외"로 합친다 |
| 일요일 카드(R-3): 큰 몬스터 | 그 주 weekly_bosses.status가 defeated일 때만 보여 준다 |
| 월요일 인사(W-5): 줄인 칸, 돌본 날 | 지난주의 줄인 칸과 요일 점 |

---

## 명세 F. 알림

알림은 보낸 기록 1개 테이블이다. 켜고 끄는 설정은 user_devices.push_on 하나이고, 시각은 고정이라 저장하지 않는다.

### push_logs

보낸 알림 한 건이 한 행이다. 같은 알림을 두 번 보내지 않게 막는 데 쓴다. 기기가 여러 대여도 사용자마다 한 행이다.

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| id | BIGINT | PK |  |
| user_id | BIGINT | NOT NULL, FK users, UNIQUE(user_id, type, sent_on) | 같은 날 같은 알림은 한 번만 |
| type | VARCHAR(30) | NOT NULL | daily / weekly_card |
| sent_on | DATE | NOT NULL | 보낸 날짜. 사용자의 현지 날짜 |
| body | VARCHAR(200) | NOT NULL | 보낸 문구 |
| sent_at | TIMESTAMP | NOT NULL |  |

행을 먼저 넣고, 넣는 데 성공했을 때만 보낸다. 두 서버가 동시에 보내려 해도 한 번만 나간다.

### 알림 종류

시각은 users.timezone 기준이다. 앱을 열 때마다 기기의 시간대로 갱신한다. push_on이 켜진 기기에만 보낸다.

| type | 보내는 때 | 보내는 조건 | 여는 화면 |
| --- | --- | --- | --- |
| daily | 매일 20:00 | 깨어 있는 집안일이 1개 이상. 할 일이 없거나 모두 끝낸 날은 보내지 않는다 | H-1 |
| weekly_card | 일요일 21:00 | 이번 주에 끝낸 집안일이 1개 이상 | R-3 |

daily의 문구에는 몬스터 하나와 그 집안일 이름을 넣는다. 첫 동작은 없을 수 있어 넣지 않는다. 여럿이면 명세 C의 "오늘 깨어날 집안일 고르기"와 같은 순서로 고른다(제안). 그날 앱을 열지 않아 아직 고르지 않았으면 이때 고른다.

예상 시간 초과 알림(S-3)은 서버가 보내지 않는다. 타이머는 앱에서만 돌기 때문에, 시작할 때 앱이 기기 알림을 예약하고 끝내면 취소한다. 그래서 push_logs에 남지 않는다.

---

## 1차에서 바뀐 것

1차 문서(테이블 19개)와 비교한 것이다.

| 명세 | 테이블 | 바뀐 것 | 이유 |
| --- | --- | --- | --- |
| A | users | 컬럼은 그대로. timezone을 앱을 열 때마다 갱신 | 알림이 기기의 현지 시각 기준이다 |
| A | refresh_tokens | 테이블 추가 | 재발급 토큰을 서버에 저장해 로그아웃과 탈취에 대응한다 |
| B | sections | rooms에서 이름 변경. room_code → section_code | 기획의 "섹션"과 이름을 맞춘다 |
| B | zones | spots에서 이름 변경. spot_code → zone_code | 기획의 "구역(zone)"과 이름을 맞춘다 |
| B | sections | monster_type_code 추가. 행은 거실·부엌·화장실 3개 | 몬스터 종류를 섹션이 정한다 |
| B | monster_types | 값 교체 (slime / dust / mushroom → cushion / pot / bubble) | 옛 3종 폐기 |
| B | zones | monster_type_code 삭제, monster_color·sort 추가. 6행 → 17행 | 섹션 안을 구역으로 나누고 구역마다 몬스터 1마리 |
| B | furniture | pos_x, pos_y 삭제, stand_order 추가 | 가구는 전부 고정이고 옮기지 않는다. 몬스터가 설 가구의 순서가 필요하다 |
| B | chore_templates | steps를 JSON → TEXT[] | DB가 PostgreSQL이라 배열 타입을 쓴다 |
| B | chore_templates | questions 삭제. 물어보기 질문 설명도 삭제 | 몬스터에게 물어보기(H-5)는 2차로 옮겼다 |
| B | chore_templates | cycle_days에 1~90 제약. 16개 → 40개. follows_template_id 추가 | 주기 범위 확정, 기본 집안일 교체 |
| C | user_sections | user_rooms에서 이름 변경. room_code → section_code. 계정을 만들 때 3행을 넣는다 | 1차는 섹션 3개 고정이지만 나중에 늘릴 수 있게 남긴다 |
| C | user_chores | spot_code → zone_code | 기획의 "구역(zone)"과 이름을 맞춘다 |
| C | user_furniture | 삭제 (가구 배치 버전 2 설명도 삭제) | 가구 옮기기를 1차에서 뺐다 |
| C | user_chores | custom_steps를 JSON → TEXT[]로, 직접 추가한 집안일만 쓴다 | 앱이 만든 집안일은 동작을 고칠 수 없다(12/22 회의) |
| C | user_chores | woken_on 추가 | 하루 5마리를 하루에 한 번만 고르고, 직접 깨운 집안일을 구분한다 |
| C | user_chores | next_appear_on을 NOT NULL로, cycle_days에 1~90 제약 | 모든 집안일에 등장일이 있다. 주기 범위 확정 |
| C | chore_records | before_photo_key, after_photo_key 삭제 | 처치 전 사진 찍기(S-1)를 1차에서 뺐다 |
| C | chore_records | created_at 삭제 | 오프라인 처치가 없어 done_at과 항상 같다 |
| C | chore_records | UNIQUE(deep_cleaning_id, user_chore_id) 추가 | 대청소의 체크 여부를 이 테이블로 보고, 두 번 기록되지 않게 한다 |
| C | 상태 계산 | 몬스터의 단위가 집안일 → 구역 | 구역마다 몬스터 1마리 |
| C | 예상 시간 | 기록 2건일 때의 규칙 추가 | 1차 문서에는 0건, 1건, 3건만 있었다 |
| D | deep_cleanings | type 삭제 | 종류 선택(짐 싸기·짐 풀기·계절 정리)은 2차로 미뤘다. 돌아오면 그때 컬럼을 더한다 |
| D | deep_cleanings | scheduled_at을 NULL 허용으로, status의 기본값 삭제 | 기본이 "지금 시작"이다 |
| D | deep_cleanings | chore_ids(BIGINT[]) 추가 | 모든 항목이 내 집안일이라 id만 있으면 된다 |
| D | cleaning_event_items | 테이블 삭제 | 이름·시간·섹션은 user_chores에, 체크 여부는 chore_records에 이미 있다 |
| D | checklist_templates | 테이블 삭제 | 체크리스트를 내 집안일로 만들어 기본 체크리스트가 필요 없다 |
| E | weekly_bosses | total_cells는 10 고정. 만드는 때와 expired로 바꾸는 때를 정리 | 체력을 사용자마다 맞추지 않는다. 일요일 밤에 따로 도는 작업이 필요 없다 |
| E | weekly_boss_hits | 테이블 삭제 | 끝낸 집안일 1개가 1칸이고 대청소 전용 칸이 없어져서, 칸 내역이 chore_records와 같다 |
| E | reward_items | event_type 삭제 | 대청소 종류가 2차로 갔다 |
| E | user_rewards | earned_month → earned_period, UNIQUE 추가 | 한 주 한 번, 한 달 한 번을 제약 하나로 막는다 |
| E | user_rewards | source_type, source_id, shelf_slot 삭제 | 종류는 reward_items.kind로, 어느 주·달인지는 earned_period로 알 수 있다. 선반은 종류마다 하나만 놓고 개수로 보여 준다 |
| E | user_room_props | 테이블 삭제 | 소품이 화분 1개이고 단계는 끝낸 집안일 수로 계산한다 |
| F | push_logs | type 값이 morning / overtime / weekly_card → daily / weekly_card | 아침 알림을 뺐고, 예상 시간 초과는 앱이 직접 띄운다 |
| F | push_logs | sent_on과 UNIQUE(user_id, type, sent_on) 추가. (user_id, sent_at) 인덱스 삭제 | 두 번 보내는 것을 DB가 막는다 |
| F | push_logs | ref_id 삭제 | 두 알림 모두 가리킬 행이 없다 |

## 12/23 점검에서 바뀐 것

이유는 `design-review.md`에 있다. 마이그레이션은 `ApplyDesignReview`다. 거기서 넣은 user_devices.installation_id는 쓰지 않기로 해 `DropDeviceInstallationId`에서, users.apple_refresh_token은 `DropAppleRefreshToken`에서 지운다.

| 명세 | 테이블 | 바뀐 것 |
| --- | --- | --- |
| A | users | last_picked_on 추가 |
| A | users | terms_agreed_at 추가 (`AddTermsAgreedAt`) |
| E | reward_items | 빗자루(shiny_broom)를 대청소 트로피(deep_cleaning_trophy)로 교체 (`ReplaceBroomWithCleaningTrophy`, `RenameDeepCleanings`) |
| A~F | user_id FK 8개 | ON DELETE CASCADE. refresh_tokens에는 이미 있다 |
| C | user_chores | UNIQUE(user_id, template_id) WHERE deleted_at IS NULL 추가 |
| C | chore_records | request_id와 UNIQUE(user_id, request_id) 추가 |
| D | deep_cleanings | 부분 유니크를 예약까지 넓힘. "깨끗한 공간 7일"은 삭제 |
| D | deep_cleanings | 끝낸 것만 남긴다. status, scheduled_at, started_at과 부분 유니크를 없애고 request_id 추가 (`SimplifyDeepCleanings`) |
