"use client";

import { format } from "date-fns";
import { useState } from "react";
import { useStockQuote } from "@/features/stock-quote/useStockQuote";
import { PriceChange } from "@/shared/components/PriceChange";
import { StatusBadge } from "@/shared/components/StatusBadge";
import { useMarketCalendar } from "@/shared/contexts/MarketCalendarContext";
import { useMounted } from "@/shared/hooks/useMounted";
import type { QuoteMarket } from "@/shared/utils/market";
import {
  getKrxLastCloseDate,
  getKrxSessionState,
  getKstDateAndMinutes,
  initialQuoteMarket,
  isKrxAfterMarketOpen,
  isKrxOpeningWindow,
} from "@/shared/utils/market";
import { priceToneClass } from "@/shared/utils/priceTone";
import { formatMarketCap, formatPrice, formatVolume } from "@/shared/format";
import type { RegularClose } from "@/shared/types/stock";
import { cn } from "@/lib/utils";
import { PriceCountUp } from "./PriceCountUp";
import {
  computeHeaderLabel,
  isClosedLikeMiss,
  isPreMarketReset,
  isRegularCloseWindow,
} from "./stockHeaderLabel";
import { computeHeaderStats, type HeaderStats } from "./stockHeaderStats";

type StockHeaderLivePriceProps = {
  ticker: string;
  initialPrice: number;
  initialChange: number | null;
  initialChangeRate: number | null;
  // SSR 최신 일봉 date ('YYYY-MM-DD', KST 축). KRX 탭 비-regular 라벨 산출.
  initialDate: string | null;
  // SSR 최신 일봉 volume. 통계 행의 저장 행 폴백.
  initialVolume: number;
  // initialDate 의 정규장(15:30) 종가. 정규장 종가 줄의 저장 행 값. null 이면 줄이 빈다.
  initialRegularClose: RegularClose | null;
  // stocks.shares(상장주식수). 시가총액 = 표시 현재가 × shares. null 이면 "-".
  shares: number | null;
  // NXT 취급 여부. true 일 때만 KRX/NXT 토글 노출 · market 파라미터 부착.
  nxEligible: boolean | null;
};

const MARKET_BUTTONS: { value: QuoteMarket; label: string }[] = [
  { value: "krx", label: "KRX" },
  { value: "nxt", label: "NXT" },
];

