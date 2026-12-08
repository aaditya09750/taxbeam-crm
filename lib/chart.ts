import type { CallTrendPoint, StageDistributionItem } from "@/types";

export interface SampledCurvePoint {
  x: number;
  y: number;
}

export interface TerrainBucketPoint {
  x: number;
  y: number;
  point: CallTrendPoint;
}

export interface TerrainSurfaceGeometry {
  fillPath: string;
  ridgeLinePath: string;
  connectedLinePath: string;
  horizontalLines: string[];
  verticalLines: string[];
  sampledRidgeY: number[];
  bucketPoints: TerrainBucketPoint[];
}

export interface StageWavePoint {
  x: number;
  y: number;
  stage: StageDistributionItem;
}

export interface StageSplitWaveGeometry {
  path: string;
  points: StageWavePoint[];
}

export function pathFromPoints(points: readonly (readonly [number, number])[]): string {
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

/**
 * Evaluates a monotone Fritsch-Carlson piecewise cubic Hermite curve across sorted points.
 * Guarantees smooth hills that pass cleanly through every data point without overshoot.
 */
function createMonotoneSplineSampler(anchors: readonly SampledCurvePoint[]): (x: number) => number {
  if (anchors.length === 0) return () => 0;
  if (anchors.length === 1) return () => anchors[0].y;

  const n = anchors.length;
  const xs = anchors.map((p) => p.x);
  const ys = anchors.map((p) => p.y);
  const dx: number[] = [];
  const slope: number[] = [];

  for (let i = 0; i < n - 1; i++) {
    const span = xs[i + 1] - xs[i] || 1;
    dx.push(span);
    slope.push((ys[i + 1] - ys[i]) / span);
  }

  const tangents = new Array<number>(n).fill(0);
  tangents[0] = slope[0];
  tangents[n - 1] = slope[n - 2];

  for (let i = 1; i < n - 1; i++) {
    const s0 = slope[i - 1];
    const s1 = slope[i];
    if (s0 * s1 <= 0) {
      tangents[i] = 0;
    } else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      tangents[i] = (w1 + w2) / (w1 / s0 + w2 / s1);
    }
  }

  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];

    let idx = 0;
    for (let i = 0; i < n - 1; i++) {
      if (x >= xs[i] && x <= xs[i + 1]) {
        idx = i;
        break;
      }
    }

    const h = dx[idx] || 1;
    const t = (x - xs[idx]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    return h00 * ys[idx] + h10 * h * tangents[idx] + h01 * ys[idx + 1] + h11 * h * tangents[idx + 1];
  };
}

/**
 * Generates the 3D wireframe terrain mesh & ridge curve directly from real CallTrendPoint[] data.
 */
export function buildTerrainSurface(series: CallTrendPoint[], variant = 0): TerrainSurfaceGeometry {
  const safeSeries: CallTrendPoint[] =
    series.length >= 2
      ? series
      : series.length === 1
        ? [series[0], series[0]]
        : [
            { label: "Start", calls: 0, connected: 0 },
            { label: "End", calls: 0, connected: 0 },
          ];

  const maxCalls = Math.max(0, ...safeSeries.map((s) => s.calls));
  const width = 722;
  const height = 420;
  const xPad = 14;
  const xSpan = width - xPad * 2;
  const ridgeCeiling = 104;
  const ridgeFloor = 264;
  const ridgeSpan = ridgeFloor - ridgeCeiling;

  const bucketPoints: TerrainBucketPoint[] = safeSeries.map((point, idx) => {
    const x = xPad + (idx * xSpan) / (safeSeries.length - 1);
    const ratio = maxCalls > 0 ? Math.max(0, point.calls) / maxCalls : 0;
    const y = maxCalls === 0 ? 298 + Math.sin(idx * 1.1 + variant) * 2.5 : ridgeFloor - ratio * ridgeSpan;
    return { x, y, point };
  });

  const ridgeAnchors: SampledCurvePoint[] = [
    { x: 0, y: Math.min(312, bucketPoints[0].y + 12) },
    ...bucketPoints.map((b) => ({ x: b.x, y: b.y })),
    { x: width, y: Math.min(312, bucketPoints[bucketPoints.length - 1].y + 10) },
  ];

  const connectedAnchors: SampledCurvePoint[] = [
    { x: 0, y: 332 },
    ...bucketPoints.map((b) => {
      const ratio = maxCalls > 0 ? Math.max(0, b.point.connected) / maxCalls : 0;
      const y = maxCalls === 0 ? 324 : 316 - ratio * 150;
      return { x: b.x, y };
    }),
    { x: width, y: 326 },
  ];

  const evalRidge = createMonotoneSplineSampler(ridgeAnchors);
  const evalConnected = createMonotoneSplineSampler(connectedAnchors);

  // Mesh surface envelope follows the real ridge gracefully 36-50px below the top ridge line.
  const evalMeshEnvelope = (x: number) => {
    const rY = evalRidge(x);
    const ripple = maxCalls === 0 ? 18 : 42 + Math.sin((x / width) * Math.PI * 2 + variant) * 5;
    return Math.min(352, rY + ripple);
  };

  const sampleCount = 121;
  const sampledRidgeY: number[] = [];
  const ridgeOutline: [number, number][] = [];
  const meshOutline: [number, number][] = [];
  const connectedOutline: [number, number][] = [];

  for (let i = 0; i < sampleCount; i++) {
    const x = (i * width) / (sampleCount - 1);
    const rY = Math.max(88, Math.min(334, evalRidge(x)));
    const mY = Math.max(124, Math.min(358, evalMeshEnvelope(x)));
    const cY = Math.max(138, Math.min(368, evalConnected(x)));
    sampledRidgeY.push(rY);
    ridgeOutline.push([x, rY]);
    meshOutline.push([x, mY]);
    connectedOutline.push([x, cY]);
  }

  const horizontalLines = Array.from({ length: 20 }, (_, row) => {
    const t = (row + 1) / 20;
    const pts: [number, number][] = Array.from({ length: 96 }, (_, i) => {
      const x = (i * width) / 95;
      const topY = evalMeshEnvelope(x);
      return [x, height - (height - topY) * t ** 0.86];
    });
    return pathFromPoints(pts);
  });

  const verticalLines = Array.from({ length: 40 }, (_, col) => {
    const bottomX = (col * width) / 39;
    const focalCenter = width * 0.28;
    const pts: [number, number][] = Array.from({ length: 40 }, (_, i) => {
      const t = i / 39;
      const bend = (focalCenter - bottomX) * Math.exp(-((bottomX - focalCenter) ** 2) / 88000) * 0.42;
      const x = Math.max(0, Math.min(width, bottomX + bend * Math.sin(t * Math.PI)));
      const topY = evalMeshEnvelope(x);
      return [x, height - (height - topY) * t ** 0.86];
    });
    return pathFromPoints(pts);
  });

  return {
    fillPath: `${pathFromPoints(meshOutline)} L${width},${height} L0,${height} Z`,
    ridgeLinePath: pathFromPoints(ridgeOutline),
    connectedLinePath: pathFromPoints(connectedOutline),
    horizontalLines,
    verticalLines,
    sampledRidgeY,
    bucketPoints,
  };
}

