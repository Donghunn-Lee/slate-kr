import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import type {
  CompanyProfile,
  RegularClose,
  StockSummary,
  StockPriceSnapshot,
} from "@/shared/types/stock";
import type { MarketActionStatus } from "@/shared/types/quote";
import { getDailyPrices, getLatestKstDate, getRegularClose } from "@/lib/prices";
import { getCorpCode, getShares } from "@/lib/stocks";
import { getCompanyProfile } from "@/lib/dart";
import { fetchStockMarketAction } from "@/lib/quote-source";
import { fetchNxEligible } from "@/lib/quote-snapshots";
import { WatchlistButton } from "@/features/watchlist/WatchlistButton";
import { MemoButton } from "@/features/memo/MemoButton";
import { StockPanel } from "./StockPanel";
import { StockHeaderLivePrice } from "./StockHeaderLivePrice";
import { MarketActionBadge } from "./MarketActionBadge";

type StockHeaderProps = {
  ticker: string;
  stock: StockSummary;
};

type MarketActionSlotProps = {
  status: Promise<MarketActionStatus | null>;
};

// 시장조치 배지는 별도 조회라 헤더와 따로 스트리밍한다 — 헤더 표시가 그 조회를 기다리지 않는다.
const MarketActionSlot = async ({ status }: MarketActionSlotProps) => {
  const resolved = await status;
  return resolved ? <MarketActionBadge status={resolved} /> : null;
};

