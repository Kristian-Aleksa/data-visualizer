import { defineChart } from '../../core/define';
import { area, clip, col, el, fade, hue, label, live, N, onFill, pop, settle, slots, smooth, trace, uniq, widest, type P } from '../shared/kit';

const demo: Record<string, number[]> = { Kestrel: [71, 78, 90, 104, 121, 140], Magpie: [96, 101, 99, 107, 112, 118], Plover: [88, 92, 103, 98, 101, 109], Wren: [104, 98, 91, 95, 92, 97], Heron: [63, 70, 76, 81, 88, 86], Swift: [82, 75, 70, 66, 71, 64] };
export default defineChart({
  id: 'H21', name: 'Relay Lanes', family: 'headline', kinds: ['ranking', 'time'],
  description: 'Thick lanes that swap places as the ranking changes, with the leader pulled forward.',
  card: { width: 760, chartHeight: 370 }, size: { w: 700, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 400, columns: [col('name', 'Item', 't', 'series'), col('period', 'Period', 't', 'x'), col('value', 'Value', 'n', 'value')] }] },
  defaultData: { rows: Object.entries(demo).flatMap(([name, v]) => v.map((value, i) => ({ name, period: `${['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'][i]}`, value }))) },
  text: { title: 'Kestrel comes from fifth to first', subtitle: 'Boats ranked by kilometres sailed each month', source: 'Sample data' },
  fields: [], supports: { categoryLabels: true, dataLabels: true }, paletteNeeds: ['categorical', 'highlight'], interactions: ['tooltip', 'hover-highlight'], animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ n: String(r.name), p: String(r.period), v: N(r.value) })), names = uniq(rows.map((r) => r.n)), ps = uniq(rows.map((r) => r.p)), side = widest(ctx, names, 13.5, 600, ctx.w * 0.2) + 26, box = area(26, 26, ctx.w - side, ctx.h - 4), S = slots(names.length, 60, box.h), X = (j: number) => (ps.length > 1 ? box.x + 14 + (j / (ps.length - 1)) * (box.w - 28) : box.x + box.w / 2), lane = Math.min(22, S.step * 0.46);
    const rank = (n: string, p: string) => rows.filter((r) => r.p === p).sort((a, b) => b.v - a.v).findIndex((r) => r.n === n), end = ps[ps.length - 1], order = [...names].sort((a, b) => rank(b, end) - rank(a, end)), Y = (k: number) => box.y + S.at(k);
    ps.forEach((p, j) => {
      el(ctx.root, 'line', { x1: X(j), x2: X(j), y1: box.y + 2, y2: box.b, stroke: ctx.c.grid, 'stroke-width': 1 }, fade(0));
      label(ctx, ctx.root, X(j), 12, p, { size: 12, at: 'middle' });
    });
    names.forEach((_, k) => label(ctx, ctx.root, 4, Y(k), k + 1, { size: 12, fill: ctx.c.faint, v: 'mid' }));
    order.forEach((n, q) => {
      const i = names.indexOf(n), last = rank(n, end), hot = last === 0, c = ctx.spot ? (hot ? ctx.c.accent : ctx.c.series[1 + (i % 3)]) : hue(ctx, i), pts = ps.map((p, j) => [X(j), rank(n, p)] as const).filter(([, k]) => k >= 0).map(([x, k]): P => [x, Y(k)]), ends = pts.length ? [[pts[0][0] - 7, pts[0][1]] as P, ...pts, [pts[pts.length - 1][0] + 7, pts[pts.length - 1][1]] as P] : pts, d = q * 0.1, g = live(el(ctx.root, 'g'), i, `${n}\n${ps.map((p) => `${p}: ${ctx.fmt(rows.find((r) => r.n === n && r.p === p)?.v ?? 0)}`).join('\n')}`);
      el(g, 'path', { d: smooth(ends), fill: 'none', stroke: ctx.c.card, 'stroke-width': lane + 6, 'stroke-linecap': 'round' }, trace(d, 1.1));
      el(g, 'path', { d: smooth(ends), fill: 'none', stroke: c, 'stroke-width': lane, 'stroke-linecap': 'round', 'stroke-opacity': ctx.spot && !hot ? 0.75 : 1 }, trace(d, 1.1));
      pts.forEach(([x, y], j) => {
        if (ctx.bool('dataLabels')) label(ctx, g, x, y, ctx.fmt(rows.find((r) => r.n === n && r.p === ps[j])?.v ?? 0), { size: Math.min(11, lane * 0.55), weight: 600, fill: onFill(ctx, c), at: 'middle', v: 'mid', enter: fade(d + 0.3 + j * 0.15) });
        else el(g, 'circle', { cx: x, cy: y, r: 2.5, fill: onFill(ctx, c) }, pop(d + 0.3 + j * 0.15));
      });
      if (ctx.bool('categoryLabels') && last >= 0) label(ctx, g, box.r + lane / 2 + 8, Y(last), clip(ctx, n, side - 16, 13.5, 600), { size: 13.5, weight: hot ? 700 : 500, fill: hot ? ctx.c.ink : ctx.c.soft, v: 'mid', enter: settle(d + 1, 0, -8) });
    });
  },
});
