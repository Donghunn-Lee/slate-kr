import { StockPanel } from "./StockPanel";

// 실제 헤더(StockHeader · StockHeaderLivePrice)와 같은 행 · 간격 · 텍스트 토큰으로 높이를 맞춘다.
// 종목명 행(sm 미만 세 줄, sm ~ lg 두 줄, lg 이상 한 줄), 가격 행 라벨(sm 미만 둘째 줄), 통계 행(sm 미만 기준일
// 둘째 줄)은 실제 헤더도 줄 구조를 고정해 같은 구조로 그린다. 가격 · 등락은 내용 길이에 따라 감기므로 가장 흔한
// 모양(NXT 토글이 있는 정상 종목, 005930)이 좁은 모바일(360~430폭)에서 그리는 대로 한 줄로 둔다.
// 토글이 없거나 종목명 · 가격 · 등락이 더 감기는 종목은 교체 때 높이가 바뀐다. 헤더 구성이 바뀌면 다시 잰다.
// 정규장 종가 줄은 헤더가 그 줄을 그리는 시간대에만 자리를 잡는다 — 종목 경로는 요청마다 서버에서 그려 fallback 도
// 요청 시각을 알고, layout 이 헤더와 같은 판정(isRegularCloseWindow)으로 정해 넘긴다. 클라이언트 라우터가 미리
// 받아 둔 fallback 은 몇 분 묵을 수 있어 15:30 · 08:00 경계 직후에는 교체 때 한 줄 어긋날 수 있다.
type HeaderSkeletonProps = { showRegularClose: boolean };

export const HeaderSkeleton = ({ showRegularClose }: HeaderSkeletonProps) => (
  <StockPanel noBorder className="animate-pulse">
    <div className="flex items-start justify-between gap-2">
      <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center">
        <div className="h-lh w-32 rounded bg-muted text-headline" />
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:flex-nowrap">
          {["w-12", "w-10"].map((w) => (
            <div key={w} className="rounded bg-muted py-0.5 text-caption">
              <div className={`h-lh ${w}`} />
            </div>
          ))}
          <div className="flex basis-full sm:basis-auto">
            <div className="rounded bg-muted py-0.5 text-caption">
              <div className="h-lh w-20" />
            </div>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <div className="h-8 w-9 rounded-md bg-muted" />
        <div className="h-8 w-9 rounded-md bg-muted sm:w-24" />
      </div>
    </div>
    <div className="mt-4">
      {/* 토글 줄 높이는 상자(h-6)가 아니라 글자 기준선 정렬로 정해진다 — 글자를 넣어 같은 기준선을 만든다. */}
      <div className="mb-1.5">
        <div className="inline-flex h-6 w-23 items-center rounded-md bg-muted text-caption sm:h-7">
          {" "}
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
        <div className="h-lh w-36 rounded bg-muted text-display" />
        <div className="mb-1 h-lh w-28 rounded bg-muted text-value" />
        <div className="mt-1 basis-full sm:mt-0 sm:mb-1.5 sm:basis-auto">
          <div className="h-lh w-24 rounded bg-muted text-body-sm" />
        </div>
      </div>
      {showRegularClose && <div className="h-lh w-48 rounded bg-muted text-body-sm sm:mt-2" />}
      <div className="mt-3 flex flex-wrap gap-x-4 text-body">
        <div className="h-lh w-24 rounded bg-muted" />
        <div className="h-lh w-28 rounded bg-muted" />
        <div className="basis-full sm:basis-auto">
          <div className="h-lh w-24 rounded bg-muted" />
        </div>
      </div>
    </div>
  </StockPanel>
);

// 실제 StockMetrics 와 항목 수 · grid · 텍스트 토큰을 같게 둬 브레이크포인트마다 자연 높이가 같아진다.
export const MetricsSkeleton = () => (
  <StockPanel variant="peach" className="animate-pulse">
    <div className="mb-4 flex items-center justify-between">
      <div className="h-lh w-24 rounded bg-muted text-body" />
      <div className="size-4 rounded bg-muted" />
    </div>
    <div className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="space-y-1">
          <div className="h-lh w-10 rounded bg-muted text-caption" />
          <div className="h-lh w-16 rounded bg-muted text-value" />
        </div>
      ))}
    </div>
  </StockPanel>
);