export const StockHeaderLivePrice = ({
  ticker,
  initialPrice,
  initialChange,
  initialChangeRate,
  initialDate,
  initialVolume,
  initialRegularClose,
  shares,
  nxEligible,
}: StockHeaderLivePriceProps) => {
  const calendar = useMarketCalendar();
  const showToggle = nxEligible === true;

  const now = new Date();
  const clientSession = getKrxSessionState(now, calendar);
  const lastCloseDate = getKrxLastCloseDate(now, calendar);

  // 마운트 시 클라 세션 1회로 기본 탭 결정 — 이후 세션 전환에도 사용자 선택 유지.
  // 토글 없는 종목은 KRX 축이 사실이라 "krx" 고정 — closeDate·카운트업 key 가 market 을
  // showToggle 게이트 없이 읽는다.
  const [market, setMarket] = useState<QuoteMarket>(
    () => initialQuoteMarket(nxEligible, now, calendar) ?? "krx"
  );

  const marketArg: QuoteMarket | undefined = showToggle ? market : undefined;
  // KRX 탭 라이브 창 = regular + after. after 는 KRX 애프터마켓(16:00~) 체결이 J 로 흐른다.
  const isKrxOffRegular =
    showToggle && market === "krx" && clientSession !== "regular" && clientSession !== "after";
  // EOD 미적재 창(15:30 통과 후 20:10 EOD 반영 전): initialDate 가 lastCloseDate 보다
  // 뒤처지면 KRX 확정 종가 1회 조회로 라벨/값을 격상.
  const isKrxDelayWindow = isKrxOffRegular && initialDate !== null && initialDate < lastCloseDate;
  // 지연 창엔 fetch 를 살려두고 폴링만 정지 (subscribeOnly).
  const queryEnabled = !isKrxOffRegular || isKrxDelayWindow;

  const {
    data: sharedData,
    dataUpdatedAt: sharedUpdatedAt,
    errorUpdatedAt: sharedErrorUpdatedAt,
  } = useStockQuote(ticker, {
    market: marketArg,
    enabled: queryEnabled,
    // subscribeOnly 는 setInterval 만 끄고 useQuery 초기 fetch 1회는 그대로 발생.
    subscribeOnly: isKrxDelayWindow,
    // 15:30 통과로 lastCloseDate 가 오늘로 바뀌면 확정 종가 재조회 1회.
    closeDate: market === "krx" ? lastCloseDate : undefined,
  });
  // 캐시 항목을 차트 구독과 공유하므로, 조회가 꺼진 동안엔 차트가 채운 응답을 읽지 않는다 —
  // 꺼진 헤더는 응답 없음 축(SSR 값·clientSession)으로만 표시해야 차트의 실패가 "일시 지연"
  // 배지로, 차트가 받아 둔 지난 세션이 개장 전 창 리셋 판정으로 새지 않는다.
  // hydration 렌더도 응답 없음 축으로 그린다 — 차트 경계가 먼저 hydrate 돼 받아 둔 응답을 읽으면
  // 서버 HTML(응답 없음 분기)과 어긋난다. 클라 내비게이션 마운트는 첫 렌더부터 캐시를 읽는다.
  const mounted = useMounted();
  const readsQuote = queryEnabled && mounted;
  const data = readsQuote ? sharedData : undefined;
  const dataUpdatedAt = readsQuote ? sharedUpdatedAt : 0;
  // 전송 실패(차단·5xx) = 마지막으로 끝난 조회가 실패. isError 를 쓰지 않는 이유: 응답 없이
  // 실패한 쿼리는 refetch 가 시작되면 status 가 pending 으로 돌아가 isError 가 풀린다 — 폴링마다
  // 스켈레톤이 깜빡인다. 직전 정상 응답이 있으면 TanStack 이 data 를 남기므로 배지만 얹힌다.
  const isTransportFailed = readsQuote && sharedErrorUpdatedAt > sharedUpdatedAt;

  const live = data?.quote ?? null;
  // 응답 없는 전송 실패는 200 failed 응답과 같은 입력(session 있음 · live null · failed)으로
  // 수렴 — route 도 catch 에서 시세 조회와 무관한 KST 시계 세션을 싣는다.
  const session = data?.session ?? (isTransportFailed ? clientSession : undefined);
  const updatedAtText = dataUpdatedAt ? format(new Date(dataUpdatedAt), "HH:mm:ss") : "";

  // quote:null 이 정상 empty(NXT 미지원 등) 인지 조회·전송 실패인지 구분하는 신호.
  // 세션 라벨은 유지한 채 "일시 지연" 배지만 얹기 위한 축.
  const isFailedQuote = (data?.failed ?? false) || isTransportFailed;

  // 토글이 없는 종목은 KRX 축이 사실이므로 "krx" 고정 — computeHeaderLabel 처럼 미지정
  // (undefined) 을 그대로 넘기면 비NXT 종목이 NXT 보존 예외로 수렴한다.
  // 개장 전 창의 KRX 탭은 쿼리가 꺼져 session 이 undefined 라 서버 세션 축 술어에 닿지
  // 않는다. 응답이 없을 때만 clientSession 으로 대체 — 응답이 있으면 서버 세션이 정본이라
  // isClosedLikeMiss 와의 상호배타(같은 세션 축)가 그대로 유지된다.
  const preReset = isPreMarketReset(
    session ?? clientSession,
    showToggle ? market : "krx",
    now,
    calendar
  );
  const closedLike = isClosedLikeMiss(session, live, isFailedQuote);

  // 지연 창 fetch 성공 시 표시 가격·라벨 날짜·labelSession 세 축을 함께 격상. 실패(live=null)
  // 는 아래 forceInitial 로 자연 폴백 → "전일 종가" 라벨 유지(실패 은폐 금지).
  const showLiveKrxClose = isKrxDelayWindow && live !== null;
  const forceInitial = isKrxOffRegular && !showLiveKrxClose;

  // 표시 현재가가 따르는 응답 — 강제 initial·개장 전 리셋·마감 폴백이면 null(저장 행 축).
  // 통계 행(거래량·시총·기준일)도 이 한 분기를 따라 현재가와 같은 소스의 값을 그린다.
  const shownQuote = forceInitial || preReset || closedLike ? null : live;
  const displayPrice = shownQuote?.price ?? initialPrice;

  const stats = computeHeaderStats({
    source: shownQuote !== null ? "quote" : "stored",
    quote: shownQuote,
    quoteDate: data?.quoteDate ?? null,
    quoteRegularClose: data?.regularClose ?? null,
    stored: {
      volume: initialVolume,
      close: initialPrice,
      date: initialDate,
      regularClose: initialRegularClose,
    },
    shares,
  });

  // 창 리셋을 forceInitial 보다 앞에 둔다 — 개장 전 창의 KRX 탭은 forceInitial 도 참이라
  // 순서가 뒤면 전일 등락이 그대로 이긴다. forceInitial 은 창 밖 비-regular 구간에서만 남는다.
  const displayChange = preReset
    ? 0
    : forceInitial
      ? initialChange
      : closedLike
        ? initialChange
        : (live?.change ?? initialChange);

  const displayChangeRate = preReset
    ? 0
    : forceInitial
      ? initialChangeRate
      : closedLike
        ? initialChangeRate
        : (live?.changeRate ?? initialChangeRate);

  // 비-regular KRX 강제 케이스는 서버 응답 대신 clientSession 을 라벨에 넘긴다.
  const labelSession = forceInitial ? clientSession : session;
  const openingWindow = isKrxOpeningWindow(labelSession, now, calendar);
  // forceInitial 이면 라벨도 initial 축 — after 폴링 캐시가 20:00 을 넘겨 after_close 로
  // 이월되면 live 가 남아 있지만 값은 initialPrice 라, live 를 그대로 넘기면 EOD 미적재 창에서
  // 라벨만 오늘 마감으로 앞선다.
  const { labelText, timeText } = computeHeaderLabel({
    session: labelSession,
    market: marketArg, // undefined = 미지정 경로 — after 라벨만 16:00 경계를 더 본다.
    live: forceInitial ? null : live,
    // 지연 창 fetch 성공 시 initialDate 를 lastCloseDate 로 격상 → SSR 행 라벨이 마지막 마감일 축.
    initialDate: showLiveKrxClose ? lastCloseDate : initialDate,
    kstToday: lastCloseDate,
    updatedAtText,
    openingWindow,
    krxAfterMarketOpen: isKrxAfterMarketOpen(now, calendar),
    // NXT 탭 15:20·15:40 라벨 경계 — 위 두 창과 같은 클라 시계.
    kstMinutes: getKstDateAndMinutes(now).minutes,
  });
  // 정규장 종가 줄은 라벨과 같은 세션 축을 본다. 응답 전(초기 스켈레톤)엔 clientSession 으로
  // 창을 판정해 응답 뒤와 같은 높이를 미리 잡는다.
  const showRegularClose = isRegularCloseWindow(labelSession ?? clientSession, openingWindow);

  // 초기 로드 스켈레톤 — 토글 미노출 종목·NXT 탭. KRX 탭은 initial 값으로 즉시 표시.
  // 아래 최종 마크업과 행 · 간격 · 텍스트 토큰을 같게 둬 응답이 와도 헤더 높이가 그대로다.
  if (session === undefined && !forceInitial) {
    return (
      <div className="mt-4">
        {showToggle && (
          <div className="mb-1.5">
            <MarketToggleSkeleton />
          </div>
        )}
        <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
          <div className="h-lh w-36 animate-pulse rounded bg-muted text-display" />
          <div className="mb-1 h-lh w-28 animate-pulse rounded bg-muted text-value" />
          <div className="mt-1 basis-full sm:mt-0 sm:mb-1.5 sm:basis-auto">
            <div className="h-lh w-24 animate-pulse rounded bg-muted text-body-sm" />
          </div>
        </div>
        {showRegularClose && (
          <div className="h-lh w-48 animate-pulse rounded bg-muted text-body-sm sm:mt-2" />
        )}
        <StatsRow stats={stats} />
      </div>
    );
  }

  return (
    <div className="mt-4">
      {showToggle && (
        <div className="mb-1.5">
          <MarketToggle value={market} onChange={setMarket} />
        </div>
      )}
      <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
        <span
          className={cn("text-display font-bold tracking-tight", priceToneClass(displayChange))}
        >
          {/* market 을 key 로 부여 → 탭 전환 시 remount 로 카운트업 애니 억제 (소스 전환).
              동일 탭 내 실시간 갱신은 key 유지 → 정상 카운트업. */}
          <PriceCountUp key={market} value={displayPrice} />원
        </span>
        {displayChange !== null && displayChangeRate !== null && (
          <PriceChange
            change={displayChange}
            changeRate={displayChangeRate}
            symbol="sign"
            unit="원"
            size="lg"
            className="mb-1"
          />
        )}
        {/* 라벨은 sm 미만에서 늘 둘째 줄로 끊는다 — 가격 · 등락 옆에 드는지가 글꼴에 따라 갈려, 자연 줄바꿈이면
            글꼴 교체 때 줄 수가 바뀐다. mb-1.5 는 큰 가격 글자와 밑선을 맞추는 값이라 같은 줄에 놓이는 sm 이상에서만
            주고, 둘째 줄에서는 mt-1 로 가격 · 등락과 묶음 사이 간격을 벌린다. */}
        <span className="mt-1 inline-flex basis-full items-center gap-1.5 text-body-sm text-muted-foreground sm:mt-0 sm:mb-1.5 sm:basis-auto">
          {session === "regular" && !isFailedQuote && (
            <span className="inline-block size-1.5 rounded-full bg-live" aria-hidden />
          )}
          <span>{labelText}</span>
          {timeText && <span aria-hidden>·</span>}
          {timeText && <span className="tabular-nums">{timeText}</span>}
          {isFailedQuote && <StatusBadge label="일시 지연" />}
        </span>
      </div>
      {showRegularClose && <RegularCloseRow value={stats.regularClose} />}
      <StatsRow stats={stats} />
    </div>
  );
};

