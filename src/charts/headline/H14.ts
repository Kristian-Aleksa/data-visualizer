import { defineChart } from '../../core/define';
import { cubicInOut, linear } from '../../core/ease';
import { area, clamp, clip, col, el, flag, hue, label, live, N, num, onFill, tab, textWidth, uniq } from '../shared/kit';

const items: [string, number[]][] = [
  ['Vinyl', [12, 18, 27, 39, 54, 71, 88, 103]], ['CDs', [96, 88, 76, 63, 51, 42, 36, 31]], ['Cassettes', [3, 5, 8, 14, 21, 26, 34, 47]], ['Downloads', [64, 72, 69, 58, 44, 33, 24, 18]],
  ['T-shirts', [22, 29, 37, 44, 58, 62, 74, 81]], ['Posters', [18, 21, 20, 26, 31, 38, 41, 44]], ['Sheet music', [28, 27, 30, 29, 33, 31, 35, 33]],
];

export default defineChart({
  id: 'H14',
  name: 'Overtake',
  family: 'headline',
  kinds: ['bars', 'ranking', 'time'],
  description: 'A bar race with names riding inside the bars and a timeline underneath.',
  card: { width: 700, chartHeight: 380 },
  size: { w: 640, h: 380, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 5000, columns: [col('period', 'Period', 't', 'date'), col('item', 'Item', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: Array.from({ length: 8 }, (_, y) => items.map(([item, v]) => ({ period: String(2019 + y), item, value: v[y] }))).flat() },
  text: { title: 'Vinyl laps the CD rack', subtitle: 'Sales at one record shop, in thousands of euros per year', source: 'Sample data' },
  fields: [
    num('perPeriod', 'Time per period', 0.2, 10, 0.1, 1.2, { section: 'Timing', unit: 's' }),
    num('glide', 'Glide time', 0, 10, 0.1, 1.2, { section: 'Timing', unit: 's', help: 'How much of each period the bars spend moving.' }),
    num('swap', 'Row swap time', 0, 3, 0.05, 0.4, { section: 'Timing', unit: 's' }),
    num('barGap', 'Gap between bars', 0, 90, 1, 16, { section: 'Bars', unit: '% of row' }),
    num('radius', 'Bar rounding', 0, 99, 1, 6, { section: 'Bars', unit: 'px' }),
    num('rowsShown', 'Rows shown', 1, 40, 1, 7, { section: 'Bars' }),
    num('labelColumn', 'Name inset', 0, 60, 1, 12, { section: 'Labels', unit: 'px' }),
    num('rightMargin', 'Right margin', 0, 200, 1, 62, { section: 'Labels', unit: 'px' }),
    flag('watermark', 'Big period number', true, { section: 'Labels' }),
    num('watermarkSize', 'Period number size', 10, 120, 1, 46, { section: 'Labels', unit: 'px' }),
    flag('showTimeline', 'Timeline', true, { section: 'Labels' }),
  ],
  defaults: { numPrefix: '€', numSuffix: 'k' },
  supports: { dataLabels: true, categoryLabels: true },
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: (ctx) => Math.max(1, uniq(ctx.rows.map((r) => String(r.period))).length - 1) * ctx.num('perPeriod') + 0.8,
  draw(ctx) {
    const T = uniq(ctx.rows.map((r) => String(r.period))), names = uniq(ctx.rows.map((r) => String(r.item))), last = T.length - 1;
    const at = new Map(ctx.rows.map((r) => [`${r.period}|${r.item}`, N(r.value)])), table = names.map((n) => T.map((p) => at.get(`${p}|${n}`) ?? 0));
    const per = ctx.num('perPeriod'), clock = ctx.time === Infinity ? Infinity : Math.max(0, ctx.time - 0.4);
    /** Place on the timeline (0..last) after `t` seconds. */
    const place = (t: number) => {
      if (t >= last * per) return last;
      const k = Math.floor(t / per), share = ctx.num('glide') <= 0 ? 0 : clamp(((t - k * per) / per) * (per / Math.min(per, ctx.num('glide'))), 0, 1);
      return k + (ctx.ease ?? linear)(share);
    };
    const value = (i: number, w: number) => {
      const k = Math.min(last, Math.floor(w)), f = w - k;
      return table[i][k] + (table[i][Math.min(last, k + 1)] - table[i][k]) * f;
    };
    const rankAt = (t: number) => {
      const w = place(Math.max(0, t)), o = names.map((_, i) => i).sort((a, b) => value(b, w) - value(a, w) || a - b), r: number[] = [];
      o.forEach((i, k) => (r[i] = k));
      return r;
    };
    const now = clock === Infinity ? last : place(clock), swap = ctx.num('swap');
    // a bar's row is the average of its recent ranks, so overtaking looks like sliding past
    const ranks = rankAt(clock === Infinity ? last * per : clock), rows = [...ranks];
    if (clock !== Infinity && swap > 0) {
      const n = 8, past = Array.from({ length: n }, (_, k) => rankAt(clock - (swap * (k + 0.5)) / n));
      names.forEach((_, i) => {
        const mean = past.reduce((s, r) => s + r[i], 0) / n, lo = Math.floor(mean);
        rows[i] = lo + cubicInOut(mean - lo);
      });
    }
    const timeline = ctx.bool('showTimeline') && last > 0, box = area(0, 0, ctx.w - ctx.num('rightMargin'), ctx.h - (timeline ? 40 : 2)), shown = Math.min(names.length, Math.round(ctx.num('rowsShown'))), lane = box.h / shown, h = lane * (1 - ctx.num('barGap') / 100);
    const max = Math.max(1e-9, ...names.map((_, i) => value(i, now))), arrive = ctx.time === Infinity ? 1 : clamp(ctx.time / 0.4, 0, 1);
    if (ctx.bool('watermark')) label(ctx, ctx.root, ctx.w, box.b - 8, T[Math.min(last, Math.round(now))], { size: ctx.num('watermarkSize'), weight: 700, fill: ctx.c.wash === ctx.c.card ? ctx.c.grid : ctx.c.rule, at: 'end' });
    names.map((_, i) => i).filter((i) => rows[i] < shown).sort((a, b) => rows[b] - rows[a]).forEach((i) => {
      const v = value(i, now), w = (v / max) * box.w * arrive, y = box.y + rows[i] * lane + (lane - h) / 2, fill = ctx.spot ? (ranks[i] === 0 ? ctx.c.accent : ctx.c.series[i % 4]) : hue(ctx, i), o = rows[i] > shown - 1 ? 1 - (rows[i] - shown + 1) : 1;
      const g = live(el(ctx.root, 'g', { opacity: o < 1 ? o : undefined }), i, `${names[i]}: ${ctx.fmt(Math.round(v * 10) / 10)}\n${T[Math.min(last, Math.round(now))]}, place ${ranks[i] + 1}`), size = Math.min(14, h * 0.46);
      el(g, 'path', { d: tab(0, y, w, h, ctx.num('radius'), 'right'), fill });
      const inset = ctx.num('labelColumn'), nw = textWidth(ctx, names[i], size, 600), inside = nw + inset * 2 < w, val = ctx.fmt(Number.isInteger(table[i][0]) ? Math.round(v) : Math.round(v * 10) / 10);
      if (ctx.bool('categoryLabels')) label(ctx, g, inside ? w - inset : w + 8, y + h / 2, clip(ctx, names[i], ctx.w * 0.5, size, 600), { size, weight: 600, fill: inside ? onFill(ctx, fill) : ctx.c.ink, at: inside ? 'end' : 'start', v: 'mid', halo: inside ? undefined : 3 });
      if (ctx.bool('dataLabels')) label(ctx, g, w + 8 + (inside || !ctx.bool('categoryLabels') ? 0 : nw + 8), y + h / 2, val, { size, weight: 500, fill: ctx.c.soft, v: 'mid', halo: 3 });
    });
    if (timeline) {
      const y = ctx.h - 24, X = (k: number) => 6 + (k / last) * (ctx.w - 12);
      el(ctx.root, 'line', { x1: X(0), x2: X(last), y1: y, y2: y, stroke: ctx.c.rule, 'stroke-width': 2, 'stroke-linecap': 'round' });
      if (now > 0) el(ctx.root, 'line', { x1: X(0), x2: X(now), y1: y, y2: y, stroke: ctx.c.ink, 'stroke-width': 2, 'stroke-linecap': 'round' });
      const every = Math.ceil(T.length / Math.max(1, Math.floor(ctx.w / 56)));
      T.forEach((p, k) => {
        el(ctx.root, 'circle', { cx: X(k), cy: y, r: 3, fill: k <= now + 1e-6 ? ctx.c.ink : ctx.c.card, stroke: k <= now + 1e-6 ? ctx.c.ink : ctx.c.rule, 'stroke-width': 1.4 });
        if (k % every === 0) label(ctx, ctx.root, k === 0 ? 0 : k === last ? ctx.w : X(k), y + 9, p, { size: 10.5, at: k === 0 ? 'start' : k === last ? 'end' : 'middle', v: 'top', fill: Math.round(now) === k ? ctx.c.ink : ctx.c.faint });
      });
    }
  },
});