// 종목명 행은 글자 폭과 무관하게 줄 구조를 고정한다 — 자연 줄바꿈에 맡기면 웹 글꼴이 늦게 도착해 글자 폭이 줄 때
// 배지가 윗줄로 올라가며 layout shift 가 난다. sm 미만은 종목명 / 코드 · 시장 / 업종 이하 세 줄, sm ~ lg 는
// 종목명 · 배지 두 줄, lg 이상은 한 줄이다. sm 미만에서 업종을 따로 내리는 건 코드 · 시장과 한 줄이면 좁은 폭에서
// 업종명이 대부분 잘려서다. 배지 줄은 sm 이상에서 감기지 않는다 — 폭이 모자라면 업종 배지가 말줄임으로 먼저 줄고,
// 그래도 모자랄 때만 종목명이 감긴다. HeaderSkeleton 이 같은 구조다.
export const StockHeader = async ({ ticker, stock }: StockHeaderProps) => {
  // 헤더 진입 시 바로 시작해 promise 로 넘긴다 — 슬롯 안에서 시작하면 아래 DB·DART 대기 뒤로 밀린다.
  // 실패는 조용히 null — 배지 미표시로 폴백. 헤더 자체 렌더는 막지 않는다.
  const marketAction = fetchStockMarketAction(ticker).catch(() => null);

  // 조회별 실패를 격리한다 — 실패한 요소만 빠진다(Promise.all 이면 하나의 실패가 전체를 reject).
  const [pricesResult, profileResult, nxResult, kstDateResult, sharesResult, regularCloseResult] =
    await Promise.allSettled([
      getDailyPrices(ticker, 2),
      (async () => {
        const corpCode = await getCorpCode(ticker);
        return corpCode ? getCompanyProfile(corpCode) : null;
      })(),
      fetchNxEligible(ticker),
      getLatestKstDate(ticker),
      // stocks 행은 layout 의 getStockByTicker 와 요청 캐시를 공유 — 추가 쿼리 없음.
      getShares(ticker),
      // 저장 행 날짜의 정규장 종가 — 날짜 조회는 위 getLatestKstDate 와 요청 캐시를 공유한다.
      (async () => {
        const date = await getLatestKstDate(ticker);
        return date ? getRegularClose(ticker, date) : null;
      })(),
    ]);

  const hasError = pricesResult.status === "rejected";
  const prices: StockPriceSnapshot[] =
    pricesResult.status === "fulfilled" ? pricesResult.value : [];
  const profile: CompanyProfile | null =
    profileResult.status === "fulfilled" ? profileResult.value : null;
  // null 은 "판정 불가" — 토글 미노출로 폴백된다. 예외도 동일 처리.
  const nxEligible: boolean | null = nxResult.status === "fulfilled" ? nxResult.value : null;
  // SELECT to_char 로 문자열 수신하는 최신 거래일. 환경 TZ 와 무관하게 저장 일자 그대로.
  const initialKstDate: string | null =
    kstDateResult.status === "fulfilled" ? kstDateResult.value : null;
  // null 은 시가총액 "-" 폴백. 실패도 동일 처리.
  const shares: number | null = sharesResult.status === "fulfilled" ? sharesResult.value : null;
  // null 은 정규장 종가 줄을 비운다. 실패도 동일 처리.
  const initialRegularClose: RegularClose | null =
    regularCloseResult.status === "fulfilled" ? regularCloseResult.value : null;

  const latest = prices[0] ?? null;
  const prev = prices[1] ?? null;

  // 등락 기준은 기준가(basePrice). 없는 행은 직전 거래일 종가로 폴백.
  const basis = latest ? (latest.basePrice ?? prev?.close ?? null) : null;
  const initialChange = latest && basis !== null ? latest.close - basis : null;
  const initialChangeRate =
    latest && basis !== null && basis !== 0 ? ((latest.close - basis) / basis) * 100 : null;

  if (hasError || !latest) {
    return (
      <StockPanel noBorder>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center">
            <h1 className="text-headline font-bold">{stock.name}</h1>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:flex-nowrap lg:flex-1">
              <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-caption text-muted-foreground">
                {ticker}
              </span>
              <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-caption text-muted-foreground">
                {stock.market}
              </span>
              <div className="flex min-w-0 basis-full items-center gap-2 sm:basis-auto">
                {profile?.sectorName && (
                  <span
                    title={profile.sectorName}
                    className="min-w-0 truncate rounded bg-muted px-2 py-0.5 text-caption text-muted-foreground"
                  >
                    {profile.sectorName}
                  </span>
                )}
                <Suspense fallback={null}>
                  <MarketActionSlot status={marketAction} />
                </Suspense>
                {profile?.homepageUrl && (
                  <a
                    href={profile.homepageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="홈페이지 새 창에서 열기"
                    className="inline-flex shrink-0 items-center text-muted-foreground hover:text-foreground"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <MemoButton ticker={ticker} name={stock.name} market={stock.market} />
            <WatchlistButton ticker={ticker} name={stock.name} market={stock.market} />
          </div>
        </div>
        <p className="mt-3 text-body text-muted-foreground">
          {hasError ? "가격 데이터를 불러오지 못했습니다" : "가격 데이터 없음"}
        </p>
      </StockPanel>
    );
  }

  return (
    <StockPanel noBorder>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center">
          <h1 className="text-headline font-bold">{stock.name}</h1>
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:flex-nowrap lg:flex-1">
            <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-caption font-mono text-muted-foreground">
              {ticker}
            </span>
            <span className="shrink-0 rounded bg-secondary px-2 py-0.5 text-caption text-secondary-foreground">
              {stock.market}
            </span>
            <div className="flex min-w-0 basis-full items-center gap-2 sm:basis-auto">
              {profile?.sectorName && (
                <span
                  title={profile.sectorName}
                  className="min-w-0 truncate rounded bg-muted px-2 py-0.5 text-caption text-muted-foreground"
                >
                  {profile.sectorName}
                </span>
              )}
              <Suspense fallback={null}>
                <MarketActionSlot status={marketAction} />
              </Suspense>
              {profile?.homepageUrl && (
                <a
                  href={profile.homepageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="홈페이지 새 창에서 열기"
                  className="inline-flex shrink-0 items-center text-muted-foreground hover:text-foreground"
                >
                  <ExternalLink className="size-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <MemoButton ticker={ticker} name={stock.name} market={stock.market} />
          <WatchlistButton ticker={ticker} name={stock.name} market={stock.market} />
        </div>
      </div>

      <StockHeaderLivePrice
        ticker={ticker}
        initialPrice={latest.close}
        initialChange={initialChange}
        initialChangeRate={initialChangeRate}
        initialDate={initialKstDate}
        initialVolume={latest.volume}
        initialRegularClose={initialRegularClose}
        shares={shares}
        nxEligible={nxEligible}
      />
    </StockPanel>
  );
};
