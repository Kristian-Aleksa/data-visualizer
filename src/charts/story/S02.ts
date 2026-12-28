import { defineChart } from '../../core/define';
import { col, clip, el, fade, flag, label, live, N, num, peak, pop, settle, shade, slots, trace, words } from '../shared/kit';

const demo: [string, number][] = [['Gloves', 34], ['Umbrellas', 28], ['Keys', 23], ['Phones', 19], ['Books', 16], ['Scarves', 14], ['Hats', 11], ['Bottles', 9], ['Glasses', 8], ['Wallets', 6], ['Toys', 5], ['Chargers', 4], ['Shoes', 2], ['A tuba', 1]];

export default defineChart({
  id: 'S02',
  name: 'Bead Curtain',
  family: 'story',
  kinds: ['bars', 'ranking'],
  description: 'Strings of beads hang from a rail, one bead per count, with the total on the last bead.',
  card: { width: 720, chartHeight: 370, dark: true },
  size: { w: 660, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 40, columns: [col('label', 'Category', 't', 'label'), col('value', 'Count', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo.map(([label, value]) => ({ label, value })) },
  text: { title: 'Left behind on the night train', subtitle: 'Lost property handed in over one winter; every bead is one find', source: 'Sample data' },
  fields: [
    num('unitValue', 'Count per bead', 0.01, 10000, 0.01, 1, { section: 'Beads' }),
    num('dotPitch', 'Bead spacing', 2, 40, 0.5, 13, { section: 'Beads', unit: 'px' }),
    num('dotRadius', 'Bead size', 0.5, 14, 0.1, 3.4, { section: 'Beads', unit: 'px' }),
    num('topRadius', 'Last bead size', 0.5, 20, 0.5, 12, { section: 'Beads', unit: 'px' }),
    num('bandSize', 'Shade step every', 1, 10000, 1, 5, { section: 'Beads', unit: 'beads', help: 'Beads grow brighter in steps down the string.' }),
    flag('sortAsc', 'Longest strings first', true, { section: 'Strings' }),
    num('columnPitch', 'String spacing', 4, 120, 1, 47, { section: 'Strings', unit: 'px' }),
    num('slope', 'Rail slope per string', -20, 20, 0.5, 0, { section: 'Strings', unit: 'px' }),
    flag('autoFit', 'Shrink to fit many or long strings', true, { section: 'Strings' }),
    words('unit', 'What is counted', 'items', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, grid: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    let rows = ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) }));
    if (ctx.bool('sortAsc')) rows = [...rows].sort((a, b) => b.v - a.v);
    const fit = ctx.bool('autoFit'), S = slots(rows.length, ctx.num('columnPitch'), ctx.w, fit), most = peak(rows.map((r) => r.v / ctx.num('unitValue')), 1), names = ctx.bool('categoryLabels'), slope = ctx.num('slope'), drop = Math.abs(slope) * (rows.length - 1);
    const railY = names ? ctx.fs(11) * 2 + 20 : 8, last = Math.min(ctx.num('topRadius'), S.step * 0.44), room = ctx.h - railY - last - 10 - drop, step = fit ? Math.min(ctx.num('dotPitch'), room / (most + 0.6)) : ctx.num('dotPitch'), r0 = Math.min(ctx.num('dotRadius'), step * 0.46, S.step * 0.4), Y = (i: number) => railY + (slope < 0 ? drop : 0) + slope * i;
    if (ctx.bool('showGrid')) el(ctx.root, 'line', { x1: S.at(0) - S.step / 2, x2: S.at(rows.length - 1) + S.step / 2, y1: Y(0), y2: Y(rows.length - 1), stroke: ctx.c.soft, 'stroke-width': ctx.sw(2), 'stroke-linecap': 'round' }, trace(0, 0.7));
    rows.forEach((r, i) => {
      const x = S.at(i), y0 = Y(i), n = Math.min(600, Math.round(r.v / ctx.num('unitValue'))), end = y0 + step * n + last * 0.55, d = 0.15 + i * 0.05, hot = i === 0 && r.v === peak(rows.map((k) => k.v));
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)} ${ctx.str('unit')}`);
      el(g, 'line', { x1: x, x2: x, y1: y0, y2: end, stroke: ctx.c.rule, 'stroke-width': 1 }, trace(d, 0.7));
      for (let k = 1; k < n; k++) el(g, 'circle', { cx: x, cy: y0 + step * k, r: r0, fill: hot && ctx.spot ? ctx.c.accent : shade(ctx, Math.min(ctx.spot ? 4 : 4.4, 1.4 + Math.floor((k - 1) / ctx.num('bandSize')) * 0.5), 6) }, pop(d + k * 0.018, 0.3));
      if (n > 0) el(g, 'circle', { cx: x, cy: end, r: last, fill: hot ? ctx.c.accent : ctx.spot ? ctx.c.series[0] : shade(ctx, 5, 6) }, pop(d + n * 0.018 + 0.1, 0.5));
      if (n > 0 && ctx.bool('dataLabels')) label(ctx, g, x, end, ctx.fmt(r.v), { size: Math.min(12, last), weight: 700, fill: ctx.c.card, at: 'middle', v: 'mid', enter: fade(d + n * 0.018 + 0.3) });
      if (names) {
        const tight = S.step < 40;
        label(ctx, g, x, y0 - 9 - (tight || i % 2 ? 0 : ctx.fs(11) + 3), clip(ctx, r.name, tight ? 60 : S.step * 1.9, 11), { size: 11, at: tight ? 'start' : 'middle', turn: tight ? -45 : undefined, fill: hot ? ctx.c.ink : ctx.c.soft, enter: settle(d, 6) });
      }
    });
  },
});
