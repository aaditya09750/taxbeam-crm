import { buildSeriesSparklinePath, buildSparklinePath } from "@/lib";

interface TrendSparklineProps {
  positive?: boolean;
  seed?: number;
  data?: number[];
  className?: string;
}

export function TrendSparkline({ positive = true, seed = 0, data, className }: TrendSparklineProps) {
  const d = data && data.length > 0 ? buildSeriesSparklinePath(data) : buildSparklinePath(positive, seed);

  return (
    <svg
      viewBox="0 0 208 38"
      preserveAspectRatio="none"
      role="img"
      aria-label={`7-day activity trend, ${positive ? "rising" : "declining"}`}
      className={className ?? "block h-8 w-28 sm:w-32"}
    >
      <path
        d={d}
        fill="none"
        stroke={positive ? "#84AD22" : "#D9777B"}
        strokeWidth="1.5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
