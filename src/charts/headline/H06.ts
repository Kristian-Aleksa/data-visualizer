import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { area, col, el, fadeFill, floor, gridY, label, legend, line, live, N, num, peak, progress, slots, smooth, tab, ticks, under, words, type P } from '../shared/kit';

const demo = Array.from({ length: 28 }, (_, i) => ({ label: String(i + 1), top: Math.round(130 + i * 6.5 + 46 * Math.sin(i / 3.2) + noise(i, 70) * 24), bottom: Math.round(Math.max(1, 6 + 9 * Math.sin(i / 2.1 + 2) + noise(i, 71) * 7)) }));

export default defineChart({
  id: 'H06',
  name: 'Shoreline',
  family: 'headline',
  kinds: ['lines', 'bars', 'time'],
  description: 'One measure rises above a shared timeline as an area while a second hangs beneath it as bars.',
  card: { width: 700, chartHeight: 350 },
  size: { w: 640, h: 350, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 2, maxRows: 400, columns: [col('label', 'Day', 't', 'label'), col('top', 'Above (area)', 'n', 'value'), col('bottom', 'Below (bars)', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo },
  text: { title: 'Rain empties the beach, sun fills it', subtitle: 'Visitors per day above the line, millimetres of rain below it', source: 'Sample data' },
  fields: [
    num('topHeight', 'Upper panel height', 10, 90, 1, 64, { section: 'Panels', unit: '%' }),
    num('bottomStart', 'Gap for the timeline', 0, 60, 1, 24, { section: 'Panels', unit: 'px' }),
    num('topMax', 'Lower scale maximum', 0, 1e9, 1, 0, { section: 'Panels', help: '0 = automatic.' }),
    num('barWidth', 'Bar width', 5, 100, 1, 62, { section: 'Bars', unit: '% of slot' }),
    num('barRadius', 'Bar tip rounding', 0, 20, 1, 4, { section: 'Bars', unit: 'px' }),
    num('smooth', 'Line smoothing', 0, 1, 0.05, 1, { section: 'Area' }),
    num('lineWidth', 'Line width', 0, 8, 0.1, 2.4, { section: 'Area', unit: 'px' }),
    num('areaStrength', 'Area shade at the top', 0, 1, 0.05, 0.3, { section: 'Area' }),
    num('labelEvery', 'Day label every', 1, 60, 1, 3, { section: 'Labels', unit: 'days' }),
    words('dayPrefix', 'Day label prefix', '', { section: 'Labels' }),
    words('topPrefix', 'Lower value prefix', '', { section: 'Labels' }),
    words('topSuffix', 'Lower value suffix', ' mm', { section: 'Labels' }),
    words('topName', 'Lower value in words', 'Rain', { section: 'Wording' }),
    words('bottomName', 'Upper value in words', 'Visitors', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, axes: true, grid: true, legend: true },
  paletteNeeds: ['highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: () => 1.9,
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ d: String(r.label), a: N(r.top), b: N(r.bottom) })), axes = ctx.bool('showAxes'), sea = ctx.spot ? ctx.c.accent : ctx.c.series[1], land = ctx.c.series[0];
    const all = legend(ctx, area(0, 0, ctx.w, ctx.h), [{ text: ctx.str('bottomName'), line: land }, { text: ctx.str('topName'), fill: sea }], 'top');
    const left = axes ? 40 : 0, mid = Math.min(all.h * 0.4, ctx.num('bottomStart')), split = all.y + 6 + (all.h - 12 - mid) * (ctx.num('topHeight') / 100);
    const up = area(left, all.y + 6, ctx.w, split), down = area(left, split + mid, ctx.w, all.b - 6);
    const S = slots(rows.length, up.w / rows.length, up.w), X = (i: number) => up.x + S.at(i), hi = peak(rows.map((r) => r.a), 1e-9) * 1.06, lo = Math.min(0, ...rows.map((r) => r.a)), low = ctx.num('topMax') || peak(rows.map((r) => r.b), 1e-9) * 1.05;
    const Y = line(lo, hi, up.b, up.y), Z = line(0, low, down.y, down.b);
    if (ctx.bool('showGrid') || axes) {
      ticks(lo, hi, 4).forEach((t) => t > lo && gridY(ctx, el(ctx.root, 'g', { opacity: 1 }), ctx.bool('showGrid') ? up : { ...up, r: up.x }, Y(t), axes ? ctx.fmt(t) : null));
      ticks(0, low, 2).forEach((t) => t > 0 && gridY(ctx, ctx.root, ctx.bool('showGrid') ? down : { ...down, r: down.x }, Z(t), axes ? `${ctx.str('topPrefix')}${ctx.fmt(t)}` : null));
    }
    const sweep = progress(ctx, 0, 1.4), pts = rows.map((r, i): P => [X(i), Y(r.a)]), defs = ctx.root.children.find((n) => n.tag === 'defs') ?? el(ctx.root, 'defs');
    const veil = el(defs, 'clipPath', { id: 'sweep' });
    el(veil, 'rect', { x: up.x - 6, y: 0, width: (up.w + 12) * sweep, height: ctx.h });
    const g = el(ctx.root, 'g', { 'clip-path': 'url(#sweep)' });
    if (ctx.num('areaStrength') > 0) el(g, 'path', { d: under(pts, up.b, ctx.num('smooth')), fill: fadeFill(ctx, land, ctx.num('areaStrength'), 0.03) });
    if (ctx.num('lineWidth') > 0) el(g, 'path', { d: smooth(pts, ctx.num('smooth')), fill: 'none', stroke: land, 'stroke-width': ctx.sw(ctx.num('lineWidth')), 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    floor(ctx, ctx.root, up.x, up.r, up.b, { fx: 'fade', delay: 0, dur: 0.3 });
    floor(ctx, ctx.root, down.x, down.r, down.y, { fx: 'fade', delay: 0, dur: 0.3 });
    rows.forEach((r, i) => {
      const w = S.step * (ctx.num('barWidth') / 100), h = Math.min(down.h, Z(r.b) - down.y) * progress(ctx, 0.3 + (i / rows.length) * 0.9, 0.6), k = live(el(ctx.root, 'g'), i, `${ctx.str('dayPrefix')}${r.d}\n${ctx.str('bottomName')}: ${ctx.fmt(r.a)}\n${ctx.str('topName')}: ${ctx.str('topPrefix')}${ctx.fmt(r.b)}${ctx.str('topSuffix')}`);
      el(k, 'path', { d: tab(X(i) - w / 2, down.y, w, h, ctx.num('barRadius'), 'down'), fill: sea });
      el(k, 'rect', { x: X(i) - S.step / 2, y: up.y, width: S.step, height: down.b - up.y, fill: 'transparent', 'data-cs-hit': 1 });
      if (ctx.bool('categoryLabels') && i % Math.round(ctx.num('labelEvery')) === 0 && mid > 8) label(ctx, ctx.root, X(i), (up.b + down.y) / 2, `${ctx.str('dayPrefix')}${r.d}`, { size: Math.min(10.5, mid * 0.6), at: 'middle', v: 'mid', fill: ctx.c.faint });
    });
  },
});
