import { defineChart } from '../../core/define';
import { clip, col, el, fade, label, line, live, N, peak, least, pop, settle, shade, trace, widest, words, spread } from '../shared/kit';

export default defineChart({
  id: 'E18', name: 'Ski Slopes', family: 'essentials', kinds: ['comparison', 'ranking'],
  description: 'Two moments side by side, one run per item, so climbs and drops show at a glance.',
  card: { width: 640, chartHeight: 400 }, size: { w: 580, h: 400, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 24, columns: [col('name', 'Item', 't', 'label'), col('before', 'Before', 'n', 'value'), col('after', 'After', 'n', 'value')] }] },
  defaultData: { rows: [['Rye loaf', 34, 58], ['Croissant', 61, 52], ['Sourdough', 47, 75], ['Bagel', 40, 37], ['Cinnamon bun', 22, 46], ['White tin', 55, 29], ['Focaccia', 14, 21]].map(([name, before, after]) => ({ name, before, after })) },
  text: { title: 'Sourdough overtakes the croissant', subtitle: 'Sold per morning at the corner bakery, before and after the new oven', source: 'Sample data' },
  fields: [words('left', 'Left heading', 'Last winter', { section: 'Wording' }), words('right', 'Right heading', 'This winter', { section: 'Wording' })],
  supports: { dataLabels: true, categoryLabels: true }, paletteNeeds: ['highlight'], interactions: ['tooltip', 'hover-highlight'], animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ n: String(r.name), a: N(r.before), b: N(r.after) })), all = rows.flatMap((r) => [r.a, r.b]), lo = least(all, Infinity), hi = peak(all, -Infinity), side = widest(ctx, rows.map((r) => r.n), 13, 600, ctx.w * 0.26) + 46, x0 = side, x1 = ctx.w - side, Y = line(lo, hi, ctx.h - 14, 44);
    const best = rows.reduce((m, r, i) => (r.b - r.a > rows[m].b - rows[m].a ? i : m), 0), ya = spread(rows.map((r) => Y(r.a)), ctx.fs(13) * 1.35, 40, ctx.h - 8), yb = spread(rows.map((r) => Y(r.b)), ctx.fs(13) * 1.35, 40, ctx.h - 8);
    [[x0, ctx.str('left'), 'end'], [x1, ctx.str('right'), 'start']].forEach(([x, t, at]) => {
      el(ctx.root, 'line', { x1: x as number, x2: x as number, y1: 30, y2: ctx.h, stroke: ctx.c.wash, 'stroke-width': 10, 'stroke-linecap': 'round' }, trace(0, 0.6));
      label(ctx, ctx.root, (x as number) + (at === 'end' ? 6 : -6), 12, t as string, { size: 12, weight: 600, fill: ctx.c.ink, at: at as 'end' | 'start' });
    });
    rows.map((r, i) => ({ r, i })).sort((p, q) => Number(p.i === best) - Number(q.i === best)).forEach(({ r, i }) => {
      const up = r.b >= r.a, hot = i === best, c = hot ? ctx.c.accent : up ? (ctx.spot ? ctx.c.series[0] : shade(ctx, 4, 6)) : shade(ctx, 2, 6), d = 0.2 + i * 0.07, y0 = Y(r.a), y1 = Y(r.b), g = live(el(ctx.root, 'g'), i, `${r.n}\n${ctx.str('left')}: ${ctx.fmt(r.a)}\n${ctx.str('right')}: ${ctx.fmt(r.b)}`);
      // a run gets wider the further it moves
      const w = 1.2 + (Math.abs(r.b - r.a) / Math.max(1e-9, hi - lo)) * 9;
      el(g, 'path', { d: `M${x0} ${y0 - 1}C${x0 + (x1 - x0) * 0.45} ${y0 - 1} ${x1 - (x1 - x0) * 0.45} ${y1 - w / 2} ${x1} ${y1 - w / 2}V${y1 + w / 2}C${x1 - (x1 - x0) * 0.45} ${y1 + w / 2} ${x0 + (x1 - x0) * 0.45} ${y0 + 1} ${x0} ${y0 + 1}Z`, fill: c, 'fill-opacity': hot ? 1 : 0.85 }, { fx: 'reach', delay: d, dur: 0.8, ox: x0 });
      el(g, 'circle', { cx: x0, cy: y0, r: 4.5, fill: ctx.c.card, stroke: c, 'stroke-width': 2 }, pop(d));
      el(g, 'circle', { cx: x1, cy: y1, r: hot ? 7 : 5.5, fill: c, stroke: ctx.c.card, 'stroke-width': 1.5 }, pop(d + 0.6));
      const tone = hot || up ? ctx.c.ink : ctx.c.soft;
      if (ctx.bool('dataLabels')) {
        label(ctx, g, x0 - 14, ya[i], ctx.fmt(r.a), { size: 13, fill: ctx.c.soft, at: 'end', v: 'mid', enter: settle(d) });
        label(ctx, g, x1 + 14, yb[i], ctx.fmt(r.b), { size: hot ? 16 : 13, weight: 600, fill: hot ? ctx.c.accent : tone, v: 'mid', enter: settle(d + 0.6) });
      }
      if (ctx.bool('categoryLabels')) {
        label(ctx, g, x0 - 40, ya[i], clip(ctx, r.n, side - 44, 13), { size: 13, fill: ctx.c.soft, at: 'end', v: 'mid', enter: fade(d) });
        label(ctx, g, x1 + 40, yb[i], clip(ctx, r.n, side - 44, 13, 600), { size: 13, weight: hot ? 600 : 500, fill: tone, v: 'mid', enter: fade(d + 0.65) });
      }
    });
  },
});
