import type { CallTrendPoint } from "@/types";

const BASE_RIDGE: readonly [number, number][] = [
  [0, 326],
  [42, 286],
  [82, 296],
  [120, 284],
  [151, 244],
  [183, 198],
  [215, 245],
  [250, 294],
  [285, 300],
  [318, 295],
  [351, 316],
  [382, 324],
  [406, 274],
  [434, 192],
  [462, 162],
  [492, 174],
  [521, 180],
  [539, 170],
  [562, 184],
  [579, 178],
  [608, 142],
  [626, 146],
  [650, 168],
  [670, 172],
  [697, 158],
  [722, 158],
];

function terrainY(ridge: readonly [number, number][], x: number, variant: number): number {
  let idx = ridge.findIndex(([px]) => px >= x) - 1;
  if (idx < 0) idx = ridge.length - 2;
  const a = ridge[idx];
  const b = ridge[Math.min(idx + 1, ridge.length - 1)];
  const span = b[0] - a[0] || 1;
  const t = Math.max(0, Math.min(1, (x - a[0]) / span));
  const prev = ridge[Math.max(0, idx - 1)];
  const next = ridge[Math.min(ridge.length - 1, idx + 2)];
  const m0 = ((b[1] - prev[1]) / (b[0] - prev[0] || 1)) * span;
  const m1 = ((next[1] - a[1]) / (next[0] - a[0] || 1)) * span;
  const y =
    (2 * t ** 3 - 3 * t ** 2 + 1) * a[1] +
    (t ** 3 - 2 * t ** 2 + t) * m0 +
    (-2 * t ** 3 + 3 * t ** 2) * b[1] +
    (t ** 3 - t ** 2) * m1;
  return y + variant * Math.sin(x / 75) * 14;
}

export function pathFromPoints(points: readonly (readonly [number, number])[]): string {
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

export function ridgeLineY(x: number, variant: number, ridge: readonly [number, number][] = BASE_RIDGE): number {
  const depth = 54 + 6 * Math.exp(-(((x - 462) / 55) ** 2)) - 4 * Math.exp(-(((x - 382) / 45) ** 2));
  return terrainY(ridge, x, variant) - depth;
}

export interface TerrainSurfaceGeometry {
  fillPath: string;
  ridgeLinePath: string;
  horizontalLines: string[];
  verticalLines: string[];
}

export function buildTerrainSurface(variant: number): TerrainSurfaceGeometry {
  const outline: [number, number][] = Array.from({ length: 121 }, (_, i) => {
    const x = (i * 722) / 120;
    return [x, terrainY(BASE_RIDGE, x, variant)];
  });

  const horizontalLines = Array.from({ length: 22 }, (_, row) => {
    const t = (row + 1) / 22;
    const pts: [number, number][] = Array.from({ length: 100 }, (_, i) => {
      const x = (i * 722) / 99;
      return [x, 420 - (420 - terrainY(BASE_RIDGE, x, variant)) * t ** 0.86];
    });
    return pathFromPoints(pts);
  });

  const verticalLines = Array.from({ length: 42 }, (_, col) => {
    const bottomX = (col * 722) / 41;
    const pts: [number, number][] = Array.from({ length: 48 }, (_, i) => {
      const t = i / 47;
      const bend = (184 - bottomX) * Math.exp(-((bottomX - 184) ** 2) / 82000) * 0.5;
      const x = bottomX + bend * Math.sin(t * Math.PI);
      return [x, 420 - (420 - terrainY(BASE_RIDGE, x, variant)) * t ** 0.86];
    });
    return pathFromPoints(pts);
  });

  return {
    fillPath: `${pathFromPoints(outline)} L722,420 L0,420 Z`,
    ridgeLinePath: pathFromPoints(outline.map(([x]) => [x, ridgeLineY(x, variant)])),
    horizontalLines,
    verticalLines,
  };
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

export function buildSplitWavePath(seed = 0.7): string {
  const points: [number, number][] = Array.from({ length: 64 }, (_, i) => {
    const x = (i * 316) / 63;
    const wave = Math.sin(i * 0.25 + seed) * 16 + Math.cos(i * 0.55 - seed) * 8 - i * 0.25;
    return [x, Math.max(12, Math.min(82, 54 + wave))];
  });
  return pathFromPoints(points);
}

export function sampleTrendPoint(series: CallTrendPoint[], ratio: number): CallTrendPoint {
  if (series.length === 0) return { label: "Now", calls: 0, connected: 0 };
  const clamped = Math.max(0, Math.min(1, ratio));
  const index = Math.min(series.length - 1, Math.round(clamped * (series.length - 1)));
  return series[index];
}
