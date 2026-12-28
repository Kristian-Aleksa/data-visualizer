import { defineChart } from '../../core/define';
import type { Row, Settings } from '../../core/types';
import { clip, col, el, fade, flag, label, line, live, N, noted, num, pop, settle, smooth, trace, uniq, words, type P } from '../shared/kit';

const demo: Record<string, number[]> = { Willow: [310, 12, 8.4, 41], Aspen: [180, 9, 7.1, 58], Rowan: [240, 16, 8.9, 33], Hazel: [150, 6, 6.2, 72], Juniper: [420, 21, 9.3, 18], Birch: [205, 14, 7.8, 47], Maple: [365, 11, 6.9, 29], Alder: [130, 8, 7.4, 66], Larch: [275, 19, 8.1, 38], Elder: [160, 18, 9, 61], Yew: [395, 7, 7.6, 22] };
const axes = [['Price', '€ a night', 'lower'], ['Garden', 'm² per guest', 'higher'], ['Rating', 'out of 10', 'higher'], ['Free nights', 'left in June', 'higher']];

/** The item that comes out best on average, each axis scaled 0–1 and turned so more is better. */
function winner(items: string[], A: { lo: number; hi: number; up: boolean; at: Map<string, number> }[]): string | null {
  let best: string | null = null, top = -Infinity;
  for (const it of items) {
    const s = A.map((a) => {
      const v = a.at.get(it);
      return v === undefined ? null : a.up ? (v - a.lo) / (a.hi - a.lo || 1) : (a.hi - v) / (a.hi - a.lo || 1);
    }).filter((v): v is number => v !== null), mean = s.length ? s.reduce((x, y) => x + y, 0) / A.length : -Infinity;
    if (mean > top) [top, best] = [mean, it];
  }
  return best;
}
const note = (s: Settings) => `One line per item; up is always better.${s.showWinner && !s.pick ? ' The strong line does best overall.' : ''}`;

