import { defineChart } from '../../core/define';
import { cubicOut } from '../../core/ease';
import { noise } from '../../core/rnd';
import { area, clamp, col, el, fadeFill, flag, gridY, label, line, N, num, smooth, textWidth, ticks, under, words, type P } from '../shared/kit';

const demo = (() => {
  let v = 41;
  return Array.from({ length: 110 }, (_, i) => ({ value: Math.round((v = Math.max(8, v + (noise(i, 120) - 0.47) * 9 + (i === 62 ? 26 : 0) - (v - 46) * 0.06)) * 10) / 10 }));
})();

export default defineChart({
  id: 'H15',
  name: 'Live Trace',
  family: 'headline',
  kinds: ['lines', 'time'],
  description: 'Readings arrive from the right and push the window along, with the newest one on a badge.',
  card: { width: 700, chartHeight: 310 },
  size: { w: 640, h: 310, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 2, maxRows: 5000, columns: [col('value', 'Reading', 'n', 'value')] }] },
  defaultData: { rows: demo },
  text: { title: 'The river gauge, as it happens', subtitle: 'Water level at the weir in centimetres, a new reading every minute', source: 'Sample data' },
  fields: [
    num('window', 'Readings in view', 5, 500, 1, 60, { section: 'Stream' }),
    num('every', 'New reading every', 50, 5000, 10, 160, { section: 'Stream', unit: 'ms' }),
    num('slide', 'Slide time', 0, 5000, 10, 160, { section: 'Stream', unit: 'ms' }),
    num('yMin', 'Scale from', -1e9, 1e9, 1, 0, { section: 'Scale' }),
    num('yMax', 'Scale to', -1e9, 1e9, 1, 80, { section: 'Scale' }),
    flag('autoRange', 'Widen the scale to fit the data', true, { section: 'Scale' }),
    num('smooth', 'Line smoothing', 0, 1, 0.05, 0.6, { section: 'Line' }),
    num('lineWidth', 'Line width', 0, 8, 0.1, 2.2, { section: 'Line', unit: 'px' }),
    num('areaStrength', 'Area shade at the top', 0, 1, 0.05, 0.22, { section: 'Line' }),
    words('badge', 'Badge text', 'Live', { section: 'Wording' }),
    words('measure', 'What is measured', 'Water level', { section: 'Wording' }),
  ],
  defaults: { numSuffix: ' cm' },
  supports: { dataLabels: true, axes: true, grid: true },
  paletteNeeds: ['highlight'],
  interactions: ['tooltip'],
  animation: 'self',
  naturalDuration: (ctx) => (Math.max(1, ctx.rows.length - Math.min(ctx.rows.length - 1, Math.round(ctx.num('window')))) * ctx.num('every') + ctx.num('slide')) / 1000,
  draw(ctx) {
    const v = ctx.rows.map((r) => N(r.value)), n = v.length, W = Math.min(n - 1, Math.round(ctx.num('window'))), every = ctx.num('every') / 1000, slide = Math.min(every, ctx.num('slide') / 1000);
    let lo = ctx.num('yMin'), hi = ctx.num('yMax');
    if (ctx.bool('autoRange')) [lo, hi] = [Math.min(lo, ...v), Math.max(hi, ...v)];
    if (hi === lo) hi = lo + 1;
    // head = index of the newest reading, moving smoothly while the window slides
    let head = n - 1;
    if (ctx.time !== Infinity) {
      const k = Math.floor(ctx.time / every), f = slide > 0 ? clamp((ctx.time - k * every) / slide, 0, 1) : 1;
      head = Math.min(n - 1, W + k + (ctx.ease ?? cubicOut)(f));
    }
    const axes = ctx.bool('showAxes'), tail = ctx.bool('dataLabels') ? 74 : 8, box = area(axes ? 42 : 0, 30, ctx.w - tail, ctx.h - 8), X = line(head - W, head, box.x, box.r), Y = line(lo, hi, box.b, box.y);
    for (const t of ticks(lo, hi, 4)) if (axes || ctx.bool('showGrid')) gridY(ctx, ctx.root, ctx.bool('showGrid') ? box : { ...box, r: box.x }, Y(t), axes ? ctx.fmt(t).replace(ctx.str('numSuffix'), '') : null, { solid: t === 0 });
    const a = Math.max(0, Math.floor(head - W)), b = Math.min(n - 1, Math.ceil(head)), pts = Array.from({ length: b - a + 1 }, (_, i): P => [X(a + i), Y(v[a + i])]);
    const whole = Math.floor(head), now = v[whole] + (v[Math.min(n - 1, whole + 1)] - v[whole]) * (head - whole), color = ctx.spot ? ctx.c.series[0] : ctx.c.series[0];
    const defs = ctx.root.children.find((k) => k.tag === 'defs') ?? el(ctx.root, 'defs'), cut = el(defs, 'clipPath', { id: 'window' });
    el(cut, 'rect', { x: box.x, y: 0, width: box.w, height: ctx.h });
    const g = el(ctx.root, 'g', { 'clip-path': 'url(#window)' });
    if (ctx.num('areaStrength') > 0) el(g, 'path', { d: under(pts, box.b, ctx.num('smooth')), fill: fadeFill(ctx, color, ctx.num('areaStrength'), 0) });
    if (ctx.num('lineWidth') > 0) el(g, 'path', { d: smooth(pts, ctx.num('smooth')), fill: 'none', stroke: color, 'stroke-width': ctx.sw(ctx.num('lineWidth')), 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    pts.forEach(([x], i) => {
      const h = el(ctx.root, 'rect', { x: x - box.w / W / 2, y: box.y, width: box.w / W, height: box.h, fill: 'transparent', 'data-cs-hit': 1 });
      h.tip = `${ctx.str('measure')}: ${ctx.fmt(v[a + i])}`;
    });
    const y = Y(now);
    el(ctx.root, 'line', { x1: box.x, x2: box.r, y1: y, y2: y, stroke: ctx.c.accent, 'stroke-width': 1, 'stroke-dasharray': '3 4', 'stroke-opacity': 0.7 });
    el(ctx.root, 'circle', { cx: box.r, cy: y, r: 5, fill: ctx.c.accent, stroke: ctx.c.card, 'stroke-width': 2 });
    if (ctx.bool('dataLabels')) {
      el(ctx.root, 'path', { d: `M${box.r + 9} ${y}l6 -13H${ctx.w - 4}a4 4 0 0 1 4 4v18a4 4 0 0 1 -4 4H${box.r + 15}Z`, fill: ctx.c.accent });
      const t = ctx.fmt(Math.round(now)), room = ctx.w - box.r - 24, s = Math.min(12.5, (12.5 * room) / textWidth(ctx, t, 12.5, 600));
      label(ctx, ctx.root, box.r + 18, y, t, { size: s, weight: 600, fill: ctx.c.card, v: 'mid' });
    }
    if (ctx.str('badge')) {
      const w = textWidth(ctx, ctx.str('badge'), 11, 600) + 30, beat = ctx.time === Infinity ? 1 : 0.45 + 0.55 * Math.abs(Math.cos(ctx.time * 3.2));
      el(ctx.root, 'rect', { x: 0, y: 0, width: w, height: 22, rx: 11, fill: ctx.c.wash });
      el(ctx.root, 'circle', { cx: 12, cy: 11, r: 4, fill: ctx.c.accent, opacity: beat });
      label(ctx, ctx.root, 21, 11, ctx.str('badge'), { size: 11, weight: 600, fill: ctx.c.ink, v: 'mid' });
    }
  },
});
