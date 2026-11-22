// 거래일 캘린더 도메인 모델. 시장 문자열은 KRX/US/JP/HK/CN 5개.
// DE(XETRA)는 캘린더 대상 아님 — 정적 캘린더로만 다룬다.
export type TradingMarket = "KRX" | "US" | "JP" | "HK" | "CN";

// 시장별 "YYYY-MM-DD" → is_open 매핑. 행 없음 = 미조회 → 정적 폴백 진입 신호.
// 서버(layout) → 클라(Providers) props로 직렬화되므로 plain object로 둔다.
export type MarketCalendar = Readonly<
  Partial<Record<TradingMarket, Readonly<Record<string, boolean>>>>
>;
