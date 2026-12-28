import { defineChart } from '../../core/define';
import { area, clip, col, el, fade, hue, label, legend, line, live, N, num, pop, settle, slots, smooth, tint, trace, words, type P } from '../shared/kit';

export default defineChart({
  id: 'S07',
  name: 'Character Line',
  family: 'story',
  kinds: ['comparison'],
  description: 'Pairs of opposite traits with one winding line through where you stand and marks for the others.',
  card: { width: 740, chartHeight: 370 },
  size: { w: 680, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 12, columns: [col('left', 'Left trait', 't', 'label'), col('right', 'Right trait', 't', 'label'), col('us', 'Us (%)', 'n', 'value', { min: 0, max: 100 }), ...['a', 'b', 'c'].map((k) => col(k, `Competitor ${k.toUpperCase()} (%)`, 'n', 'value', { min: 0, max: 100, required: false }))] }] },
  defaultData: { rows: [['Quiet', 'Lively', 74, 42, 58, 30], ['Plain', 'Ornate', 28, 51, 66, 44], ['Old-school', 'Modern', 61, 35, 40, 78], ['For regulars', 'For everyone', 83, 47, 69, 55], ['Pricey', 'Good value', 57, 38, 72, 64], ['Rushed', 'Unhurried', 79, 60, 33, 49]].map(([left, right, us, a, b, c]) => ({ left, right, us, a, b, c })) },
  text: { title: 'The character of our tearoom', subtitle: 'Where 200 guests place us between opposites, next to three rivals', source: 'Sample data' },
  fields: [
    words('usName', 'Our name', 'Our tearoom', { section: 'Names' }),
    words('competitorNames', 'Competitor names', 'Rose & Co, The Kettle, Station Café', { section: 'Names', help: 'Separated by commas, in the order of the columns.' }),
    words('legendText', 'Words after the legend', '', { section: 'Names', placeholder: 'None' }),
    tint('ribbonColor', 'Line colour', { section: 'Line' }),
    num('ribbonWidth', 'Line width', 0, 60, 0.5, 3.5, { section: 'Line', unit: 'px' }),
    num('ribbonOpacity', 'Line opacity', 0, 1, 0.05, 1, { section: 'Line' }),
    num('trackStart', 'Tracks start', 0, 45, 1, 21, { section: 'Layout', unit: '%' }),
    num('trackEnd', 'Tracks end', 55, 100, 1, 79, { section: 'Layout', unit: '%' }),
    num('rowPitch', 'Row spacing', 10, 120, 1, 56, { section: 'Layout', unit: 'px' }),
    num('usRadius', 'Our dot size', 1, 20, 0.5, 9.5, { section: 'Dots', unit: 'px' }),
    num('competitorRadius', 'Competitor mark size', 0.5, 14, 0.5, 5.5, { section: 'Dots', unit: 'px' }),
  ],
  supports: { categoryLabels: true, legend: true, grid: true, dataLabels: true },
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ l: String(r.left), r: String(r.right), us: N(r.us), o: ['a', 'b', 'c'].map((k) => (r[k] === null || r[k] === undefined || r[k] === '' ? null : N(r[k]))) })), rivals = ctx.str('competitorNames').split(',').map((s) => s.trim()), used = [0, 1, 2].filter((k) => rows.some((r) => r.o[k] !== null));
    const me = ctx.str('ribbonColor') || (ctx.spot ? ctx.c.accent : hue(ctx, 0)), rival = (k: number) => (ctx.spot ? ctx.c.series[k + 1] : hue(ctx, k + 1)), name = (k: number) => rivals[k] || `Competitor ${'ABC'[k]}`;
    const box = legend(ctx, area(0, 0, ctx.w, ctx.h), [{ text: ctx.str('usName'), fill: me, key: 'mus' }, ...used.map((k) => ({ text: name(k), ring: rival(k), key: `mc${k}` })), ...(ctx.str('legendText') ? [{ text: ctx.str('legendText') }] : [])], 'top', 11.5);
    const x0 = (ctx.w * ctx.num('trackStart')) / 100, x1 = (ctx.w * ctx.num('trackEnd')) / 100, X = line(0, 100, x0, x1), S = slots(rows.length, ctx.num('rowPitch'), box.h), Y = (i: number) => box.y + S.at(i);
    if (ctx.bool('showGrid')) el(ctx.root, 'line', { x1: X(50), x2: X(50), y1: Y(0) - S.step * 0.4, y2: Y(rows.length - 1) + S.step * 0.4, stroke: ctx.c.rule, 'stroke-width': 1, 'stroke-dasharray': '2 4' }, fade(0));
    rows.forEach((r, i) => {
      const y = Y(i);
      el(ctx.root, 'line', { x1: x0, x2: x1, y1: y, y2: y, stroke: ctx.c.wash, 'stroke-width': Math.min(12, S.step * 0.24), 'stroke-linecap': 'round' }, trace(i * 0.05, 0.6));
      if (!ctx.bool('categoryLabels')) return;
      label(ctx, ctx.root, x0 - 18, y, clip(ctx, r.l, x0 - 20, 13), { size: 13, weight: r.us < 50 ? 600 : 400, fill: r.us < 50 ? ctx.c.ink : ctx.c.soft, at: 'end', v: 'mid' });
      label(ctx, ctx.root, x1 + 18, y, clip(ctx, r.r, ctx.w - x1 - 20, 13), { size: 13, weight: r.us >= 50 ? 600 : 400, fill: r.us >= 50 ? ctx.c.ink : ctx.c.soft, v: 'mid' });
    });
    for (const k of used) rows.forEach((r, i) => {
      const v = r.o[k];
      if (v !== null) live(el(ctx.root, 'circle', { cx: X(v), cy: Y(i), r: ctx.num('competitorRadius'), fill: ctx.c.card, stroke: rival(k), 'stroke-width': ctx.sw(1.7) }, pop(0.3 + i * 0.05 + k * 0.06)), `c${k}`, `${name(k)}\n${r.l} to ${r.r}: ${ctx.fmt(v)}`);
    });
    // the line runs down the rows, so it is smoothed top to bottom and then turned back
    const turned = rows.map((r, i): P => [Y(i), X(r.us)]), d = smooth(turned).replace(/(-?[\d.]+) (-?[\d.]+)/g, '$2 $1');
    if (ctx.num('ribbonWidth') > 0 && rows.length > 1) live(el(ctx.root, 'path', { d, fill: 'none', stroke: me, 'stroke-width': ctx.num('ribbonWidth'), 'stroke-opacity': ctx.num('ribbonOpacity'), 'stroke-linecap': 'round' }, trace(0.4, 1.1)), 'us');
    rows.forEach((r, i) => {
      const g = live(el(ctx.root, 'g'), 'us', `${ctx.str('usName')}\n${r.l} to ${r.r}: ${ctx.fmt(r.us)}`), rad = ctx.num('usRadius');
      el(g, 'circle', { cx: X(r.us), cy: Y(i), r: rad, fill: me, stroke: ctx.c.card, 'stroke-width': 2.5 }, pop(0.6 + i * 0.12));
      if (ctx.bool('dataLabels')) label(ctx, g, X(r.us), Y(i) - rad - 5, ctx.fmt(r.us), { size: 11, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 3, enter: settle(0.75 + i * 0.12) });
    });
  },
});
