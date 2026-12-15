# 토스 미니앱용 공개 API

## 연결 정보

- API 서버: `https://low-fodmap-diet.vercel.app`
- 등록된 appName: `low-fodmap-diet`, SDK 3.1 이상 기준.
- 허용하는 토스 Origin:
  - 운영: `https://low-fodmap-diet.apps.tossmini.com`
  - QR 테스트: `https://low-fodmap-diet.private-apps.tossmini.com`
- 기존 웹의 `APP_ORIGIN`과 명시적으로 설정한 로컬 개발 출처도 계속 사용할 수 있다. 별도의 환경변수나 새 DB는 필요하지 않다.

토스 도메인은 와일드카드로 허용하지 않는다. 다른 앱, 하위 도메인, HTTP 주소, 추가 포트, SDK 3.0.x 도메인은 포함하지 않는다. 등록 앱이나 실제 SDK 실행 출처가 바뀌면 `lib/server/public-api.ts`의 허용 목록을 검토한다. [공식 Origin 규칙](https://developers-apps-in-toss.toss.im/documentation/integration/sdk-3.x.md)

## 엔드포인트

### 식품 검색

`GET /api/foods?q=쌀밥&limit=50&offset=0`

`items`, `total`, `limit`, `offset`, `researchAvailable`을 반환한다. `q`를 생략하면 전체 목록을 조회한다. `limit`은 1~1000, `offset`은 0~1000000이다. 응답의 식품 ID·분류·섭취 조건·출처를 그대로 사용하고, 표시 개수는 `total`로 계산한다. 검색은 AI를 호출하지 않으며 `researchAvailable`은 false다.

### 승인된 DB 메뉴

`GET /api/menus`

`items`는 관리자가 공개한 DB 메뉴, `foods`는 해당 메뉴의 식재료 정보다. **기존 정적 메뉴 55개는 이 응답에 포함되지 않는다.** 현재 웹처럼 `lib/catalog.ts`의 정적 메뉴와 DB 메뉴를 ID로 결합한다. 이 변경은 기존 응답 계약을 확장하거나 데이터를 옮기지 않는다.

승인 사진의 `imageSrc`는 `/api/menu-images/{uuid}`다. `lib/menu-client.ts`의 검증을 통과한 경로에만 고정 API 서버 주소를 붙인다. 정적 메뉴의 `/menus/...` 사진도 같은 서버에서 조회한다. 일반 `<img>`로 표시할 때는 JSON용 CORS 처리가 필요하지 않다. 관리자 미리보기 `/api/admin/menu-images/...`는 사용하지 않는다.

### 식품 추가 요청

`POST /api/food-requests`, `Content-Type: application/json`

```json
{"query":"검색 결과가 없는 식재료명"}
```

성공은 HTTP 202, 응답은 `{"accepted":true,"id":"요청 ID"}`다. 이름은 한글을 포함하고 정규화 후 최대 80자다. 이미 있는 식품은 409, 잘못된 입력은 400, 기존 접수 한도 초과는 429다. 같은 발신자의 같은 검색어 요청은 기존 ID를 재사용한다. 상세 한도는 [관리자 운영 안내](admin-workflow.md)를 따른다.

이 API는 요청만 저장한다. 조사·식품 등록·레시피·이미지 생성을 실행하지 않으며 관리자가 승인해야 사용자 목록에 나타난다.

## 호출 방식

```ts
const API = 'https://low-fodmap-diet.vercel.app';
const response = await fetch(`${API}/api/food-requests`, {
  method: 'POST',
  credentials: 'omit',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: '식재료명' }),
});
const body = await response.json();
if (!response.ok) throw new Error(body.message);
```

브라우저가 Origin과 사전 요청을 자동으로 붙인다. 자바스크립트에서 Origin을 임의 지정하지 않는다. 조회도 `credentials: 'omit'`을 사용하고 관리자 쿠키·인증 헤더·서비스 비밀키를 보내지 않는다. 비공개 AI API 키나 DB 연결 문자열을 미니앱에 포함하지 않는다.

## CORS와 보안 경계

- 공개 세 경로에만 명시적 OPTIONS를 제공한다. 사전 요청의 Origin, 대상 메서드와 헤더를 검사하며 DB를 열거나 AI를 호출하지 않는다.
- GET 경로는 GET, 추가 요청 경로는 POST 사전 요청을 허용한다. 비단순 요청 헤더는 Content-Type만 허용한다. Authorization·사용자 정의 관리자 헤더는 허용하지 않는다.
- 성공한 사전 요청은 204이며 `Access-Control-Max-Age: 600`이다. 적합하지 않은 사전 요청은 403이다.
- 허용된 출처의 실제 응답에는 정확한 `Access-Control-Allow-Origin`과 `Vary: Origin`을 붙인다. 입력·한도·서버 설정 오류에도 적용해 미니앱이 오류를 읽을 수 있다.
- `Access-Control-Allow-Credentials`는 제공하지 않는다. 세션 로그인·관리자 조회·승인·생성 경로에는 CORS를 추가하지 않는다. 관리자 쓰기의 기존 세션·출처 검사는 유지한다.
- Origin을 명시한 잘못된 공개 요청은 403으로 거절한다. Origin 없는 공개 GET/HEAD는 기존처럼 제공한다. CORS는 브라우저의 읽기 정책이며 서버 인증이나 직접 HTTP 호출 차단 수단이 아니다.
- 기존 공개 접수의 DB 중복 방지·입력 검증·한도는 유지한다. 관리자 AI에 시간당·일일 실행 제한을 추가하지 않는다.

## 검증

```sh
node --import tsx --test --test-concurrency=2 tests/admin-http.test.mjs tests/public-api-routes.test.mjs
npm test
npm run typecheck
npm run build -- --webpack
```

허용/잘못된 출처, GET/POST/OPTIONS, 오류 응답, 기존 웹 호출, 요청의 실제 관리자 큐 저장·중복 방지·한도, 관리자 쓰기 거부를 검사한다. DB 검사는 임시 PGlite를 사용하고 공개 호출의 외부 제공자 요청 수가 0인지 확인한다. 운영 HTTP 검증과 실제 토스 앱 검증은 별도 단계다. 미니앱 번들이 아직 없으므로 실제 토스 실행까지 확인했다는 뜻은 아니다.

2026-12-15 구현 검증: 자동 테스트 90개, 타입 검사, 프로덕션 빌드가 통과했다. 격리한 Next 프로덕션 서버에서 HTTP 검사 34개를 수행했으며, 합성 요청 2건의 실제 관리자 큐 저장·중복 방지와 관리자 쓰기 차단, 정적 사진 바이트 일치를 확인했다. 이 검사는 운영 DB에 요청을 추가하지 않았다. 출처 허용 조건을 반대로 바꾼 변이 검사에서도 회귀 테스트가 실패하는 것을 확인한 뒤 원래 코드를 복원했다.

운영 배포 `eefbdc4`에서도 HTTP 검사 35개가 통과했다. 두 토스 출처의 GET·OPTIONS·오류 응답, 다른 출처 거부, 기존 웹 조회·관리자 로그인과 토스 출처의 관리자 쓰기 거부, 정적 사진과 승인된 DB 사진을 확인했다. 운영 POST는 이미 있는 식품의 409와 잘못된 입력의 400을 사용해 새 요청을 만들지 않았다. 성공 접수 202와 큐 저장은 위 격리 DB 검사에서 확인했다. 이는 Origin 헤더를 지정한 HTTP 검사이며, 실제 토스 WebView 검증은 미니앱 번들 구현 후 진행한다.

운영 로그의 오류 등급 항목은 기존 PostgreSQL 드라이버의 향후 major 버전 SSL 모드 변경 경고였다. 이번 검증의 API 응답 실패는 없었으며, CORS 변경과 무관한 DB 연결 설정은 수정하지 않았다.
