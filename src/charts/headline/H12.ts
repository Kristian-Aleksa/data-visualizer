import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { area, clip, col, el, hue, label, live, N, num, peak, progress, slots, uniq, words, DOTS } from '../shared/kit';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const demo = DAYS.flatMap((row, d) => Array.from({ length: 18 }, (_, h) => {
  const am = 15 * Math.exp(-(((h - 2) / 1.6) ** 2)), pm = 17 * Math.exp(-(((h - 11.5) / 1.9) ** 2)), noon = 13 * Math.exp(-(((h - 7) / 3.4) ** 2));
  return { row, column: `${h + 6}:00`, value: Math.round((d < 5 ? am + pm + noon * 0.25 : noon * (d === 5 ? 1.2 : 0.8)) + noise(d * 24 + h, 90) * 2) };
}));

export default defineChart({
  id: 'H12',
  name: 'Sunrise Lanes',
  family: 'headline',
  kinds: ['heatmap', 'time'],
  description: 'One lane per day with half-discs rising from it, as big as the hour was busy.',
  card: { width: 700, chartHeight: 350 },
  size: { w: 640, h: 350, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 2000, columns: [col('row', 'Row', 't', 'category'), col('column', 'Column', 't', 'category'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo },
  text: { title: 'Two sunrises on a weekday, one at the weekend', subtitle: 'Bikes on the canal path per hour, by day of the week', source: 'Sample data' },
  fields: [
    num('dotScale', 'Half-disc size', 0.1, 4, 0.05, 1, { section: 'Half-discs', unit: '×', help: 'At 1 the busiest one fills its lane.' }),
    num('dotOpacity', 'Opacity', 0.05, 1, 0.05, 0.85, { section: 'Half-discs' }),
    num('quietRows', 'Second colour from row', 0, 30, 1, 5, { section: 'Half-discs', help: '0 = one colour for every row.' }),
    num('labelColumn', 'Row label column', 20, 200, 1, 46, { section: 'Layout', unit: 'px' }),
    num('rowGap', 'Gap between lanes', 0, 40, 1, 6, { section: 'Layout', unit: 'px' }),
    num('axisRoom', 'Room for hour labels', 0, 60, 1, 24, { section: 'Layout', unit: 'px' }),
    num('labelEvery', 'Hour label every', 1, 24, 1, 3, { section: 'Layout', unit: 'columns' }),
    num('rowDelay', 'Delay between rows', 0, 2000, 10, 110, { section: 'Timing', unit: 'ms' }),
    words('measure', 'What is counted', 'bikes', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, axes: true, hover: true },
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: (ctx) => 1.1 + (uniq(ctx.rows.map((r) => String(r.row))).length * ctx.num('rowDelay') * ctx.stagger) / 1000,
  draw(ctx) {
    const cells = ctx.rows.map((r) => ({ r: String(r.row), c: String(r.column), v: N(r.value) })), R = uniq(cells.map((c) => c.r)), C = uniq(cells.map((c) => c.c)), names = ctx.bool('categoryLabels'), axes = ctx.bool('showAxes');
    const box = area(names ? ctx.num('labelColumn') : 0, 2, ctx.w, ctx.h - (axes ? ctx.num('axisRoom') : 2)), S = slots(C.length, box.w / C.length, box.w), lane = box.h / R.length, tall = Math.max(1, lane - ctx.num('rowGap')), max = peak(cells.map((c) => c.v), 1e-9);
    if (axes) C.forEach((c, i) => {
      if (i % Math.round(ctx.num('labelEvery'))) return;
      const x = box.x + S.at(i);
      el(ctx.root, 'line', { x1: x, x2: x, y1: box.y, y2: box.b, stroke: ctx.c.rule, 'stroke-width': 0.9, 'stroke-dasharray': DOTS, 'stroke-linecap': 'round' });
      label(ctx, ctx.root, x, box.b + 8, c, { size: 10, at: 'middle', v: 'top', fill: ctx.c.faint });
    });
    const top = cells.reduce((a, b) => (b.v > a.v ? b : a));
    R.forEach((r, i) => {
      const y = box.y + lane * (i + 1), quiet = ctx.num('quietRows') > 0 && i >= ctx.num('quietRows'), g = el(ctx.root, 'g', { 'data-key': undefined }), fill = ctx.spot ? ctx.c.series[quiet ? 1 : 0] : hue(ctx, quiet ? 1 : 0);
      el(g, 'line', { x1: box.x, x2: box.r, y1: y, y2: y, stroke: ctx.c.rule, 'stroke-width': 1 });
      if (names) label(ctx, g, 0, y - tall * 0.28, clip(ctx, r, box.x - 6, 12), { size: 12, weight: 600, fill: ctx.c.ink, v: 'mid', attrs: { 'data-cs-rel': `m${i}` } });
      cells.filter((c) => c.r === r).forEach((c) => {
        const k = C.indexOf(c.c), p = progress(ctx, (i * ctx.num('rowDelay')) / 1000 + k * 0.02, 0.8), rad = tall * Math.sqrt(c.v / max) * ctx.num('dotScale') * p, x = box.x + S.at(k);
        if (rad <= 0.05) return;
        live(el(g, 'path', { d: `M${x - rad} ${y}A${rad} ${rad} 0 0 1 ${x + rad} ${y}Z`, fill: ctx.spot && c === top ? ctx.c.accent : fill, 'fill-opacity': ctx.num('dotOpacity') }), i, `${r}, ${c.c}: ${ctx.fmt(c.v)} ${ctx.str('measure')}`);
      });
    });
  },
});
