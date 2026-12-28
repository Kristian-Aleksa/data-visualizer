import { defineChart } from '../../core/define';
import { cubicInOut } from '../../core/ease';
import { noise } from '../../core/rnd';
import { area, clamp, col, day, el, fadeFill, flag, floor, isoDay, label, line, monthName, dayText, N, num, smooth, under, words, type P } from '../shared/kit';

const demo = Array.from({ length: 153 }, (_, i) => ({ label: isoDay(2026, 4, 1, i), value: Math.round(180 + i * 5.5 + 260 * Math.max(0, Math.sin((i - 40) / 26)) + noise(i, 130) * 190) }));

export default defineChart({
  id: 'H16',
  name: 'Climb & Count',
  family: 'headline',
  kinds: ['lines', 'time'],
  description: 'A total climbs in one stroke while the headline figure counts up with it.',
  card: { width: 700, chartHeight: 340 },
  size: { w: 640, h: 340, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 2, maxRows: 2000, columns: [col('label', 'Day', 'd', 'date', { required: false }), col('value', 'Value', 'n', 'value')] }] },
  defaultData: { rows: demo },
  text: { title: 'Past a hundred thousand kilometres by bike', subtitle: 'Running total of the town’s summer cycling challenge', source: 'Sample data' },
  fields: [
    flag('runningTotal', 'Plot the running total', true, { section: 'Line' }),
    num('drawTime', 'Drawing time', 0.2, 20, 0.1, 2.6, { section: 'Line', unit: 's' }),
    num('smooth', 'Line smoothing', 0, 1, 0.05, 1, { section: 'Line' }),
    num('lineWidth', 'Line width', 0, 10, 0.1, 3.4, { section: 'Line', unit: 'px' }),
    num('areaStrength', 'Area shade at the top', 0, 1, 0.05, 0.28, { section: 'Line' }),
    num('headroom', 'Space above the line', 0, 100, 1, 6, { section: 'Line', unit: '%' }),
    flag('showCounter', 'Counting headline', true, { section: 'Headline' }),
    num('counterDivide', 'Divide the total by', 1, 1e9, 1, 1, { section: 'Headline' }),
    num('counterDecimals', 'Decimals', 0, 4, 1, 0, { section: 'Headline' }),
    words('counterPrefix', 'Prefix', '', { section: 'Headline' }),
    words('counterSuffix', 'Suffix', ' km', { section: 'Headline' }),
    words('counterCaption', 'Line under the number', 'ridden so far', { section: 'Headline' }),
    num('labelEvery', 'Time label every', 1, 1000, 1, 1, { section: 'Axis', unit: 'months', help: 'Counts rows instead when there are no dates.' }),
  ],
  supports: { categoryLabels: true },
  paletteNeeds: ['highlight'],
  interactions: [],
  animation: 'self',
  naturalDuration: (ctx) => ctx.num('drawTime') + 0.3,
  draw(ctx) {
    let run = 0;
    const raw = ctx.rows.map((r) => ({ t: day(r.label), text: String(r.label ?? ''), v: N(r.value) })), v = raw.map((r) => (ctx.bool('runningTotal') ? (run += r.v) : r.v)), n = v.length, names = ctx.bool('categoryLabels');
    const box = area(0, 10, ctx.w - 6, ctx.h - (names ? ctx.fs(11) + 14 : 4)), lo = Math.min(0, ...v), hi = Math.max(...v, lo + 1e-9), X = line(0, n - 1, box.x, box.r), Y = line(lo, hi + (hi - lo) * (ctx.num('headroom') / 100), box.b, box.y);
    const p = ctx.time === Infinity ? 1 : (ctx.ease ?? cubicInOut)(clamp(ctx.time / ctx.num('drawTime'), 0, 1)), at = clamp(p, 0, 1) * (n - 1), k = Math.min(n - 2, Math.floor(at)), now = v[k] + (v[k + 1] - v[k]) * (at - k);
    const pts = v.map((y, i): P => [X(i), Y(y)]), color = ctx.spot ? ctx.c.accent : ctx.c.series[0];
    const defs = ctx.root.children.find((d) => d.tag === 'defs') ?? el(ctx.root, 'defs'), cut = el(defs, 'clipPath', { id: 'done' });
    el(cut, 'rect', { x: -10, y: -40, width: X(at) + 10, height: ctx.h + 60 });
    const g = el(ctx.root, 'g', { 'clip-path': 'url(#done)' });
    if (ctx.num('areaStrength') > 0) el(g, 'path', { d: under(pts, box.b, ctx.num('smooth')), fill: fadeFill(ctx, color, ctx.num('areaStrength'), 0.02) });
    if (ctx.num('lineWidth') > 0) el(g, 'path', { d: smooth(pts, ctx.num('smooth')), fill: 'none', stroke: color, 'stroke-width': ctx.sw(ctx.num('lineWidth')), 'stroke-linejoin': 'round' });
    floor(ctx, ctx.root, 0, ctx.w, box.b, { fx: 'fade', delay: 0, dur: 0.2 });
    el(ctx.root, 'line', { x1: X(at), x2: X(at), y1: Y(now), y2: box.b, stroke: color, 'stroke-width': ctx.sw(1), 'stroke-dasharray': '2 3' });
    el(ctx.root, 'circle', { cx: X(at), cy: Y(now), r: 6, fill: color, stroke: ctx.c.card, 'stroke-width': 2.5 });
    if (ctx.bool('showCounter')) {
      const total = (now / ctx.num('counterDivide')).toFixed(Math.round(ctx.num('counterDecimals'))), [i, d] = total.split('.');
      label(ctx, ctx.root, 0, ctx.fs(44) * 0.86, `${ctx.str('counterPrefix')}${ctx.bool('numThousands') ? i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : i}${d ? `.${d}` : ''}${ctx.str('counterSuffix')}`, { size: 44, weight: 700, fill: ctx.c.ink, attrs: { 'letter-spacing': -1 } });
      label(ctx, ctx.root, 1, ctx.fs(44) * 0.86 + ctx.fs(20), ctx.str('counterCaption'), { size: 13 });
    }
    if (!names) return;
    const every = Math.round(ctx.num('labelEvery'));
    if (raw.every((r) => r.t)) {
      const key = (i: number) => raw[i].t!.y * 12 + raw[i].t!.m, starts = raw.map((_, i) => i).filter((i) => i === 0 || key(i) !== key(i - 1));
      if (starts.length > 1) starts.filter((_, m) => m % every === 0).forEach((i) => X(i) < ctx.w - 20 && label(ctx, ctx.root, X(i), box.b + 9, monthName(raw[i].t!.m), { size: 11, v: 'top', fill: ctx.c.faint }));
      else [0, n - 1].forEach((i) => label(ctx, ctx.root, X(i), box.b + 9, dayText(raw[i].text), { size: 11, v: 'top', at: i ? 'end' : 'start', fill: ctx.c.faint }));
    } else raw.forEach((r, i) => r.text && i % Math.max(every, Math.ceil(n / 12)) === 0 && label(ctx, ctx.root, X(i), box.b + 9, r.text, { size: 11, v: 'top', at: i ? 'middle' : 'start', fill: ctx.c.faint }));
  },
});