/**
 * Samples the exact Y coordinate on the dynamic terrain top ridge curve at any X in [0..722].
 */
export function sampleTerrainY(surface: TerrainSurfaceGeometry, x: number): number {
  const arr = surface.sampledRidgeY;
  if (arr.length === 0) return 260;
  const clamped = Math.max(0, Math.min(722, x));
  const exactIdx = (clamped / 722) * (arr.length - 1);
  const low = Math.floor(exactIdx);
  const high = Math.min(arr.length - 1, low + 1);
  const frac = exactIdx - low;
  return arr[low] * (1 - frac) + arr[high] * frac;
}

export function buildSeriesSparklinePath(series: number[]): string {
  if (series.length === 0) {
    return "M0,28 L208,28";
  }
  const safe = series.length === 1 ? [series[0], series[0]] : series;
  const max = Math.max(1, ...safe);
  const points: [number, number][] = safe.map((val, idx) => {
    const x = (idx * 208) / (safe.length - 1);
    const normalized = Math.max(0, val) / max;
    const y = max === 0 ? 30 : 32 - normalized * 24;
    return [x, y];
  });
  return pathFromPoints(points);
}

export function buildSparklinePath(positive: boolean, seed = 0): string {
  const points: [number, number][] = Array.from({ length: 84 }, (_, i) => {
    const wave =
      Math.sin(i * 0.52 + seed) * 3.1 + Math.sin(i * 1.24 + seed * 1.7) * 1.5 + Math.sin(i * 0.19 + seed) * 2.2;
    const trend = positive ? -i * 0.04 : i * 0.045;
    return [i * 2.5, Math.max(4, Math.min(34, 19 + wave + trend))];
  });
  return pathFromPoints(points);
}

/**
 * Generates a data-driven funnel stage distribution curve in viewBox 316x96.
 */
export function buildStageSplitWave(items: StageDistributionItem[]): StageSplitWaveGeometry {
  if (items.length === 0) {
    return { path: "M0,72 L316,72", points: [] };
  }

  const maxCount = Math.max(0, ...items.map((s) => s.count));
  const xStart = 18;
  const xEnd = 298;
  const span = Math.max(1, items.length - 1);

  const stagePoints: StageWavePoint[] = items.map((stage, idx) => {
    const x = items.length === 1 ? 158 : xStart + (idx / span) * (xEnd - xStart);
    const ratio = maxCount > 0 ? Math.max(0, stage.count) / maxCount : 0;
    const y = maxCount === 0 ? 70 : 72 - ratio * 52;
    return { x, y, stage };
  });

  const anchors: SampledCurvePoint[] = [
    { x: 0, y: Math.min(78, stagePoints[0].y + 8) },
    ...stagePoints.map((p) => ({ x: p.x, y: p.y })),
    { x: 316, y: Math.min(78, stagePoints[stagePoints.length - 1].y + 8) },
  ];

  const evalWave = createMonotoneSplineSampler(anchors);
  const curveSamples: [number, number][] = Array.from({ length: 72 }, (_, i) => {
    const x = (i * 316) / 71;
    const y = Math.max(14, Math.min(82, evalWave(x)));
    return [x, y];
  });

  return {
    path: pathFromPoints(curveSamples),
    points: stagePoints,
  };
}

export function sampleTrendPoint(series: CallTrendPoint[], ratio: number): CallTrendPoint {
  if (series.length === 0) return { label: "Now", calls: 0, connected: 0 };
  const clamped = Math.max(0, Math.min(1, ratio));
  const index = Math.min(series.length - 1, Math.round(clamped * (series.length - 1)));
  return series[index];
}
