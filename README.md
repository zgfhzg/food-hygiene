# Japan Food Watch · 일본 음식점 위생지도 · 日本食品衛生マップ

일본 여행, 식사 전 확인하는 위생 정보. 첫 화면에서 47개 도도부현 지도를 탐색하고, 음식점별 사건 이력과 원문 출처를 확인할 수 있습니다.

## 로컬 실행

Node.js 22 이상과 npm이 필요합니다.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다. 기본 예제는 `APP_MODE=production`이며, DB 없이도 검수한 실제 사건을 표시합니다. `APP_MODE=demo`를 지정하면 서버에서 가상 식당과 사건을 생성하고 상단에 시연 안내를 표시합니다.

```bash
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

시스템 Chromium을 사용할 경우 `CHROMIUM_PATH=/usr/bin/chromium npm test`를 사용하세요. 이미 실행한 시연 서버는 `TEST_BASE_URL=http://localhost:3000`으로 지정합니다.

## 프로젝트 구조

| 경로 | 역할 |
| --- | --- |
| `app/` | Next.js 화면, 인증, 관리자 및 API |
| `components/` | 지도, 지도 마커, 탐색 UI, 제보 및 차트 |
| `lib/` | 분류, 거리 계산, 시연 데이터, Supabase 서버 클라이언트 |
| `public/` | 오프라인 기본 지도용 공개 도형 |
| `supabase/migrations/001_initial.sql` | PostGIS, 관계형 모델, RLS, 공개 조회 및 감사 이력 |
| `scripts/collect.py` | HTML 및 RSS 검수 후보 수집 |
| `.github/workflows/collect.yml` | 6시간 간격 수집 |
| `tests/` | Playwright 시연 및 API 회귀 테스트 |
| [docs/api.md](docs/api.md) | API 입력·응답·접근 권한 |
| [docs/verification.md](docs/verification.md) | 검증 결과와 연동 범위 |

## Vercel과 Supabase 배포

1. Supabase 프로젝트에서 PostgreSQL, Auth, Storage를 준비합니다. 로컬 Supabase CLI로 `supabase init`을 실행한 뒤 `supabase link --project-ref <ref>`와 `supabase db push`를 사용하거나, 신규 프로젝트 SQL Editor에서 [마이그레이션](supabase/migrations/001_initial.sql)을 실행합니다. 마이그레이션은 신규 프로젝트 기준입니다. 기존 PostGIS가 `extensions` 이외의 스키마에 설치된 경우 마이그레이션의 PostGIS 검색 경로를 해당 스키마에 맞추세요.
2. Vercel 프로젝트의 Node.js 런타임을 사용하고, [환경 변수 예제](.env.example)에 따라 `APP_MODE=production`, `APP_ORIGIN=https://<도메인>`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `INTAKE_RATE_SECRET`을 등록합니다. `APP_ORIGIN`은 끝 슬래시 없이 설정합니다. DB 서비스 키와 수집 비밀은 서버 및 작업 환경에만 설정합니다.
3. 이메일 로그인은 Supabase Auth 이메일 템플릿에 `{{ .Token }}`을 넣고 운영 SMTP를 설정합니다. Google 로그인은 Supabase에서 Google 제공자를 설정하고 Auth Redirect URLs에 `https://<도메인>/auth/callback`을 등록한 뒤 `GOOGLE_LOGIN_ENABLED=true`를 적용합니다. Google Cloud 쪽 OAuth 리디렉션은 Supabase가 표시한 콜백 URI를 등록합니다.
4. 관리자 권한은 신뢰된 Supabase 관리 경로에서 Auth 사용자의 `app_metadata.role`에 `admin`을 부여합니다. 사용자가 수정할 수 있는 `user_metadata`에는 권한을 부여하지 마세요. 권한 변경 후 다시 로그인합니다. `/admin`에서 음식점, 사건, 출처, 후보 및 제보를 검수합니다.
5. 거리 수준 지도가 필요하면 계약된 OSM 기반 래스터 타일 URL(예: 제공자가 지정한 `{z}/{x}/{y}` 템플릿)과 출처 문구를 설정합니다. 공개 타일 키에 도메인 및 사용량 제한을 적용합니다. 주소·역 자동완성은 선택적으로 서버 전용 `MAPTILER_GEOCODING_KEY`를 사용합니다. 키가 없으면 앱 내부의 음식점, 주소, 도시만 검색합니다. 비용과 캐시 허용 범위는 플랜 계약에 따릅니다.
6. 배포 후 운영 모드에서 공급자 연결, SMTP, 로그인, 지도 범위 조회, 비공개 제보 접수와 관리자 첨부 접근을 점검합니다. 현 개인정보 안내는 입력 항목과 저장 흐름을 설명합니다. 공개 운영 전 실제 운영자 연락처, 보존·삭제 주기 및 적용 관할의 약관을 확정하세요.

### 관리자 등록 순서

