import { defineChart } from '../../core/define';
import type { Settings } from '../../core/types';
import { area, clip, col, dayText, day, el, fade, gridX, hue, isoDay, label, live, N, noted, num, flag, onFill, peak, poly, reach, smooth, sum, textWidth, uniq, words, type P } from '../shared/kit';

const note = (s: Settings) => `Band thickness is ${s.measureShort} per ${s.periodWord}; the bands are stacked around the middle.`;
const kinds = ['Cargo bikes', 'Vans', 'On foot', 'Scooters'];
const demo = Array.from({ length: 30 }, (_, i) => [24 + i * 2.1 + 9 * Math.sin(i / 3.1), 62 - i * 1.15 + 6 * Math.cos(i / 4), 20 + 7 * Math.sin(i / 2.3 + 1) + i * 0.25, 9 + 0.5 * i + 4 * Math.sin(i / 1.9)]);

export default defineChart({
  id: 'E16',
  name: 'River Bands',
  family: 'essentials',
  kinds: ['lines', 'time', 'part-to-whole'],
  description: 'A flowing stack of bands around a centre line, named where each is widest.',
  card: { width: 960, chartHeight: 330 },
  size: { w: 900, h: 330, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 2, maxRows: 2000, columns: [col('period', 'Period', 'd', 'date'), col('series', 'Series', 't', 'series'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo.flatMap((r, i) => r.map((v, k) => ({ period: isoDay(2026, 1, 5, i * 7), series: kinds[k], value: Math.round(Math.max(3, v)) }))) },
  text: { title: 'Bikes take over the last mile', subtitle: 'Parcels delivered per week in the old town, by way of carrying them', source: 'Sample data' },
  fields: [
    num('thickness', 'River thickness', 10, 160, 1, 100, { section: 'Bands', unit: '%' }),
    num('seam', 'Seam between bands', 0, 8, 0.5, 2, { section: 'Bands', unit: 'px' }),
    flag('smoothBoth', 'Smooth edges', true, { section: 'Bands' }),
    num('labelMargin', 'Keep band names away from the ends', 0, 20, 1, 3, { section: 'Labels', unit: 'periods' }),
    num('labelEvery', 'Time label every', 1, 52, 1, 5, { section: 'Labels', unit: 'periods' }),
    words('measure', 'What the bands show', 'parcels', { section: 'Wording' }),
    words('measureShort', 'Short name (caption)', 'parcels', { section: 'Wording' }),
    words('periodWord', 'One period is a…', 'week', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), P0 = uniq(ctx.rows.map((r) => String(r.period))), names = uniq(ctx.rows.map((r) => String(r.series)));
    const at = new Map<string, number>();
    for (const r of ctx.rows) at.set(`${r.period}|${r.series}`, (at.get(`${r.period}|${r.series}`) ?? 0) + N(r.value));
    const V = names.map((s) => P0.map((p) => Math.max(0, at.get(`${p}|${s}`) ?? 0))), totals = P0.map((_, i) => sum(V.map((v) => v[i])));
    const box = area(0, 0, ctx.w, nb.b - (ctx.bool('categoryLabels') ? ctx.fs(10) + 14 : 0)), k = ((box.h * 0.96) / peak(totals, 1e-9)) * (ctx.num('thickness') / 100);
    const X = (i: number) => (P0.length > 1 ? (i / (P0.length - 1)) * box.w : box.w / 2), mid = box.h / 2;
    if (ctx.bool('categoryLabels')) P0.forEach((p, i) => i % Math.round(ctx.num('labelEvery')) === 0 && i < P0.length - 1 && gridX(ctx, ctx.root, box, Math.max(12, X(i)), day(p) ? dayText(p) : p));
    const curve = (pts: P[]) => (ctx.bool('smoothBoth') ? smooth(pts) : poly(pts)), lead = names.reduce((m, _, i) => (V[i][P0.length - 1] > V[m][P0.length - 1] ? i : m), 0);
    const base = totals.map((t) => mid - (t * k) / 2), over: (() => void)[] = [];
    names.forEach((s, j) => {
      const top = P0.map((_, i): P => [X(i), base[i]]);
      P0.forEach((_, i) => (base[i] += V[j][i] * k));
      const low = P0.map((_, i): P => [X(i), base[i]]).reverse(), fill = ctx.spot ? (j === lead ? ctx.c.accent : ctx.c.series[j % 4]) : hue(ctx, j);
      const d = `${curve(top)}L${low[0][0]} ${low[0][1]}${curve(low).slice(1).replace(/^[^CL]*/, '')}Z`;
      const g = live(el(ctx.root, 'g'), j, `${s}\nTotal: ${ctx.fmt(sum(V[j]))} ${ctx.str('measure')}\nLast ${ctx.str('periodWord')}: ${ctx.fmt(V[j][P0.length - 1])}`);
      el(g, 'path', { d, fill, stroke: ctx.c.card, 'stroke-width': ctx.num('seam'), 'stroke-linejoin': 'round' }, reach(0, j * 0.12, 1.3));
      if (!ctx.bool('dataLabels')) return;
      const m = Math.min(Math.round(ctx.num('labelMargin')), Math.floor((P0.length - 1) / 2));
      let best = m;
      for (let i = m; i < P0.length - m; i++) if (V[j][i] > V[j][best]) best = i;
      const h = V[j][best] * k, size = Math.max(9, Math.min(17, h * 0.34));
      if (h < 12) return;
      const w = textWidth(ctx, s, size, 600), x = Math.min(Math.max(X(best), w / 2 + 8), ctx.w - w / 2 - 8), y = (top[best][1] + base[best]) / 2;
      over.push(() => label(ctx, g, x, y, clip(ctx, s, ctx.w * 0.4, size, 600), { size, weight: 600, fill: onFill(ctx, fill), at: 'middle', v: 'mid', enter: fade(1 + j * 0.1) }));
    });
    over.forEach((f) => f());
  },
});
