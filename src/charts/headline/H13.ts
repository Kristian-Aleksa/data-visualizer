import { defineChart } from '../../core/define';
import { bell, noise } from '../../core/rnd';
import { area, clip, col, el, flag, gridX, label, line, live, N, num, progress, quantile, shade, ticks, uniq, words } from '../shared/kit';

const demo = ([['Phone', 3.1, 0.34, 70], ['Chat', 6.4, 0.42, 80], ['Email', 13, 0.38, 74], ['Letter', 23, 0.24, 48]] as const).flatMap(([group, mid, spread, n], g) => Array.from({ length: n }, (_, i) => ({ group, value: Math.round(mid * Math.exp(spread * bell(i, 200 + g)) * 10) / 10 })));

export default defineChart({
  id: 'H13',
  name: 'Scatter Rows',
  family: 'headline',
  kinds: ['distribution', 'scatter'],
  description: 'Every item as a dot in its row, piled up where many agree, with the middle value marked.',
  card: { width: 700, chartHeight: 340 },
  size: { w: 640, h: 340, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 5000, columns: [col('group', 'Row', 't', 'category'), col('value', 'Value', 'n', 'value')] }] },
  defaultData: { rows: demo },
  text: { title: 'The slower the channel, the longer the wait', subtitle: 'Hours until the council replies; every dot is one request', source: 'Sample data' },
  fields: [
    num('dotSize', 'Dot size', 1, 30, 0.5, 8, { section: 'Dots', unit: 'px' }),
    num('dotOpacity', 'Dot opacity', 0.05, 1, 0.05, 0.72, { section: 'Dots' }),
    num('jitter', 'Vertical spread', 0, 1, 0.05, 0.75, { section: 'Dots', unit: 'of the row' }),
    flag('showMiddle', 'Mark the middle value', true, { section: 'Dots' }),
    words('axisTitle', 'Axis title', 'Hours to a reply', { section: 'Axis' }),
    num('splitNumber', 'About this many grid steps', 1, 12, 1, 6, { section: 'Axis' }),
    num('labelColumn', 'Row label column', 20, 300, 1, 62, { section: 'Axis', unit: 'px' }),
    num('rowDelay', 'Delay between rows', 0, 2000, 10, 220, { section: 'Timing', unit: 'ms' }),
    words('measure', 'Tooltip ending', 'hours', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, axes: true, grid: true },
  paletteNeeds: ['sequential'],
  interactions: ['tooltip'],
  animation: 'self',
  naturalDuration: (ctx) => 1.2 + (uniq(ctx.rows.map((r) => String(r.group))).length * ctx.num('rowDelay') * ctx.stagger) / 1000,
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ g: String(r.group), v: N(r.value) })), G = uniq(rows.map((r) => r.g)), names = ctx.bool('categoryLabels'), axes = ctx.bool('showAxes'), d = ctx.num('dotSize');
    const box = area(names ? ctx.num('labelColumn') : d, 0, ctx.w - d, ctx.h - (axes ? ctx.fs(10) + ctx.fs(11) + 18 : 4)), lo = Math.min(0, ...rows.map((r) => r.v)), hi = Math.max(...rows.map((r) => r.v), lo + 1e-9), X = line(lo, hi, box.x + d / 2, box.r - d / 2), lane = box.h / G.length;
    for (const t of ticks(lo, hi, ctx.num('splitNumber'))) if (axes || ctx.bool('showGrid')) gridX(ctx, ctx.root, ctx.bool('showGrid') ? box : { ...box, y: box.b }, X(t), axes ? ctx.fmt(t) : null);
    if (axes) label(ctx, ctx.root, box.x, ctx.h - 3, ctx.str('axisTitle'), { size: 11 });
    G.forEach((g, i) => {
      const y = box.y + lane * (i + 0.5), color = ctx.spot && i === G.length - 1 ? ctx.c.accent : shade(ctx, 4.6 - (i / Math.max(1, G.length - 1)) * (ctx.spot ? 2.6 : 2.6), 6), vs = rows.filter((r) => r.g === g);
      if (i) el(ctx.root, 'line', { x1: 0, x2: ctx.w, y1: box.y + lane * i, y2: box.y + lane * i, stroke: ctx.c.grid, 'stroke-width': 1 });
      // crowded stretches spread out further than lonely ones, so the row takes the shape of the data
      const near = vs.map((a) => vs.reduce((n, b) => n + Number(Math.abs(a.v - b.v) < (hi - lo) / 30), 0)), most = Math.max(...near, 1);
      vs.forEach((r, k) => {
        const p = progress(ctx, (i * ctx.num('rowDelay')) / 1000 + noise(k, 30) * 0.4, 0.7), off = (noise(k + i * 999, 31) - 0.5) * (lane - d) * ctx.num('jitter') * (0.25 + 0.75 * (near[k] / most));
        const n = el(ctx.root, 'circle', { cx: X(lo) + (X(r.v) - X(lo)) * p, cy: y + off, r: d / 2, fill: color, 'fill-opacity': ctx.num('dotOpacity') * Math.min(1, p * 2) });
        live(n, `${i}-${k}`, `${g}: ${ctx.fmt(r.v)} ${ctx.str('measure')}`);
      });
      if (names) label(ctx, ctx.root, 0, y, clip(ctx, g, box.x - 8, 12.5, 600), { size: 12.5, weight: 600, fill: ctx.c.ink, v: 'mid' });
      if (ctx.bool('showMiddle')) {
        const m = quantile(vs.map((r) => r.v).sort((a, b) => a - b), 0.5), p = progress(ctx, 0.6 + (i * ctx.num('rowDelay')) / 1000, 0.5), h = lane * 0.36 * p;
        el(ctx.root, 'line', { x1: X(m), x2: X(m), y1: y - h, y2: y + h, stroke: ctx.c.ink, 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: p <= 0 ? 0 : undefined });
        label(ctx, ctx.root, X(m) + 6, y - lane * 0.36 + 2, ctx.fmt(Math.round(m * 10) / 10), { size: 11.5, weight: 600, fill: ctx.c.ink, halo: 3, v: 'mid', attrs: { opacity: p } });
      }
    });
  },
});
