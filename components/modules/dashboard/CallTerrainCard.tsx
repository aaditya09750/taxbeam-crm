"use client";

import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { buildTerrainSurface, cn, formatCurrencyInr, sampleTerrainY, type TerrainSurfaceGeometry } from "@/lib";
import type { CallProviderTrendKey, CallTrendPeriod, DashboardOverviewData } from "@/types";
import { Icon, Tooltip } from "@/components/ui";

interface CallTerrainCardProps {
  callTrendsByPeriod: DashboardOverviewData["callTrendsByPeriod"];
  callTrendsByProvider?: DashboardOverviewData["callTrendsByProvider"];
  connectedCallRate?: number;
  pipelineValueInr?: number;
}

const PERIOD_OPTIONS: CallTrendPeriod[] = ["24h", "7d", "30d"];

const PROVIDER_LABELS: Record<CallProviderTrendKey, string> = {
  ALL: "All Lines",
  ZOOM_PHONE: "Zoom",
  RINGCENTRAL: "RC",
};

const TerrainMeshSvg = memo(function TerrainMeshSvg({
  uid,
  surface,
  animKey,
}: {
  uid: string;
  surface: TerrainSurfaceGeometry;
  animKey: string;
}) {
  return (
    <svg
      key={animKey}
      viewBox="0 0 722 420"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    >
      <defs>
        <linearGradient id={`${uid}-terrain-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D2EE39" stopOpacity="0.12" />
          <stop offset="48%" stopColor="#D2EE39" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#DCF07A" stopOpacity="0.68" />
        </linearGradient>
        <linearGradient id={`${uid}-ridge-stroke`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9BC227" />
          <stop offset="55%" stopColor="#B8D833" />
          <stop offset="100%" stopColor="#D0DE7C" stopOpacity="0.45" />
        </linearGradient>
        <clipPath id={`${uid}-terrain-clip`}>
          <path d={surface.fillPath} />
        </clipPath>
      </defs>

      <path d={surface.fillPath} fill={`url(#${uid}-terrain-fill)`} />
      <g clipPath={`url(#${uid}-terrain-clip)`} fill="none" stroke="#B7CE58" strokeWidth="0.72">
        {surface.horizontalLines.map((d, idx) => (
          <path key={`h-${idx}`} d={d} opacity="0.38" />
        ))}
        {surface.verticalLines.map((d, idx) => (
          <path key={`v-${idx}`} d={d} opacity="0.44" />
        ))}
      </g>

      <path
        d={surface.connectedLinePath}
        fill="none"
        stroke="#7DA632"
        strokeWidth="1.25"
        strokeDasharray="4 4"
        opacity="0.42"
      />

      <path
        d={surface.ridgeLinePath}
        fill="none"
        stroke={`url(#${uid}-ridge-stroke)`}
        strokeWidth="2"
        className="tb-draw-line"
      />
    </svg>
  );
});

export function CallTerrainCard({
  callTrendsByPeriod,
  callTrendsByProvider,
  pipelineValueInr = 0,
}: CallTerrainCardProps) {
  const uid = useId().replace(/:/g, "");
  const [period, setPeriod] = useState<CallTrendPeriod>("7d");
  const [provider, setProvider] = useState<CallProviderTrendKey>("ALL");
  const [isHovered, setIsHovered] = useState(false);
  const [displayX, setDisplayX] = useState<number>(361);

  const targetXRef = useRef<number>(361);
  const currentXRef = useRef<number>(361);
  const rafRef = useRef<number | null>(null);

  const animateTowardTarget = useCallback(() => {
    const tick = () => {
      const diff = targetXRef.current - currentXRef.current;
      if (Math.abs(diff) < 0.35) {
        currentXRef.current = targetXRef.current;
        setDisplayX(targetXRef.current);
        rafRef.current = null;
        return;
      }
      currentXRef.current += diff * 0.28;
      setDisplayX(currentXRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };

    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(tick);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const setTargetHover = useCallback(
    (x: number, snap = false) => {
      targetXRef.current = x;
      if (snap) {
        currentXRef.current = x;
        setDisplayX(x);
        return;
      }
      animateTowardTarget();
    },
    [animateTowardTarget],
  );

  const series = useMemo(() => {
    const providerSeries = callTrendsByProvider?.[provider]?.[period];
    if (providerSeries && providerSeries.length > 0) {
      return providerSeries;
    }
    return callTrendsByPeriod[period] ?? callTrendsByPeriod["7d"] ?? [];
  }, [callTrendsByProvider, callTrendsByPeriod, period, provider]);

  const variant =
    PERIOD_OPTIONS.indexOf(period) * 0.35 + (provider === "ALL" ? 0 : provider === "ZOOM_PHONE" ? 0.55 : 0.95);
  const surface = useMemo(() => buildTerrainSurface(series, variant), [series, variant]);

  const totals = useMemo(() => {
    const calls = series.reduce((acc, s) => acc + s.calls, 0);
    const connected = series.reduce((acc, s) => acc + s.connected, 0);
    const rate = calls > 0 ? Math.round((connected / calls) * 100) : 0;
    const peak = series.reduce(
      (best, cur) => (cur.calls > best.calls ? cur : best),
      series[0] ?? { label: "—", calls: 0, connected: 0 },
    );
    return { calls, connected, rate, peak };
  }, [series]);

  const pointX = displayX;
  const pointY = sampleTerrainY(surface, pointX);

  const activeBucket = useMemo(() => {
    if (surface.bucketPoints.length === 0) {
      return { x: pointX, y: pointY, point: { label: "Now", calls: 0, connected: 0 }, index: 0 };
    }
    let bestIdx = 0;
    let minDist = Math.abs(surface.bucketPoints[0].x - pointX);
    for (let i = 1; i < surface.bucketPoints.length; i++) {
      const dist = Math.abs(surface.bucketPoints[i].x - pointX);
      if (dist < minDist) {
        minDist = dist;
        bestIdx = i;
      }
    }
    return { ...surface.bucketPoints[bestIdx], index: bestIdx };
  }, [surface.bucketPoints, pointX, pointY]);

  const sampled = activeBucket.point;
  const sampledRate = sampled.calls > 0 ? ((sampled.connected / sampled.calls) * 100).toFixed(1) : "0.0";

  const beaconLeftPct = (pointX / 722) * 100;
  const beaconTopPct = (pointY / 420) * 100;
  const placeCardAbove = pointY > 215;
  const tooltipLeftPct = Math.max(3.5, Math.min(54, beaconLeftPct - (pointX > 420 ? 22 : 10)));
  const tooltipTopPct = placeCardAbove ? Math.max(16, beaconTopPct - 40) : Math.min(52, beaconTopPct + 7);

  const nextProvider = () => {
    const order: CallProviderTrendKey[] = ["ALL", "ZOOM_PHONE", "RINGCENTRAL"];
    setProvider(order[(order.indexOf(provider) + 1) % order.length]);
    setIsHovered(false);
  };

  const resolveCanvasX = (clientX: number, rect: DOMRect) =>
    Math.max(14, Math.min(708, ((clientX - rect.left) / rect.width) * 722));

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (surface.bucketPoints.length === 0) return;
    if (e.key === "Escape") {
      setIsHovered(false);
      return;
    }
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const delta = e.key === "ArrowRight" ? 1 : -1;
      const nextIndex = Math.max(0, Math.min(surface.bucketPoints.length - 1, activeBucket.index + delta));
      setIsHovered(true);
      setTargetHover(surface.bucketPoints[nextIndex].x, true);
    }
  };

  return (
    <section
      tabIndex={0}
      aria-label="Call activity and conversion terrain chart"
      onKeyDown={handleKeyDown}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsHovered(false);
        }
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === "touch") return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (e.clientY - rect.top < 58) return;
        setTargetHover(resolveCanvasX(e.clientX, rect), true);
        setIsHovered(true);
      }}
      onPointerMove={(e) => {
        if (e.pointerType === "touch") return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (e.clientY - rect.top < 58 || rect.bottom - e.clientY < 32) {
          setIsHovered(false);
          return;
        }
        const x = resolveCanvasX(e.clientX, rect);
        if (!isHovered) {
          setTargetHover(x, true);
          setIsHovered(true);
        } else {
          setTargetHover(x);
        }
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "touch") return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (e.clientY - rect.top < 58) return;
        setTargetHover(resolveCanvasX(e.clientX, rect), true);
        setIsHovered(true);
      }}
      onPointerLeave={() => setIsHovered(false)}
      className="relative isolate flex min-h-[340px] sm:min-h-[385px] flex-col justify-between overflow-hidden rounded-[26px] sm:rounded-[30px] border border-line/90 bg-surface shadow-[var(--shadow-card)] min-w-0 cursor-crosshair focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-ring"
    >
      <TerrainMeshSvg uid={uid} surface={surface} animKey={`${period}-${provider}-${series.length}`} />

      {/* Dashed Vertical Marker Drop-Line (Hover Only) */}
      <div
        aria-hidden="true"
        style={{
          left: `${beaconLeftPct}%`,
          top: `${beaconTopPct}%`,
          height: `${Math.max(4, 89 - beaconTopPct)}%`,
        }}
        className={cn(
          "pointer-events-none absolute z-10 w-px -translate-x-1/2 border-l border-dashed border-olive-stroke/45 transition-opacity duration-150",
          isHovered ? "opacity-100" : "opacity-0",
        )}
      />

      {/* Circular Glowing Lime Beacon (Hover Only) */}
      <div
        aria-hidden="true"
        style={{ left: `${beaconLeftPct}%`, top: `${beaconTopPct}%` }}
        className={cn(
          "pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-150",
          isHovered ? "opacity-100 scale-100" : "opacity-0 scale-75",
        )}
      >
        <span className="grid size-8 place-items-center rounded-full bg-lime/35">
          <span className="size-4 rounded-full bg-lime border-2 border-surface shadow-xs" />
        </span>
      </div>

      {/* Header Row: Title + Period Dot Pills + Provider Selector */}
      <div
        onPointerMove={(e) => {
          e.stopPropagation();
          setIsHovered(false);
        }}
        className="relative z-30 flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5 cursor-default"
      >
        <div className="min-w-0">
          <h2 className="text-sm sm:text-[15px] font-normal text-ink tracking-tight">Call Activity Pulse</h2>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <span className="size-1.5 rounded-full bg-olive-stroke" />
            <span>
              Connect Rate: <strong className="font-normal text-ink tabular-metrics">{totals.rate}%</strong>
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1" role="group" aria-label="Call trend time window">
            {PERIOD_OPTIONS.map((item) => {
              const active = period === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setPeriod(item);
                    setIsHovered(false);
                  }}
                  className={cn(
                    "inline-flex h-8 sm:h-9 items-center justify-center gap-1.5 rounded-full border px-3 text-xs transition-all",
                    active
                      ? "border-line-strong bg-surface-muted/95 font-medium text-ink shadow-2xs"
                      : "border-transparent text-muted hover:bg-surface-hover hover:text-ink",
                  )}
                >
                  {active && <span className="size-1.5 rounded-full bg-lime border border-olive-stroke" />}
                  <span>{item}</span>
                </button>
              );
            })}
          </div>

          <Tooltip content="Switch calling line (All / Zoom / RingCentral)" side="bottom">
            <button
              type="button"
              onClick={nextProvider}
              className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full border border-line-strong/80 bg-surface-muted/90 px-3 text-xs font-medium text-ink-soft transition-colors hover:border-lime-ring hover:bg-lime-tint"
            >
              <Icon name="phone-call" size={13} className="text-olive-stroke" />
              <span>{PROVIDER_LABELS[provider]}</span>
              <Icon name="chevron-down" size={13} className="text-muted" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Frosted Floating Callout Card (Shown strictly on hover / active focus) */}
      <div
        style={{ left: `${tooltipLeftPct}%`, top: `${tooltipTopPct}%` }}
        className={cn(
          "pointer-events-none absolute z-20 w-[184px] sm:w-[204px] rounded-[20px] border border-line-strong/80 bg-[radial-gradient(ellipse_at_78%_95%,rgba(210,238,57,0.3),transparent_75%),rgba(255,255,255,0.9)] p-3.5 sm:p-4 backdrop-blur-md shadow-[var(--shadow-float)] transition-all duration-150",
          isHovered ? "opacity-100 scale-100" : "opacity-0 scale-95",
        )}
      >
        <p className="text-[11px] font-medium text-muted truncate">
          {sampled.label} • {sampled.calls} calls ({sampled.connected} connected)
        </p>
        <div className="mt-4 flex items-end justify-between gap-2">
          <div>
            <span className="block text-[11px] text-muted">Connect Rate</span>
            <strong className="block text-lg sm:text-xl font-normal tracking-tight text-ink tabular-metrics">
              {sampledRate}%
            </strong>
          </div>
          <Link
            href={APP_ROUTES.CALLS}
            aria-label="Open full calls log"
            tabIndex={isHovered ? 0 : -1}
            onPointerMove={(e) => e.stopPropagation()}
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-full bg-lime text-ink shadow-xs transition-all hover:bg-lime-hover hover:-rotate-6",
              isHovered ? "pointer-events-auto" : "pointer-events-none",
            )}
          >
            <Icon name="arrow-up-right" size={18} />
          </Link>
        </div>
      </div>

      {/* Bottom Clean Telemetry Strip */}
      <div className="relative z-20 grid grid-cols-2 gap-x-4 gap-y-1 px-4 pb-3.5 pt-2 sm:flex sm:items-center sm:justify-between sm:px-6 sm:pb-4 text-[11.5px] text-ink-soft tabular-metrics pointer-events-none">
        <span>
          Total Calls: <strong className="font-medium text-ink">{totals.calls}</strong>
        </span>
        <span>
          Connected: <strong className="font-medium text-positive">{totals.connected}</strong>
        </span>
        <span>
          Peak: <strong className="font-medium text-ink">{totals.peak.label}</strong> ({totals.peak.calls})
        </span>
        {pipelineValueInr > 0 && (
          <span className="hidden md:inline">
            Pipeline: <strong className="font-medium text-ink">{formatCurrencyInr(pipelineValueInr)}</strong>
          </span>
        )}
      </div>
    </section>
  );
}
