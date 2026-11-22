import {
  isKrxActiveSession,
  type GlobalOverseasSession,
  type KrxSession,
  type OverseasIndexSessionState,
} from "@/shared/utils/market";

// 마감 후 확정 프린트가 도달할 때까지 짧은 TTL 을 유지할 창의 폭(분).
// 국내 15분 = KRX 지수 15:30~45 정산 프린트. 해외 45분 = 15분 지연 피드 + 마감 후
// 지연 프린트 실측 여유. 창을 지나면 3600s.
export const KRX_INDEX_SETTLE_WINDOW_MIN = 15;
export const OVERSEAS_INDEX_SETTLE_WINDOW_MIN = 45;

const withinSettleWindow = (minutesSinceClose: number | null, windowMin: number): boolean =>
  minutesSinceClose !== null && minutesSinceClose < windowMin;

// 지수 route TTL. session·tradingDate 를 cache key 축으로 넣어
// 세션·일 경계에서 자동 miss 를 보장한 다음, TTL 은 최소한만 남긴다.
// regular 60s = 클라 폴링(60s) 과 정렬. 그 외 세션은 3600s — 클라의 느린 폴링(120s)은 캐시 히트로 받는다.
// 예외: 정규장 마감 직후 정산 창(마감 +15분 이내) 은 60s — 확정 프린트가 캐시로 굳는 것 방지.
// stock-intraday 는 활성 세션(after/pre) 폴링을 유지하는 별 정책이라
// 여기 편입하지 않는다 — 각 route 소유.
export const krxIndexRevalidate = (
  session: KrxSession,
  minutesSinceClose: number | null
): number => {
  if (session === "regular") return 60;
  return withinSettleWindow(minutesSinceClose, KRX_INDEX_SETTLE_WINDOW_MIN) ? 60 : 3600;
};

// 순위 route TTL. 지수와 달리 순위는 KRX 애프터마켓(after)·NXT 프리마켓(pre) 에도 체결이
// 흐르므로 활성 세션 술어를 그대로 TTL 축으로 쓴다 — 클라 폴링(useMarketRanking) 과
// 같은 술어라 60s 가 폴링 주기와 정렬된다. 그 외 세션은 폴링 없음 → 3600s.
export const krxRankingRevalidate = (session: KrxSession): number =>
  isKrxActiveSession(session) ? 60 : 3600;

// 해외 지수 intraday. regular 120s = 클라 폴링(120s) 과 정렬 — 아시아 3종 · DAX 는 ~15분 지연 피드라 국내 60s 보다 완만하게 둔다.
// closed 는 기본 3600s. 예외: 마감 후 정산 창(마감 +45분, 15분 지연 + 마감 후 프린트
// 실측 여유) 은 60s — 확정 프린트가 캐시로 굳는 것 방지.
// session 축은 코드별 거래소 세션 (`getOverseasIndexSessionState`) — US 3종·아시아 3종·DAX 모두 동일 정책.
export const overseasIntradayRevalidate = (
  session: OverseasIndexSessionState,
  minutesSinceClose: number | null
): number => {
  if (session === "regular") return 120;
  return withinSettleWindow(minutesSinceClose, OVERSEAS_INDEX_SETTLE_WINDOW_MIN) ? 60 : 3600;
};

// 해외 지수 quote TTL. active 60s = 클라 폴링(60s) 과 정렬. idle(US 마감 +45분 ~ KST 09:00)
// 은 3600s — 클라의 느린 폴링(120s)은 캐시 히트로 받는다. US 마감 직후 정산 창
// (+45분) 은 idle 시작 전이라 active 60s 로 커버된다.
export const globalOverseasQuoteRevalidate = (session: GlobalOverseasSession): number =>
  session === "active" ? 60 : 3600;
