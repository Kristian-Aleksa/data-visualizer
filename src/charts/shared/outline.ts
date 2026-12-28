// Shape changing for H07: a disc, a bar and a ring slice are each turned into the same number of
// outline points, all starting at the top and running clockwise, so any one can flow into another.

import { onDial } from '../../core/geom';
import type { P } from './kit';

export const POINTS = 72;

/** Even steps along a closed outline, starting from the point nearest straight up from its middle. */
function resample(pts: P[]): P[] {
  const loop = [...pts, pts[0]], run = [0];
  for (let i = 1; i < loop.length; i++) run.push(run[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]));
  const total = run[run.length - 1] || 1, out: P[] = [];
  for (let k = 0, j = 1; k < POINTS; k++) {
    const d = (k / POINTS) * total;
    while (j < run.length - 1 && run[j] < d) j++;
    const t = (d - run[j - 1]) / Math.max(1e-9, run[j] - run[j - 1]);
    out.push([loop[j - 1][0] + (loop[j][0] - loop[j - 1][0]) * t, loop[j - 1][1] + (loop[j][1] - loop[j - 1][1]) * t]);
  }
  const cx = out.reduce((a, p) => a + p[0], 0) / POINTS, cy = out.reduce((a, p) => a + p[1], 0) / POINTS;
  let first = 0, best = Infinity;
  out.forEach((p, i) => {
    const off = Math.abs(Math.atan2(p[0] - cx, cy - p[1]));
    if (off < best) [best, first] = [off, i];
  });
  return [...out.slice(first), ...out.slice(0, first)];
}

export const discOutline = (cx: number, cy: number, r: number): P[] => resample(Array.from({ length: POINTS }, (_, i): P => {
  const p = onDial(cx, cy, Math.max(0.01, r), (i / POINTS) * 360);
  return [p.x, p.y];
}));

export function barOutline(x: number, y: number, w: number, h: number, r: number): P[] {
  const q = Math.max(0.01, Math.min(r, w / 2, h)), pts: P[] = [];
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 8; i++) {
      const p = onDial(cx, cy, q, from + (i / 8) * 90);
      pts.push([p.x, p.y]);
    }
  };
  corner(x + q, y + q, 270);
  corner(x + w - q, y + q, 0);
  pts.push([x + w, y + h], [x, y + h]);
  return resample(pts);
}

export function sliceOutline(cx: number, cy: number, r0: number, r1: number, from: number, to: number): P[] {
  const n = Math.max(6, Math.ceil((to - from) / 5)), pts: P[] = [];
  for (let i = 0; i <= n; i++) {
    const p = onDial(cx, cy, r1, from + ((to - from) * i) / n);
    pts.push([p.x, p.y]);
  }
  for (let i = n; i >= 0; i--) {
    const p = onDial(cx, cy, Math.max(0.01, r0), from + ((to - from) * i) / n);
    pts.push([p.x, p.y]);
  }
  return resample(pts);
}

export const between = (a: P[], b: P[], t: number): P[] => a.map(([x, y], i) => [x + (b[i][0] - x) * t, y + (b[i][1] - y) * t]);