export default defineChart({
  id: 'S19',
  name: 'Loom',
  family: 'story',
  kinds: ['comparison', 'lines'],
  description: 'Many measures side by side, one thread per item, with the best all-rounder pulled forward.',
  card: { width: 780, chartHeight: 390 },
  size: { w: 720, h: 390, responsive: true },
  dataSchema: { tables: [
    { key: 'rows', label: 'Values', minRows: 1, maxRows: 2000, columns: [col('item', 'Item', 't', 'label'), col('axis', 'Axis', 't', 'category'), col('value', 'Value', 'n', 'value')] },
    { key: 'axes', label: 'Axes', minRows: 0, maxRows: 12, columns: [col('axis', 'Axis', 't', 'category'), col('min', 'Lowest', 'n', 'value', { required: false }), col('max', 'Highest', 'n', 'value', { required: false }), col('better', 'Better is', 't', undefined, { required: false, help: '“higher” or “lower”. Lower-is-better axes are turned over.' })] },
  ] },
  defaultData: { rows: Object.entries(demo).flatMap(([item, v]) => v.map((value, i) => ({ item, axis: `${axes[i][0]}, ${axes[i][1]}`, value }))), axes: axes.map(([a, u, better]) => ({ axis: `${a}, ${u}`, min: null, max: null, better })) as Row[] },
  text: { title: 'Which cabin should we book?', subtitle: 'Eleven cabins compared on four things that matter', source: 'Sample data' },
  fields: [
    words('pick', 'Item to pull forward', '', { section: 'Winner', placeholder: 'The best all-rounder' }),
    flag('showWinner', 'Pull one item forward', true, { section: 'Winner' }),
    num('winnerWidth', 'Its line width', 0.1, 12, 0.1, 4, { section: 'Winner', unit: 'px' }),
    num('lineWidth', 'Other lines width', 0.1, 6, 0.1, 1.5, { section: 'Lines', unit: 'px' }),
    num('lineOpacity', 'Other lines opacity', 0, 1, 0.05, 0.75, { section: 'Lines' }),
    num('curve', 'Line bend', 0, 1, 0.05, 1, { section: 'Lines' }),
    num('axisStart', 'First axis', 0, 45, 1, 9, { section: 'Layout', unit: '%' }),
    num('axisEnd', 'Last axis', 55, 100, 1, 85, { section: 'Layout', unit: '%' }),
  ],
  supports: { categoryLabels: true, dataLabels: true, axes: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), raw = (ctx.data.rows ?? []).map((r) => ({ i: String(r.item), a: String(r.axis), v: N(r.value) })), spec = new Map((ctx.data.axes ?? []).map((r) => [String(r.axis), r])), items = uniq(raw.map((r) => r.i)), order = uniq([...(ctx.data.axes ?? []).map((r) => String(r.axis)), ...raw.map((r) => r.a)]).filter((a) => raw.some((r) => r.a === a));
    const given = (v: unknown) => v !== null && v !== undefined && v !== '';
    const A = order.map((name) => {
      const at = new Map(raw.filter((r) => r.a === name).map((r) => [r.i, r.v])), v = [...at.values()], s = spec.get(name), pad = (Math.max(...v) - Math.min(...v) || Math.abs(v[0]) || 1) * 0.06, lo = given(s?.min) ? N(s!.min) : Math.min(...v) - pad, hi = given(s?.max) ? N(s!.max) : Math.max(...v) + pad;
      return { name, at, lo, hi: hi > lo ? hi : lo + 1, up: !/^(low|less|small|min)/i.test(String(s?.better ?? '')) };
    });
    const names = ctx.bool('categoryLabels'), top = names ? ctx.fs(13) * 2.5 + 10 : 10, bottom = nb.b - 10, x0 = (ctx.w * ctx.num('axisStart')) / 100, x1 = (ctx.w * ctx.num('axisEnd')) / 100, X = (k: number) => (A.length > 1 ? x0 + ((x1 - x0) * k) / (A.length - 1) : (x0 + x1) / 2), Y = A.map((a) => (a.up ? line(a.lo, a.hi, bottom, top) : line(a.hi, a.lo, bottom, top)));
    const typed = ctx.str('pick').trim().toLowerCase(), hero = !ctx.bool('showWinner') ? null : typed ? items.find((i) => i.toLowerCase() === typed) ?? null : winner(items, A);
    A.forEach((a, k) => {
      const x = X(k);
      el(ctx.root, 'line', { x1: x, x2: x, y1: top, y2: bottom, stroke: ctx.c.wash, 'stroke-width': 12, 'stroke-linecap': 'round' }, trace(k * 0.08, 0.6));
      if (names) {
        const [title, ...unit] = a.name.split(',');
        label(ctx, ctx.root, x, ctx.fs(13) * 0.8, clip(ctx, title, 130, 13, 600), { size: 13, weight: 600, fill: ctx.c.ink, at: 'middle', enter: settle(k * 0.08) });
        if (unit.length) label(ctx, ctx.root, x, ctx.fs(13) * 0.8 + ctx.fs(14.5), clip(ctx, unit.join(',').trim(), 130, 11), { size: 11, fill: ctx.c.faint, at: 'middle', enter: settle(k * 0.08) });
      }
      if (ctx.bool('showAxes')) {
        const vs = [...a.at.values()], ends = [Math.max(...vs), Math.min(...vs)];
        ends.forEach((v) => label(ctx, ctx.root, x + 11, Y[k](v), ctx.fmt(v), { size: 10, fill: ctx.c.faint, v: 'mid', halo: 3, enter: fade(0.3 + k * 0.08) }));
      }
    });
    [...items].sort((a, b) => Number(a === hero) - Number(b === hero)).forEach((it, i) => {
      const hot = it === hero, idx = items.indexOf(it), pts = A.map((a, k) => (a.at.has(it) ? ([X(k), Y[k](a.at.get(it)!)] as P) : null)).filter((p): p is P => p !== null), color = hot ? ctx.c.accent : ctx.spot ? ctx.c.series[1] : ctx.c.seq[2], d = hot ? 0.7 : 0.15 + i * 0.04;
      const g = live(el(ctx.root, 'g'), idx, `${it}\n${A.filter((a) => a.at.has(it)).map((a) => `${a.name.split(',')[0]}: ${ctx.fmt(a.at.get(it)!)}`).join('\n')}`);
      if (hot) el(g, 'path', { d: smooth(pts, ctx.num('curve')), fill: 'none', stroke: ctx.c.card, 'stroke-width': ctx.num('winnerWidth') + 5, 'stroke-linecap': 'round' }, trace(d, 1));
      el(g, 'path', { d: smooth(pts, ctx.num('curve')), fill: 'none', stroke: color, 'stroke-width': hot ? ctx.num('winnerWidth') : ctx.sw(ctx.num('lineWidth')), 'stroke-opacity': hot ? 1 : ctx.num('lineOpacity'), 'stroke-linecap': 'round' }, trace(d, 1));
      pts.forEach(([x, y], k) => el(g, 'circle', { cx: x, cy: y, r: hot ? ctx.num('winnerWidth') * 1.3 + 1 : 2.6, fill: color, stroke: hot ? ctx.c.card : undefined, 'stroke-width': hot ? 2 : undefined }, pop(d + 0.2 + k * 0.2, 0.35)));
      const end = pts[pts.length - 1];
      if (hot && ctx.bool('dataLabels') && end) label(ctx, g, end[0] + 16, end[1], clip(ctx, it, ctx.w - end[0] - 16, 15, 600), { size: 15, weight: 600, fill: ctx.c.ink, v: 'mid', halo: 4, enter: settle(1.6, 0, -10) });
    });
  },
});