// 오버뷰 mini 차트용. 상세 chart 탭 페이지는 ChartTabsSkeleton 사용.
export const ChartSkeleton = () => (
  <StockPanel variant="lavender" className="animate-pulse">
    <div className="mb-3 h-5 w-24 rounded bg-muted" />
    {/* eslint-disable-next-line better-tailwindcss/enforce-canonical-classes -- 차트 높이 JS 상수(px)와 짝이라 rem 으로 바꾸지 않는다 */}
    <div className="h-[210px] w-full rounded bg-muted sm:h-[340px]" />
  </StockPanel>
);

export const ChartTabsSkeleton = () => (
  // eslint-disable-next-line better-tailwindcss/enforce-canonical-classes -- 차트 높이 JS 상수(px)와 짝이라 rem 으로 바꾸지 않는다
  <div className="h-[400px] w-full animate-pulse rounded-xl border bg-elevated sm:h-[498px]" />
);

type FinancialsSkeletonProps = { compact?: boolean };

// compact=true: 오버뷰 축약 6행 + amber panel. compact=false: 페이지 풀 14행 + wrapper 없음.
export const FinancialsSkeleton = ({ compact = false }: FinancialsSkeletonProps = {}) => {
  const rows = compact ? 6 : 14;
  const periodCols = compact ? 2 : 5;

  const inner = (
    <div className="animate-pulse">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <div className="h-5 w-24 rounded bg-muted" />
        {compact && <div className="h-4 w-16 rounded bg-muted" />}
      </div>
      <div className="mb-3 flex justify-end">
        <div className="h-8 w-28 rounded bg-muted" />
      </div>
      <div className={`${compact ? "mb-2" : "mb-3"} h-3.5 w-40 rounded bg-muted`} />
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th className={`${compact ? "pb-1 pr-3" : "pb-2 px-3 sm:px-4"} text-left`}>
              <div className="h-3.5 w-8 rounded bg-muted" />
            </th>
            {Array.from({ length: periodCols }).map((_, i) => (
              <th key={i} className={`${compact ? "pb-1 pl-3" : "pb-2 pl-3 sm:pl-4"} text-right`}>
                <div className="ml-auto h-3.5 w-12 rounded bg-muted" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i} className="border-b last:border-0">
              <td className={`${compact ? "py-1.5 pr-3" : "py-2 px-3 sm:py-3 sm:px-4"}`}>
                <div className="h-4 w-20 rounded bg-muted" />
              </td>
              {Array.from({ length: periodCols }).map((_, j) => (
                <td key={j} className={`${compact ? "py-1.5 pl-3" : "py-2 pl-3 sm:py-3 sm:pl-4"}`}>
                  <div className="ml-auto h-4 w-14 rounded bg-muted" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return compact ? <StockPanel variant="amber">{inner}</StockPanel> : inner;
};

export const DisclosuresSkeleton = () => (
  <StockPanel variant="sky" className="animate-pulse">
    <div className="mb-3 flex items-center justify-between gap-2">
      <div className="h-5 w-20 rounded bg-muted" />
      <div className="h-4 w-16 rounded bg-muted" />
    </div>
    <ul>
      {Array.from({ length: 5 }).map((_, i) => (
        <li key={i} className="-mx-6 border-b border-sky-border px-6 py-2 last:border-0">
          <div className="flex items-start justify-between gap-2">
            <div className="h-4 w-3/4 rounded bg-muted" />
            <div className="h-4 w-16 shrink-0 rounded bg-muted" />
          </div>
        </li>
      ))}
    </ul>
  </StockPanel>
);

export const PriceStatsSkeleton = () => (
  <StockPanel variant="sage" className="animate-pulse">
    <div className="mb-3 h-5 w-20 rounded bg-muted" />
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="flex items-baseline gap-2">
          <div className="h-3.5 w-16 rounded bg-muted" />
          <div className="h-6 w-24 rounded bg-muted" />
        </div>
        <div className="space-y-1.5">
          <div className="py-1.5">
            <div className="h-1.5 rounded-full bg-sage-border" />
          </div>
          <div className="flex justify-between">
            <div className="h-3.5 w-16 rounded bg-muted" />
            <div className="h-3.5 w-16 rounded bg-muted" />
          </div>
        </div>
      </div>
      <div>
        <div className="mb-2 h-3.5 w-20 rounded bg-muted" />
        <div className="grid grid-cols-3 gap-2 text-center">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-1">
              <div className="mx-auto h-3.5 w-8 rounded bg-muted" />
              <div className="mx-auto h-5 w-14 rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>
    </div>
  </StockPanel>
);
