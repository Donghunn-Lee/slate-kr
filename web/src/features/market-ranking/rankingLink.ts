import type { MarketRankingItem } from "@/shared/types/ranking";

// stocks 미등록 종목의 상세 페이지는 404 다. 순위 항목은 fetchRanking 이 stocks 종목으로만 만들고
// market 을 채우므로 링크를 막는 분기는 방어용이다.
// market 부재가 미등록을 뜻하는 건 매핑 조회가 성공했을 때뿐 — 조회 실패면 근거가 없으므로 링크를 유지한다.
export const isRankingRowLinkable = (
  item: Pick<MarketRankingItem, "market">,
  marketResolved: boolean
): boolean => !marketResolved || item.market !== undefined;
