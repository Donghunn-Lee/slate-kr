<div align="center">

# SlateKR

국내 상장 종목의 가격 · 재무 · 공시와 국내·해외 주요 지수를 조회하는 웹앱

**부분 실패 UI · 클라이언트 데이터 흐름 · 서버 캐시 · 런타임 검증 · 익명 동기화 · 가상 시세 생성기**

[![Web CI](https://github.com/Donghunn-Lee/slate-kr/actions/workflows/web-ci.yml/badge.svg)](https://github.com/Donghunn-Lee/slate-kr/actions/workflows/web-ci.yml) [![Collector CI](https://github.com/Donghunn-Lee/slate-kr/actions/workflows/collector-ci.yml/badge.svg)](https://github.com/Donghunn-Lee/slate-kr/actions/workflows/collector-ci.yml)<br>
![Next.js 16](https://img.shields.io/badge/Next.js_16-24292F?style=flat&logo=nextdotjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white) ![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat&logo=tailwindcss&logoColor=white) ![TanStack Query v5](https://img.shields.io/badge/TanStack_Query_v5-FF4154?style=flat&logo=reactquery&logoColor=white) ![Zustand](https://img.shields.io/badge/Zustand-555?style=flat) ![Zod](https://img.shields.io/badge/Zod-3E67B1?style=flat&logo=zod&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat&logo=vitest&logoColor=white)

[**Live(가상 데이터 데모)**](https://slate-kr.vercel.app) &nbsp;·&nbsp; [Styleguide](https://slate-kr.vercel.app/styleguide) &nbsp;·&nbsp; 2026.04 – 2026.11 &nbsp;·&nbsp; 1인 개발

<img src="docs/images/hero.png" width="100%" alt="홈 히어로 — 헤드라인과 서비스 캐러셀">

</div>

> 시세 · 지수 · 순위는 **가상 데이터**입니다. 2026년 11월 초까지 실시세(KIS OpenAPI)로 운영했지만 국내 시세는 재배포가 허용되지 않아, 재무 · 공시(DART)는 실데이터로 두고 가격 계열만 [결정론적 생성기](#6-가상-시세-생성기)로 대체했습니다. 상단 배너 "데모 설정"의 장애 시뮬레이션으로 가격 API 실패 · 지연 시의 화면을 직접 볼 수 있습니다.

## 주요 화면

<table>
  <tr>
    <td width="50%" align="center">
      <b>홈</b><br>
      국내 4 · 해외 8 지수를 장중 갱신<br>
      <img src="docs/images/home.png" width="100%" alt="홈 — 지수 그리드">
    </td>
    <td width="50%" align="center">
      <b>검색</b><br>
      300ms debounce · 요청 취소 · 키보드 탐색<br>
      <img src="docs/images/search.png" width="100%" alt="검색 드롭다운">
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>종목 상세</b><br>
      가격 통계 · 차트 · 핵심 지표 · 5년 재무 · 공시<br>
      <img src="docs/images/stock-detail.png" width="100%" alt="종목 상세 — 헤더와 핵심 지표">
    </td>
    <td width="50%" align="center">
      <b>관심종목 · 메모</b><br>
      그룹 · 메모 · 로그인 없는 서버 저장<br>
      <img src="docs/images/watchlist-memo.png" width="100%" alt="관심종목과 메모">
    </td>
  </tr>
</table>

UI는 정보 단위마다 독립 패널로 나누는 "슬레이트(판)" 구조이며, 패널 색은 공시 · 가격 · 재무 · 차트 · 지표마다 하나씩 고정했습니다. 토큰과 컴포넌트를 [`/styleguide`](https://slate-kr.vercel.app/styleguide)에 먼저 등재하고, 화면은 이를 기반으로 구현했습니다. shadcn은 Dialog · Popover · Tabs처럼 상호작용을 다루는 기본 컴포넌트에만 사용하고, 카드 · 표 · 배지처럼 값을 보여주는 컴포넌트는 토큰 기준으로 직접 만들었습니다.

## 한눈에 보기

<table>
  <thead>
    <tr>
      <th nowrap>설계 결정</th>
      <th>내용</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td nowrap><a href="#1-부분-실패-ui">1. 부분 실패 UI</a></td>
      <td>종목 상세를 섹션 단위 Suspense로 스트리밍하고, 섹션마다 loading · empty · error · 부분 실패를 구분</td>
    </tr>
    <tr>
      <td nowrap><a href="#2-클라이언트-데이터-흐름">2. 클라이언트 데이터 흐름</a></td>
      <td>종목 시세는 장 세션 중에만 폴링하고, 실패 응답이 와도 직전 정상 데이터를 유지. 차트는 React state 없이 ref와 DOM으로 그림</td>
    </tr>
    <tr>
      <td nowrap><a href="#3-서버-캐시">3. 서버 캐시</a></td>
      <td>지수 · 순위 API 응답을 서버에서 캐시해 원본 조회 수를 사용자 수와 분리. 실패 응답은 감지 즉시 캐시에서 지움</td>
    </tr>
    <tr>
      <td nowrap><a href="#4-런타임-검증-ai-공시-요약">4. 런타임 검증</a></td>
      <td>외부 API 응답 · 저장 스냅샷 · 요청 본문을 Zod로 검증. AI 요약은 스키마 하나로 응답 형식 지정과 검증을 함께 처리</td>
    </tr>
    <tr>
      <td nowrap><a href="#5-익명-동기화">5. 익명 동기화</a></td>
      <td>로그인 없이 쿠키로 브라우저를 식별해 관심종목 · 메모를 서버에 저장</td>
    </tr>
    <tr>
      <td nowrap><a href="#6-가상-시세-생성기">6. 가상 시세 생성기</a></td>
      <td>재배포할 수 없는 시세를 결정론적 생성기로 대체. 기존 시세 API와 같은 형태로 응답해 화면 · route 구조는 그대로이고, 화면 사이의 값 정합을 테스트로 고정</td>
    </tr>
  </tbody>
</table>

## 배경

SlateKR은 국내 주식과 관련된 여러 데이터를 구조화해 제공하는 조회형 웹앱입니다. 이전 프로젝트 [Aim Test](https://github.com/Donghunn-Lee/aimtest)는 실시간 상호작용이 중심이어서, 검색부터 상세 · 저장까지 이어지는 사용자 경험이나 외부 데이터를 수집해 화면에 올리는 풀스택 구성을 담을 수 없었습니다. 이번에는 이 두 가지를 보여주고자 했습니다.

소재를 증권 데이터로 고른 이유는 가격 · 재무 · 공시처럼 성격이 다른 데이터가 섞여 있어 정리하는 방식에 따라 구조가 분명하게 드러나기 때문입니다. 새로운 정보를 만들기보다 흩어진 정보를 모아 읽기 쉽게 구조화하는 데 집중했고, 투자 추천이나 분석은 제공하지 않습니다. 사용자 흐름은 검색 → 종목 상세 → 관심종목이며, 국내 · 해외 지수는 홈과 지수 화면에서 확인할 수 있습니다. AI 공시 요약은 공시를 읽는 부담을 덜어 주는 보조 기능입니다.

## 아키텍처

```
DB / 외부 API / 가격 생성기
  → lib/            조회 + 정규화 (순수 함수 · Zod 검증)
    → shared/types/ 도메인 모델
      → UI          도메인 모델만 소비
```

DB 행과 외부 API 응답은 `lib/`의 정규화 레이어 안에서만 사용하고, 바깥에는 도메인 모델로 바꿔서 넘깁니다. 외부 API 응답 · 저장 스냅샷 · 요청 본문은 Zod로 검증하고, 외부 응답이 검증에 실패하면 조회 실패로 처리합니다.

<details>
<summary>디렉토리 구조</summary>

```
web/src/
├── app/         라우트 · layout · loading / error / not-found
├── features/    검색 · 관심종목 · 메모 등 사용자 액션 단위
├── entities/    종목 · 공시 · 지표 · 지수 등 도메인 표시 단위
├── shared/      도메인 타입 · 상수 · 포맷터 · 범용 유틸
├── lib/         DB 조회 · 정규화 · 서버 유틸 · 가상 시세 생성기(demo/)
└── components/ui/  shadcn 기반 primitive
collector/       Python 수집 스크립트(DART)
web/sql/         DDL · 데이터 보정 · 캐시 리셋 SQL (Neon 콘솔 수동 적용, 파일로 추적)
```

</details>

| 데이터                                     | 위치                                                | 이유                              |
| ------------------------------------------ | --------------------------------------------------- | --------------------------------- |
| 종목 기본 정보 · 재무 · 공시 · 일봉 데이터 | Server Component(요청 시 서버 렌더)                 | 읽기 전용, 검색 노출              |
| 시세 · 분봉(종목 · 지수)                   | Client + TanStack Query                             | 장 세션별 폴링 주기, 탭 복귀 처리 |
| 관심종목 · 메모 · 최근 조회                | Zustand persist + 익명 서버 스냅샷(관심종목 · 메모) | 사용자 소유 데이터, 로그인 없음   |

page 파일은 전부 Server Component이고, `use client`는 이벤트 · 브라우저 API · 차트 · 입력 UI와 Context Provider에 사용합니다. 종목 상세는 페이지마다 메타 태그를 생성하고, sitemap은 활성 종목 약 2,590개를 담고 매일 새로 만들어집니다.

가격 · 지수 · 순위는 서버의 생성기(`lib/demo/`)가 요청 시점에 계산합니다. 재무 · 배당 · 종목 목록 · 주식 수는 Python collector가 DART에서 주 1회 수집해 Neon(PostgreSQL)에 적재하고, 실행은 cron-job.org가 GitHub Actions 워크플로우를 호출하는 방식입니다. 수집 주기와 외화 재무 처리는 [collector/README.md](collector/README.md)에 정리했습니다.

<details>
<summary>Tech Stack</summary>

| 영역      | 구성                                                                                                                                |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Frontend  | Next.js 16 App Router · TypeScript strict · Tailwind CSS v4 · shadcn/ui · TanStack Query v5 · Zustand · lightweight-charts v5 · Zod |
| Infra     | Neon PostgreSQL · Vercel · GitHub Actions · cron-job.org                                                                            |
| Data      | Python collector · DART OpenAPI · 가상 시세 생성기(TypeScript)                                                                      |
| AI · Test | Gemini API · Vitest                                                                                                                 |

</details>

## 설계 결정

1 ~ 5는 실시세(KIS OpenAPI)를 연동해 운영하던 2026년 4 ~ 10월의 결정이고, 구조는 지금도 그대로 동작합니다. 가격 소스만 6번의 생성기로 바꿨습니다.

방향과 범위는 직접 정했고, 설계안은 Claude와 논의해 검토한 뒤 채택 여부를 결정했습니다. 조사와 코드 생성은 Claude Code에 위임했고, 결과는 측정값과 실제 화면으로 확인했습니다([개발 방식](#개발-방식)). 각 절 끝의 "글"은 작업 세션 번호를 붙인 블로그 글입니다.

### 1. 부분 실패 UI

종목 상세 한 페이지가 DB · DART · 시세 API 세 곳에서 데이터를 받습니다. 초기 구현은 조회에 실패하면 빈 배열을 돌려줘서, 페이지는 유지됐지만 데이터가 없는 것과 조회에 실패한 것이 구분되지 않았습니다. 여러 종목 가격을 `Promise.all`로 묶은 곳은 하나만 실패해도 전체가 500이 됐습니다.

- 섹션마다 Suspense로 나눠 따로 스트리밍하고, 실패도 그 섹션 안에서만 표시합니다. 헤더 안에서 시세 API를 따로 조회하던 시장조치 배지는 한 번 더 분리해, 그 응답을 3초 늦춘 로컬 프로덕션 빌드에서 헤더 제목 표시가 약 3.4초에서 0.3초로 빨라졌습니다. 가상 시세에는 시장조치가 없어 지금은 이 배지가 표시되지 않습니다.
- 섹션 상태는 loading · empty · error에 부분 실패를 더해 네 가지로 구분합니다. 부분 실패는 나머지 값은 유지하고 실패한 자리에만 배지를 붙이는 상태입니다.
  <img src="docs/images/partial-failure.png" width="100%" alt="핵심 지표 — 가격 조회 실패 시 PER · PBR · 시가배당률에만 로딩 실패 배지">
- 여러 종목 · 지수의 가격을 한 번에 조회할 때는 `Promise.allSettled`나 건별 try/catch로 실패를 격리합니다. 실시세를 연동하던 시기에는 지수 하나의 조회가 실패하면 그 셀만 종가 기준 값으로 바뀌고 나머지는 정상으로 표시됐습니다.
- Live에서는 상단 배너 "데모 설정"의 장애 시뮬레이션으로 가격 API를 지연 · 실패시켜 볼 수 있습니다. 실패 응답에서는 헤더가 저장된 종가에 "일시 지연" 배지를 붙이고, 차트 탭의 당일 차트는 그 섹션 안에서만 오류와 다시 시도를 표시합니다.
  <img src="docs/images/demo-banner.png" width="100%" alt="데모 배너 — 장애 시뮬레이션(정상 · 지연 3초 · 실패 응답)">

<sub>코드 · [`stocks/[ticker]/layout.tsx`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/app/stocks/%5Bticker%5D/layout.tsx) · [`StockHeader.tsx`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/entities/stock/StockHeader.tsx)</sub><br>
<sub>글 · [#037 empty와 error 분리](https://donghunn-lee-blog.vercel.app/blog/slatekr/037/) · [#155 분봉 실패 처리](https://donghunn-lee-blog.vercel.app/blog/slatekr/155/) · [#174 헤더 스트리밍 실측](https://donghunn-lee-blog.vercel.app/blog/slatekr/174/) · [#191 장애 주입 토글](https://donghunn-lee-blog.vercel.app/blog/slatekr/191/)</sub>

### 2. 클라이언트 데이터 흐름

시세와 분봉은 브라우저에서 TanStack Query로 폴링하고, 차트는 lightweight-charts가 React 렌더 밖에서 직접 그립니다.

- 종목 시세 · 분봉 폴링은 장 세션 중에만 실행하고, 지수는 장이 닫힌 동안 주기를 두 배로 늦춥니다. 차트는 따로 폴링하지 않고 헤더와 같은 시세 캐시를 구독해서, 같은 종목의 요청이 중복되지 않습니다. 다른 탭이나 창에 있다가 돌아오면 분봉을 한 번 새로 받되, 장이 끝난 뒤에는 받지 않습니다.
- 헤더와 차트가 같은 시세 캐시를 쓰기 때문에, 차트가 먼저 hydrate되어 응답이 일찍 도착하면 헤더의 첫 렌더가 서버 HTML과 달라졌습니다(로컬 재현 80회 중 4회). 헤더가 hydration 렌더에서는 캐시를 읽지 않게 하고, 캐시를 미리 채운 상태로 hydrate하는 테스트로 고정했습니다.
- 종목 시세 · 분봉, 지수 분봉, 순위 Route Handler는 조회가 실패해도 HTTP 200에 `failed` 플래그를 담아 응답합니다. 클라이언트는 이 플래그가 붙은 분봉 응답으로 직전 정상 데이터를 덮어쓰지 않고, 직전 데이터가 없을 때만 실패 화면을 띄웁니다.
- 차트 컴포넌트는 React state를 사용하지 않습니다. 차트 인스턴스는 ref에 보관하고 범례는 DOM에 직접 그리므로 마우스를 움직여도 리렌더가 일어나지 않습니다. 사용자가 차트를 움직이면 최신 봉 따라가기를 멈추는데, 코드가 차트를 움직일 때도 같은 이벤트가 나기 때문에 가드 플래그로 걸러냅니다.

<details>
<summary>"실시간" 표기를 내린 이유</summary>

초기 라벨은 "실시간"이었습니다. 종목 시세는 약 1분, 지수는 1 ~ 2분 주기의 폴링이므로 표기를 내렸습니다. 라벨은 장 세션 명칭(정규장 · 애프터마켓 · 마감 시각)으로 표기하고, 갱신 주기는 [`/credits`](https://slate-kr.vercel.app/credits)에 명시했습니다. 실시간은 증권사 WebSocket과 상시 연결 서버가 필요한 별개 작업입니다.

</details>

<sub>코드 · [`useStockIntraday.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/features/stock-intraday/useStockIntraday.ts) · [`useStockQuote.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/features/stock-quote/useStockQuote.ts) · [`PriceChart.tsx`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/entities/chart/PriceChart.tsx) · [`StockHeaderLivePrice.test.tsx`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/entities/stock/StockHeaderLivePrice.test.tsx)</sub><br>
<sub>글 · [#140 "실시간" 표기 제거](https://donghunn-lee-blog.vercel.app/blog/slatekr/140/) · [#195 헤더 hydration 불일치](https://donghunn-lee-blog.vercel.app/blog/slatekr/195/)</sub>

### 3. 서버 캐시

실시세를 연동하던 시기에는 KIS API에 초당 호출 한도가 있었고, 홈 화면 하나가 장중에 지수 12개를 계속 갱신했습니다. 응답을 서버에서 캐시해, 사용자가 늘어도 지수 · 순위 API의 외부 호출 수가 같이 늘지 않게 하는 것이 목표였습니다. 생성기로 바꾼 지금도 같은 캐시가 계산 횟수를 사용자 수와 분리합니다.

- 페이지 전체를 캐시하는 ISR은 홈에만 적용하고, 종목 · 지수 · 순위 · 검색 페이지는 요청마다 서버에서 렌더합니다. 대신 지수 · 순위 API 응답을 서버에서 캐시하고, 유지 시간은 장 세션에 따라 60초에서 1시간 사이로 바꿉니다. Next.js 16의 `cacheComponents`는 앱 전체에 한 번에 적용해야 하는 옵션이라 도입하지 않았습니다.
- 실패 응답은 감지 즉시 캐시에서 지웁니다. 외부 API 장애 때 빈 차트가 캐시 유지 시간 내내 그대로 나가는 경우가 있어 이렇게 바꿨습니다.
- 캐시는 유지 시간이 지난 뒤 첫 요청에 이전 값을 주고 뒤에서 다시 계산합니다. 방문자가 적으면 매 방문이 그 첫 요청이라 지난 방문 때 값으로 화면이 열렸습니다. 응답에 서버가 값을 만든 시각을 싣고, 유지 시간보다 오래됐으면 3초 뒤 한 번 다시 받습니다.

<sub>코드 · [`session-cache.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/lib/session-cache.ts) · [`index-quotes/route.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/app/api/index-quotes/route.ts) · [`useStaleRefetch.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/shared/hooks/useStaleRefetch.ts)</sub><br>
<sub>글 · [#075 실패 응답 캐시 결함](https://donghunn-lee-blog.vercel.app/blog/slatekr/075/) · [#174 선언만 있던 revalidate](https://donghunn-lee-blog.vercel.app/blog/slatekr/174/)</sub>

### 4. 런타임 검증: AI 공시 요약

DART 공시 원문을 Gemini 3.8 Flash로 요약하되, 모델 응답을 검증 없이 화면에 넘기지 않는 것이 조건이었습니다.

```ts
type DisclosureSummaryContent = {
  headline: string;
  facts: { label: string; value: string }[];
  detail: string;
};
```

- 첫 버전은 문장형 요약이라 "보통주 40,179주 감소, 종류주 7,450주 증가" 같은 수치가 문장에 묻혔습니다. 그래서 출력을 위 세 필드로 고정하고, 공시 유형마다 필드를 늘리는 대신 facts의 항목 이름을 모델이 정하게 했습니다.
- Zod 스키마 하나로 Gemini에 응답 형식을 지정하고, 받은 응답도 같은 스키마로 검증합니다. 검증하는 것은 형태뿐이고, 내용이 사실인지는 확인하지 않습니다.
- 실패는 호출 한도 초과 · 시간 초과 · 안전 차단 · 형식 오류처럼 원인별로 나눠 반환하고, 화면은 원인에 따라 안내 문구와 재시도 버튼을 다르게 보여줍니다. 호출 한도 초과 · 서버 과부하 · 시간 초과 때는 Gemini 2.5 Flash로 한 번 폴백합니다.
- 클라이언트는 공시 번호와 종목 코드만 보내고, 제목 같은 프롬프트 재료는 서버가 직접 조회합니다. 요약은 사용자가 요청할 때만 만들고, 결과를 DB에 저장해 같은 공시로 다시 호출하지 않습니다.

<p align="center"><img src="docs/images/disclosure-summary.png" width="600" alt="AI 공시 요약 — 공시 행 인라인 확장"></p>

<sub>코드 · [`disclosureSummary.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/shared/types/disclosureSummary.ts) · [`disclosure-summary.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/lib/disclosure-summary.ts)</sub><br>
<sub>글 · [#019 에러 분기 설계](https://donghunn-lee-blog.vercel.app/blog/slatekr/019/) · [#081 출력 구조화](https://donghunn-lee-blog.vercel.app/blog/slatekr/081/) · [#168 3.8 승격과 폴백](https://donghunn-lee-blog.vercel.app/blog/slatekr/168/)</sub>

### 5. 익명 동기화

관심종목은 localStorage로 시작해서, 저장소가 지워지면 목록도 사라졌습니다. 마무리 단계에서 로그인 없이 바로 사용하는 조회형 서비스의 특성은 살리면서 브라우저를 식별해 서버에 저장하는 방식을 붙여, 쿠키만 남아 있으면 목록을 되살릴 수 있도록 했습니다.

- 식별용 UUID 쿠키(httpOnly)는 최초 저장 성공 시 서버가 발급합니다. 조회만 하는 방문자에게는 쿠키도 동기화 요청도 없습니다.
- 관심종목과 메모는 브라우저마다 각각 JSONB 스냅샷 한 행으로 저장합니다. 로그인 없이 쓰기가 열려 있어서 요청 본문은 스키마 검증과 64KB 상한을 거칩니다.
- 서버 조회에 실패한 상태에서 쓰면 비어 있는 로컬 목록이 서버 목록을 덮어쓸 수 있습니다. 그래서 첫 조회가 끝나기 전에는 편집을 비활성화하고, 조회에 실패하면 쓰지 않은 채 "서버 저장 안 됨" 배지를 띄웁니다. 편집 저장이 실패하면 마지막으로 서버에 저장된 상태로 되돌립니다.

<sub>코드 · [`useWatchlistSync.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/features/watchlist/useWatchlistSync.ts) · [`anon-id.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/lib/anon-id.ts)</sub><br>
<sub>글 · [#141 로그인 없는 식별과 스냅샷 동기화](https://donghunn-lee-blog.vercel.app/blog/slatekr/141/)</sub>

### 6. 가상 시세 생성기

2026년 11월, 사용하던 시세 소스(증권사 API · 거래소 · 공공데이터)가 모두 제3자 제공을 허용하지 않는다는 것을 확인하고 배포를 중단했습니다. 이용 제한이 없는 DART 재무 · 공시는 그대로 두고, 가격 · 지수 · 순위만 서버에서 계산하는 생성기로 바꿨습니다.

- **교체 범위는 `lib/` 안입니다.** 생성기가 기존 시세 API와 같은 형태로 응답해서 교체 커밋([`9530996`](https://github.com/Donghunn-Lee/slate-kr/commit/95309964b1edbc56e5117cef2f63aaa90f216de8))에서 route는 import 경로만 바뀌었고, 1 ~ 5의 화면 · 폴링 · 캐시 구조는 그대로 동작합니다.
- **입력은 DART와 시드뿐입니다.** 실제 시세는 쓰지 않습니다. 가격 수준은 공시 재무(배당금 ÷ 시가배당률, 없으면 EPS · BPS)에서 잡고, 그 사이는 종목과 날짜로 정해지는 난수 경로로 잇습니다. 같은 종목 · 같은 시각이면 언제 요청해도 같은 값입니다.
- **화면 사이의 값이 맞는지 테스트로 고정했습니다.** 일봉 → 분봉 → 현재가를 한 경로에서 파생하고, 동시호가 · 단일가 · 프리/애프터마켓 같은 장 규칙을 재현했습니다. 생성기는 오늘 종가를 미리 알 수 있어서, 아직 오지 않은 시각의 값은 서버가 응답에 싣지 않습니다.

<sub>코드 · [`price-model.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/lib/demo/price-model.ts) · [`universe.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/lib/demo/universe.ts) · [`quote-source.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/lib/quote-source.ts) · [`swap.test.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/lib/demo/swap.test.ts)</sub><br>
<sub>글 · [#188 시세 약관 조사와 배포 중단](https://donghunn-lee-blog.vercel.app/blog/slatekr/188/) · [#188-2 생성기 명세](https://donghunn-lee-blog.vercel.app/blog/slatekr/188-2/) · [PR #1](https://github.com/Donghunn-Lee/slate-kr/pull/1)</sub>

## 품질

- 커밋 전에 `npm run check` 하나로 타입 검사 · ESLint · Prettier 포맷 검사 · Vitest · 프로덕션 빌드를 실행합니다. CI는 `web/`이 바뀐 main push와 PR에서 타입 검사 · ESLint · 포맷 검사 · 테스트를 다시 실행하고, collector가 바뀌면 collector 테스트도 실행합니다.
- 테스트는 순수 함수에 집중하고, 검색창 키보드 탐색 · 부분 실패 배지 · 서버 조회 전 편집 비활성 같은 핵심 상호작용은 Testing Library 컴포넌트 테스트로 검증합니다. 공시 분류 · 가격 통계 · 장 세션 판정 · 차트 데이터 변환 같은 로직은 물론, 헤더 라벨 같은 화면 상태 판정도 컴포넌트 밖 함수로 분리해 테스트합니다. 공시 분류는 제목 191건 픽스처로 회귀를 확인합니다.
- 검색창은 combobox 패턴을 따라 방향키 · Enter · Escape로 탐색할 수 있습니다. 포커스는 링으로 표시하고, 대비가 부족했던 글자색 토큰은 WCAG AA 기준에 맞췄습니다.
- 모바일에서는 하단 탭 바가 내비게이션을 대신합니다.
  <p align="center"><img src="docs/images/stock-detail-mobile.png" width="240" alt="종목 상세 — 모바일, 하단 탭 바"></p>

성능은 PageSpeed Insights lab 측정값이고, 표의 LCP · CLS는 모두 Core Web Vitals의 good 기준(LCP 2.5초 · CLS 0.1 이하) 안입니다(2026년 11월 정규장 중 측정 — 홈 · 지수 16일, 종목 상세 23일. 조합당 6회 중앙값(홈 · 지수의 SEO는 마지막 3회), 실사용자 데이터 없음). 반응성(INP)은 lab에서 잴 수 없어 TBT를 함께 적었습니다. 수치는 가상 시세 기준입니다.

| 페이지            | 기기     | 성능 | 접근성 | 권장사항 | SEO | LCP  | CLS   | TBT  |
| ----------------- | -------- | ---- | ------ | -------- | --- | ---- | ----- | ---- |
| 홈                | 모바일   | 99   | 96     | 100      | 100 | 1.1s | 0.002 | 35ms |
| 홈                | 데스크톱 | 100  | 96     | 100      | 100 | 0.3s | 0.034 | 35ms |
| 종목 상세(005930) | 모바일   | 100  | 100    | 100      | 100 | 0.9s | 0.002 | 10ms |
| 종목 상세(005930) | 데스크톱 | 100  | 100    | 100      | 100 | 0.2s | 0.002 | 0ms  |
| 지수              | 모바일   | 98   | 100    | 100      | 100 | 1.7s | 0.003 | 75ms |
| 지수              | 데스크톱 | 100  | 100    | 100      | 100 | 0.4s | 0.025 | 30ms |

회차에 따라 성능이 모바일 95 ~ 100, 데스크톱 91 ~ 100으로 갈리고, 모바일 LCP는 0.9 ~ 1.7초입니다. 모바일 LCP 요소는 세 페이지 모두 첫 방문 안내 카드입니다. 카드가 hydration 뒤에 그려지며 LCP를 늦추던 것을 서버 HTML에 포함하여 개선했고, 수정 전후 빌드를 번갈아 잰 로컬 측정에서 모바일 성능이 홈 +7 · 종목 상세 +8 · 지수 +3이었습니다. 접근성 96은 캐러셀의 비활성 슬라이드를 디자인 상 흐리게 처리한 영향입니다.

표에 없는 종목 중에는 웹 글꼴이 늦게 도착하면 헤더의 요소가 줄을 넘으면서 CLS가 기준을 넘는 회차가 있었습니다(수정 전 정규장 PageSpeed Insights 6회 중 079550 모바일 3회 0.16 · 347740 데스크톱 2회 0.27). 헤더의 줄 구조를 브레이크포인트로 고정해 글자 폭이 바뀌어도 줄 수가 변하지 않게 했습니다. 로컬에서 글꼴을 2초 늦춰 매번 재현되게 한 조건에서 활성 종목 100개 표본을 포함한 103종목 중 CLS 0.1 초과가 모바일 76 → 0 · 데스크톱 1 → 0이었고, 수정 후 정규장 PageSpeed Insights에서는 같은 두 종목 6회 모두 0.014 이하였습니다.

<sub>코드 · [`classifyDisclosure.test.ts`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/shared/utils/classifyDisclosure.test.ts) · [`StockMetrics.test.tsx`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/entities/stock/StockMetrics.test.tsx) · [`SearchInput.tsx`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/features/search/SearchInput.tsx) · [`BottomTabBar.tsx`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/components/layout/BottomTabBar.tsx)</sub><br>
<sub>글 · [#087 Vitest 도입](https://donghunn-lee-blog.vercel.app/blog/slatekr/087/) · [#196 모바일 LCP 재진단](https://donghunn-lee-blog.vercel.app/blog/slatekr/196/) · [#197 글꼴 교체 CLS](https://donghunn-lee-blog.vercel.app/blog/slatekr/197/)</sub>

## 알려진 한계

**구현 범위 제외**

- AI 요약에 사용자별 호출 제한이 없습니다. Gemini 무료 등급의 호출 한도를 모든 사용자가 공유하므로, 한 사용자가 연속으로 요청하면 다른 사용자도 한도에 걸릴 수 있습니다. 요약은 공시마다 한 번만 생성해 저장하고, 한도를 넘으면 별도 한도를 가진 Gemini 2.5 Flash로 폴백해 영향을 줄였습니다.

**성능 · 코드 부채**

- 모바일 성능 수치는 첫 방문 기준입니다. 첫 방문에서는 안내 카드가 LCP 요소이고, 안내를 닫은 뒤에는 지수 페이지의 LCP 요소가 분봉 응답을 받은 뒤 그려지는 차트 캡션이라 더 늦습니다. PageSpeed Insights는 첫 방문만 재므로 로컬 Lighthouse로 Live를 번갈아 측정했고, 안내를 닫은 상태의 LCP가 지수 페이지는 첫 방문보다 0.7초(17%) 늦었고 홈 · 종목 상세는 0.1초 이내로 같았습니다(캐시 없는 상태, 5회 중앙값).
- 차트 컴포넌트([`PriceChart.tsx`](https://github.com/Donghunn-Lee/slate-kr/blob/v1.3-demo/web/src/entities/chart/PriceChart.tsx))는 순수 로직을 분리한 뒤에도 953줄 단일 클라이언트 컴포넌트입니다. effect · ref 구조 분해는 차트 동작의 회귀를 장중에 검증해야 해서 미뤘습니다.

**데이터**

- 가격 · 지수 · 순위는 생성기가 만든 값이라, 가격으로 계산하는 지표(PER · PBR · 시가배당률 · 시가총액)도 실제와 다릅니다. 종목 간 움직임은 시장 팩터 하나만 공유하고(업종 동조 없음), 변동성 등급과 NXT 거래 여부는 종목 규모와 무관하게 정해집니다.

<details><summary>그 밖의 데이터 한계 5건</summary>

- 다우존스는 일봉 종가만 표시합니다. 실시세 소스에서 장중 시세 · 분봉을 받을 수 없던 제약을 생성기도 그대로 따릅니다.
- 일봉은 애프터마켓 체결까지 포함한 20:00 마감 캔들이라, 애프터마켓 거래가 있었던 종목은 정규장 종가 기준 차트와 종가 · 거래량이 다를 수 있습니다. 등락률은 전일 정규장 종가 기준이며, 헤더는 15:30 이후 정규장 종가를 따로 표시합니다.
- 병합 · 분할 · 무상증자로 주식수가 바뀐 종목은 공시 EPS의 기준 주식수가 현재와 달라 PER · EPS · 시가배당률이 어긋날 수 있습니다. 감지되면 "—"와 툴팁 사유를 표시하지만, 변동 폭이 작거나 최근에 생긴 변동은 감지하지 못합니다.
- 재무제표를 원화가 아닌 통화로 공시하는 종목(23개)은 재무 요약 · 핵심 지표 대신 안내를 표시합니다. 환산 없이 외화 금액을 원 단위로 저장하지 않기 위한 조치이고, 새로 발견되는 종목은 weekly 수집이 격리 조건을 전부 통과한 건만 자동으로 처리합니다.
- 12월 결산이 아닌 종목(46개)은 분기 라벨이 회계 기간과 어긋나 PER · EPS가 틀릴 수 있습니다. DART의 보고서 구분이 달력 분기가 아니라 회계 분기 기준이기 때문이며, 원인은 파악했고 수정은 다음 작업입니다.

</details>

## 개발 방식

방향과 범위, 설계안의 채택 여부, 결과 확인은 직접 맡았습니다. 설계안은 Claude와 논의해 정했고, 조사와 코드 생성은 Claude Code에 위임했습니다. 작업 세션 하나가 아래 루프 한 사이클이고, `[CC]`가 위임 구간입니다.

```
로드맵
  → 세션 계획: 이번 범위와 멈출 지점
    → [CC] 조사: 현 코드와 제약을 묻는 프롬프트 → 보고
      → 방향 결정: 보고를 근거로
        → [CC] 구현: 구현 프롬프트 → 코드 + 검사(tsc · ESLint · Prettier · build · Vitest)
          → 보고 확인 · 커밋: 지시와 다른 부분은 이유를 받고 채택 여부 기록
            → 개발 일지 · 블로그
              → 로드맵 갱신 ↺
```

프로젝트 지침(CLAUDE.md)에 아키텍처 원칙 · 컨벤션 · 금지 사항을 고정하고, Claude Code가 작업할 때 따르는 기준으로 사용했습니다.

작업 세션 196회 · 커밋 944 · Vitest 케이스 1,235(2026-11-17 기준). 작업 세션마다 같은 번호로 [블로그 시리즈](https://donghunn-lee-blog.vercel.app/blog/slatekr/)에 글을 썼고, 각 결정의 배경과 실측 결과는 해당 편에 정리했습니다.

## 회고

결정이나 측정의 전제가 실제와 달라 판단을 되돌린 일이 있었습니다. 지금은 아래 두 가지를 기준으로 삼습니다.

- 도구와 데이터 소스는 고르기 전에 적용 조건을 확인합니다. 종목 상세 탭은 탭을 오가도 상태가 유지된다는 점을 보고 Parallel Routes로 만들었습니다. 그런데 이 효과는 이동과 무관한 다른 슬롯에만 해당해서, 슬롯 하나 안에서 탭을 바꾸는 구조에서는 펼쳐 둔 공시 요약과 필터가 사라졌습니다. 남은 근거도 모두 라우트 분리만으로 되는 것이어서 5일 만에 nested layout으로 되돌렸습니다. 일봉 소스 pykrx는 거래소 공표가 다음 날 아침이라 당일 적재가 불가능해 KIS로 옮겼습니다. 시세 데이터의 재배포 조건도 배포 뒤에야 확인해서, 가격 계열 전체를 생성기로 바꿨습니다([6번](#6-가상-시세-생성기)). ([#045](https://donghunn-lee-blog.vercel.app/blog/slatekr/045/) · [#098](https://donghunn-lee-blog.vercel.app/blog/slatekr/098/))
- 측정값이 회차마다 갈리면 가설로 한쪽을 고르지 않고, 로컬에서 재현해 원인을 가립니다. 지수 페이지 모바일 CLS가 PageSpeed Insights에서 0.001과 0.439로 갈렸습니다. 높이가 안 맞는 문제라면 매번 같은 값이 나와야 하므로 가끔 생기는 스크롤 이동을 의심했고, 좋은 쪽을 본래 값으로 봤습니다. 그런데 로컬에서 layout shift를 전부 합산하자 매번 0.516이었고, 스크롤 이동을 없애도 값이 같았습니다. 원인은 스켈레톤과 실제 값의 크기 · display 차이였고, 크기만 맞추면 0.06, 둘 다 맞추면 0.001이었습니다. 이후 스켈레톤은 실제 값과 크기 · display를 함께 맞추고, 종목 상세에도 같은 기준을 적용했습니다. ([#185](https://donghunn-lee-blog.vercel.app/blog/slatekr/185/) · [#186](https://donghunn-lee-blog.vercel.app/blog/slatekr/186/))

## 로컬 실행

<details><summary>테스트 · 실행 명령</summary>

테스트와 타입 검사만 돌릴 때는 외부 키가 필요 없습니다. Vitest 설정이 더미 `DATABASE_URL`을 주입하므로 DB 연결 없이 통과합니다.

```bash
cd web
npm install
npm run typecheck && npm run lint && npm run format:check && npm run test:run   # tsc --noEmit · ESLint · Prettier · Vitest
cd ../collector
pip install -r requirements.txt
python -m unittest discover -s tests                                            # collector 단위 테스트
```

앱 실행은 `.env.example`을 `.env.local`로 복사해 DART · Gemini API 키와 Neon `DATABASE_URL`을 채운 뒤 `npm run dev`입니다. 가격은 생성기가 계산하지만 종목 목록 · 재무는 `collector/` 스크립트로 적재해야 하므로, 동작 확인은 [Live](https://slate-kr.vercel.app)를 권장합니다.

</details>

## Author

- 이동훈 (Donghunn Lee) · Frontend Developer
- GitHub: https://github.com/Donghunn-Lee
- Email: [dh82680@gmail.com](mailto:dh82680@gmail.com)

## Credits · License

- 코드는 [MIT](LICENSE)입니다.
- 가격 · 지수 · 순위는 가상 데이터이고, 재무 · 공시는 DART 데이터입니다. 출처와 갱신 주기는 [`/credits`](https://slate-kr.vercel.app/credits)에 있습니다.