// 정규장 종가 줄 — 다음 거래일 등락 기준가가 되는 값. 값이 없으면(15:30 직후 다음 폴링 전 ·
// 조회 실패) 같은 높이의 빈 줄을 남겨 값이 도착해도 아래 행이 밀리지 않는다.
const RegularCloseRow = ({ value }: { value: RegularClose | null }) => {
  if (value === null) return <div className="h-lh text-body-sm sm:mt-2" />;
  const { price, change, changeRate } = value;
  return (
    <div className="flex items-baseline gap-1.5 whitespace-nowrap text-body-sm sm:mt-2">
      <span className="text-muted-foreground">정규장 종가</span>
      <span className={cn("tabular-nums", priceToneClass(change))}>{formatPrice(price)}</span>
      {change !== null && changeRate !== null && (
        <PriceChange change={change} changeRate={changeRate} symbol="sign" unit="원" size="sm" />
      )}
    </div>
  );
};

// 통계 행 — 스켈레톤 게이트 밖에서도 그린다. SSR·hydration 렌더는 응답을 읽지 않아 저장 행 값으로
// 같은 행이라 레이아웃 이동·hydration 불일치가 없다.
// 기준일은 sm 미만에서 늘 둘째 줄로 끊는다 — 세 항목이 한 줄에 드는지가 글꼴(웹 글꼴 도착 전 대체 글꼴)에 따라
// 갈려, 자연 줄바꿈이면 글꼴 교체 때 줄 수가 바뀐다. HeaderSkeleton 과 같은 구조다.
const StatsRow = ({ stats }: { stats: HeaderStats }) => (
  <div className="mt-3 flex flex-wrap gap-x-4 text-body text-muted-foreground">
    <span>거래량 {formatVolume(stats.volume)}</span>
    <span>시가총액 {formatMarketCap(stats.marketCap)}</span>
    <span className="basis-full sm:basis-auto">기준일 {stats.baseDate ?? "-"}</span>
  </div>
);