1. `restaurants`를 생성하고 정확한 지점명, 주소, 범주 코드, 도도부현, 확인한 좌표와 `location_verified`를 기록합니다.
2. `incidents`를 기본 비공개로 생성합니다. 발생일이 불명확하면 비워 두고 발표일만 기록합니다. 개선 조치와 처분 종료를 따로 입력합니다.
3. `incident_type_links`와 `sources`를 추가합니다. 공개 검증 상태와 일치하는 출처 유형이 최소 하나 필요합니다.
4. 원문과 지점·좌표를 재검증한 후 `last_verified_at` 및 `verification_status`를 설정하고 `visibility=public`으로 바꿉니다. 철회는 관리자 작업으로 비공개 전환합니다.
5. 제보 상태 변경은 접수 건에만 적용됩니다. 사건 공개 등록은 별도의 위 검수 절차를 사용합니다.

### 공식 출처 수집

후생노동성과 소비자청 페이지를 출처 레지스트리에 초기 등록하며 모두 기본 비활성입니다. 현재 Cloud에서 두 도메인으로의 조회는 프록시 403으로 막혀 성공한 수집이 없습니다. 운영 작업 환경에서 접근 및 이용 정책을 검토하고 아래 프로브를 먼저 실행하세요.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r scripts/requirements.txt
python scripts/collect.py --probe mhlw
python scripts/collect.py --probe caa
```

연결 확인 후 관리자 화면에서 `collection_sources`의 `enabled`를 변경합니다. GitHub Repository Variables에 `COLLECTION_ENABLED=true`를 추가하고 Secrets에 Supabase URL과 서버 키를 설정합니다. `workflow_dispatch`로 즉시 실행하거나 기본 UTC 여섯 시간 주기를 사용합니다. 기관을 추가할 경우 해당 HTTPS 호스트를 `COLLECTOR_ALLOWED_HOSTS`에도 설정하세요. 작업은 HTML/RSS에서 관련 제목과 원문 URL을 추출해 `collection_candidates`에 넣고 접근 상태와 마지막 성공 시각을 기록합니다. 동일 URL은 한 건으로 유지합니다. 주소와 지점 검증, 번역, 사건 수준 병합 판단은 검수 과정에서 수행합니다. RSS 입력은 공개 피드와 원문 호스트가 일치해야 합니다.

### 지도 데이터와 해석

기본 육지·해안선 및 도도부현 경계는 [Natural Earth 공개 도메인 데이터](https://www.naturalearthdata.com/about/terms-of-use/)의 1:50m 국가 및 1:10m 행정구역에서 추출했습니다. 추가 상세 타일의 OSM/제공자 저작권과 사용량 조건은 선택한 플랜에 따릅니다. 사건 밀집도와 통계는 표시된 수집 범위를 기준으로 하며, 표본 크기 또는 전체 음식점 수를 검증한 정규화 지표는 제공하지 않습니다.

### 지도 영역 공식 공지 검색

**이 지역 공식 공지 검색**을 누르면 현재 지도와 겹치는 도도부현을 계산한 뒤 중앙기관과 해당 지역에 설정된 공식 공지 목록을 조회합니다. 결과는 데스크톱 지도 옆 또는 모바일 하단 목록에 표시됩니다. 결과가 없거나 일부 출처를 조회할 수 없으면 공식 사이트로 범위를 제한한 외부 검색 링크를 표시합니다. 조회는 버튼을 눌렀을 때만 실행됩니다. 성공한 출처 응답은 실행 중인 서버 인스턴스의 메모리에 15분간, 오류 상태는 1분간 보관합니다. 같은 출처를 동시에 요청하면 진행 중인 조회를 함께 사용합니다. DB와 API 키는 필요하지 않습니다. 서버 재시작이나 Vercel 인스턴스 교체 시 캐시는 비워질 수 있습니다.

기본 지역 목록은 도쿄·오사카에 시도할 공식 주소를 포함합니다. 배포 환경에서 주소 응답과 수집 정책을 확인한 뒤 `AREA_NOTICE_SOURCES` JSON으로 지역별 공식 목록 URL을 지정하거나 교체할 수 있습니다. 조회 한 번에 지도 중심에 가까운 지역 출처 최대 4개와 중앙기관 출처를 확인합니다. 지역 출처가 없는 곳은 제목에 도도부현명이 있는 중앙기관 링크만 표시합니다. 검색 결과는 원문 링크 목록이며, 음식점 사건으로 등록하거나 지도 핀과 통계에 반영하려면 기존 별도 검수 과정이 필요합니다.

### 공개 사건 아카이브 및 한국 뉴스

운영 모드에서 Supabase를 설정하지 않은 경우 `lib/published-incidents.ts`에 검수해 등록한 실제 사건을 지도와 공개 API에서 제공합니다. 각 사건에는 발생·발표 시점, 사건 출처, 지점 주소와 지도 근거를 포함합니다. 가상 사건은 `APP_MODE=demo`에서만 표시됩니다.

현 지도 영역 검색에서 네이버 뉴스 검색을 열 수 있습니다. 서버에 `NAVER_NEWS_CLIENT_ID` 및 `NAVER_NEWS_CLIENT_SECRET`을 설정하면 일부 언론사의 관련 기사 링크를 결과에 표시합니다. 게시물이나 기사 검색 결과가 지도 사건을 자동 생성하지 않습니다. 인스타그램 등 SNS 링크는 검증 후보나 지점 참고 자료로만 사용합니다.
