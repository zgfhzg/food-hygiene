# API 명세

동일 출처의 Next.js Route Handler입니다. 공개 지도 데이터의 응답 상한은 1,000건이며 상한 도달 시 `truncated`를 반환합니다.

| 메서드 및 경로 | 입력 | 응답 |
| --- | --- | --- |
| `GET /api/incidents` | 선택 `bbox=west,south,east,north`, `q`, 쉼표로 구분한 `place` UUID 최대 40개 | `{items: Incident[], truncated: boolean}`, 잘못된 영역 400, DB 실패 503 |
| `GET /api/geocode` | `q` 3–90자, `lang=ko|ja|en` | `{items: [{place_name,center:[lng,lat]}]}`, 미설정 시 빈 결과와 `configured:false`, 공급자 제한 429 또는 502 |
| `POST /api/intake` | 동일 출처의 multipart, 최대 3.5 MB. `kind=report|correction`, `restaurant`, `branch`, `address`, `date`, `issue`, `details`, `evidence`, `contact`, `consent=on`, `lat`, `lng`. 사진은 선택 `photo` | 201 `{id,status:"received"}`, 잘못된 내용 400, 출처 불일치 403, 시연·중복 409, 크기 제한 413, 빈도 제한 429, 미설정·저장 오류 503 |
| `GET /auth/callback` | Supabase 제공 PKCE `code` | 인증 결과에 따라 `/auth`로 이동 |
| `GET /admin/export` | 관리자. `table=incidents|restaurants|sources`, `format=json|csv` | 파일 다운로드, 인증 거부 403 |
| `GET /admin/evidence` | 관리자. `report=<uuid>` | 비공개 사진의 60초 제한 URL로 이동, 부재 404, 인증 거부 403 |

`Incident`와 `Place`의 전체 타입은 [lib/catalog.ts](../lib/catalog.ts)를 참고하세요. 공개 응답은 검증 상태, 확인된 위치, 공개 여부, 실제 출처를 함께 검사합니다. 제보 사진은 3 MB 이하 JPEG/PNG/WebP를 받아 메타데이터 없이 JPEG로 다시 저장합니다. 기본 제한은 사용자 또는 Vercel 전달 IP별 하루 5건입니다. 자체 호스팅은 IP 신뢰 경계를 구성하지 않으면 비로그인 제출 제한을 공용 버킷으로 적용합니다.

예제

```bash
curl 'http://localhost:3000/api/incidents?bbox=139,35,140,36'
```

### DB 없이 조회하는 공식 공지

`GET /api/area-notices?bbox=west,south,east,north`는 지도와 겹치는 도도부현의 공식 공지 링크를 조회합니다. 응답 필드는 `regions`, 지역 전용 출처 조회 범위에서 빠진 `uncovered`, `items`, `sources`입니다. 출처 상태는 `ok`, `restricted`, `unavailable`이며, `cached`와 `checkedAt`을 함께 제공합니다. 날짜는 공지 링크 주변에 명시된 날짜가 확인될 때만 표시됩니다. 잘못된 영역에는 HTTP 400을 반환합니다. 개별 공식 출처 요청에 실패해도 나머지 출처 결과를 반환합니다.
