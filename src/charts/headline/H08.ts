import { defineChart } from '../../core/define';
import { area, clip, col, el, flag, gridX, label, line, live, menu, N, num, ordered, progress, slots, tab, ticks, words } from '../shared/kit';

export default defineChart({
  id: 'H08',
  name: 'Tug Bars',
  family: 'headline',
  kinds: ['bars', 'comparison'],
  description: 'Gains pull right, losses pull left, and each name sits across the line from its bar.',
  card: { width: 700, chartHeight: 340 },
  size: { w: 640, h: 340, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 20, columns: [col('label', 'Label', 't', 'label'), col('value', 'Value', 'n', 'value')] }] },
  defaultData: { rows: [['Swimming', 74], ['Climbing', 61], ['Dance', 33], ['Badminton', 9], ['Squash', -14], ['Spinning', -29], ['Step class', -52]].map(([label, value]) => ({ label, value })) },
  text: { title: 'Members swap the step class for the pool', subtitle: 'Change in weekly sign-ups at the leisure centre since last year', source: 'Sample data' },
  fields: [
    num('barThickness', 'Bar thickness', 2, 60, 1, 28, { section: 'Bars', unit: 'px' }),
    num('endRadius', 'End rounding', 0, 30, 1, 5, { section: 'Bars', unit: 'px' }),
    menu('sort', 'Order', 'data:As in the data|desc:Largest gain first|asc:Largest loss first', { section: 'Bars' }),
    num('labelDistance', 'Value label distance', 0, 30, 1, 9, { section: 'Labels', unit: 'px' }),
    num('valueSize', 'Value label size', 6, 30, 0.5, 15, { section: 'Labels', unit: 'px' }),
    num('labelColumn', 'Name distance', 0, 100, 1, 11, { section: 'Labels', unit: 'px' }),
    num('axisSize', 'Name size', 6, 20, 0.5, 13, { section: 'Labels', unit: 'px' }),
    num('rightMargin', 'Side margins', 0, 200, 1, 44, { section: 'Axis', unit: 'px' }),
    num('splitNumber', 'About this many grid steps', 1, 12, 1, 6, { section: 'Axis' }),
    num('zeroWidth', 'Zero line width', 0, 5, 0.1, 1.6, { section: 'Axis', unit: 'px' }),
    flag('zeroDashed', 'Dashed zero line', false, { section: 'Axis' }),
    words('measure', 'What is counted', 'sign-ups', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, grid: true, hover: true },
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: (ctx) => 0.8 + ctx.rows.length * 0.08 * ctx.stagger,
  draw(ctx) {
    const rows = ordered(ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) })), (r) => r.v, ctx.str('sort')), m = ctx.num('rightMargin');
    const hi = Math.max(0, ...rows.map((r) => r.v)), lo = Math.min(0, ...rows.map((r) => r.v)), box = area(lo < 0 ? m : 4, 0, ctx.w - m, ctx.h - (ctx.bool('showGrid') ? 20 : 4));
    // with nothing on one side, the names still need room there
    const need = ctx.bool('categoryLabels') ? 110 : 10, X0 = line(lo, hi || 1, box.x, box.r), zero = Math.min(ctx.w - (lo < 0 ? need : 10), Math.max(hi > 0 ? need : 10, X0(0)));
    const k = Math.min(hi > 0 ? (box.r - zero) / hi : Infinity, lo < 0 ? (zero - box.x) / -lo : Infinity), scale = Number.isFinite(k) ? k : 1, X = (v: number) => zero + v * scale;
    if (ctx.bool('showGrid')) for (const t of ticks(lo, hi, ctx.num('splitNumber'))) if (t) gridX(ctx, ctx.root, box, X(t), `${t > 0 ? '+' : ''}${ctx.fmt(t)}`);
    const S = slots(rows.length, ctx.num('barThickness') * 1.9, box.h), h = Math.min(ctx.num('barThickness'), S.step * 0.82), best = Math.max(...rows.map((r) => Math.abs(r.v)));
    const up = ctx.spot ? ctx.c.series[0] : ctx.c.series[0], down = ctx.spot ? ctx.c.series[1] : ctx.c.series[1];
    rows.forEach((r, i) => {
      const p = progress(ctx, i * 0.08, 0.8), len = Math.abs(r.v) * scale * p, right = r.v >= 0, y = S.at(i), fill = ctx.spot && Math.abs(r.v) === best ? ctx.c.accent : right ? up : down;
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${right ? '+' : ''}${ctx.fmt(r.v)} ${ctx.str('measure')}`);
      el(g, 'path', { d: tab(right ? zero : zero - len, y - h / 2, len, h, ctx.num('endRadius'), right ? 'right' : 'left'), fill });
      if (ctx.bool('dataLabels')) label(ctx, g, right ? zero + len + ctx.num('labelDistance') : zero - len - ctx.num('labelDistance'), y, `${right && r.v ? '+' : ''}${ctx.fmt(Number.isInteger(r.v) ? Math.round(r.v * p) : r.v * p)}`, { size: ctx.num('valueSize'), weight: 600, fill: ctx.c.ink, at: right ? 'start' : 'end', v: 'mid' });
      if (ctx.bool('categoryLabels')) label(ctx, g, zero + (right ? -1 : 1) * ctx.num('labelColumn'), y, clip(ctx, r.name, right ? zero - ctx.num('labelColumn') : ctx.w - zero - ctx.num('labelColumn'), ctx.num('axisSize')), { size: ctx.num('axisSize'), fill: ctx.c.ink, at: right ? 'end' : 'start', v: 'mid', halo: 3 });
    });
    if (ctx.num('zeroWidth') > 0) el(ctx.root, 'line', { x1: zero, x2: zero, y1: box.y, y2: box.b, stroke: ctx.c.ink, 'stroke-width': ctx.sw(ctx.num('zeroWidth')), 'stroke-dasharray': ctx.bool('zeroDashed') ? '4 4' : undefined });
  },
});