// KRX/NXT 세그먼티드 토글 — 헤더 무채색 원칙, flat 스타일.
// 그룹은 상·좌·우 테두리만, 하단은 각 버튼이 담당 → 활성 버튼만 border-b 를 투명으로 두어
// 아래 가격 영역과 이어진 느낌 (폴더 탭 상단부 어감). 비활성은 border-b border-default 로
// 라인 유지. transition 없음.
const TOGGLE_GROUP_CLS =
  "inline-flex h-6 items-stretch overflow-hidden border-t border-x border-default divide-x divide-default sm:h-7";

const toggleButtonCls = (active: boolean) =>
  cn(
    "inline-flex items-center justify-center border-b px-2 text-caption sm:px-2.5",
    active
      ? "border-transparent bg-elevated text-foreground font-medium"
      : "border-default bg-muted text-muted-foreground hover:text-foreground"
  );

const MarketToggle = ({
  value,
  onChange,
}: {
  value: QuoteMarket;
  onChange: (v: QuoteMarket) => void;
}) => (
  // 우하단 연장선 — 폴더 탭 하단 라인이 오른쪽으로 이어진 감. 길이는 토글 자체 폭 근사(w-24/28).
  // border-b 만 있는 얇은 div, 그룹 wrapper 와 같은 h 로 하단 y 좌표 일치.
  <div className="inline-flex items-stretch">
    <div className={TOGGLE_GROUP_CLS} role="group" aria-label="시장 구분">
      {MARKET_BUTTONS.map(({ value: v, label }) => {
        const active = value === v;
        return (
          <button
            key={v}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(v)}
            className={toggleButtonCls(active)}
          >
            {label}
          </button>
        );
      })}
    </div>
    <div aria-hidden className="h-6 w-24 border-b border-default sm:h-7 sm:w-28" />
  </div>
);

// 스켈레톤에서도 토글 자리를 미리 잡아 마운트 시 레이아웃 점프 방지.
// 줄 높이는 상자(h-6)가 아니라 글자 기준선 정렬로 정해진다 — 글자를 넣어 같은 기준선을 만든다.
const MarketToggleSkeleton = () => (
  <div className="inline-flex h-6 w-23 animate-pulse items-center rounded-md bg-muted text-caption sm:h-7">
    {" "}
  </div>
);
