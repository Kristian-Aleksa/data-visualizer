import { defineChart } from '../../core/define';
import type { Settings } from '../../core/types';
import { area, clip, col, el, fade, hue, label, link, live, N, noted, num, rise, settle, sum, uniq, widest, words } from '../shared/kit';

const note = (s: Settings) => `Bands are as thick as the ${s.measure} they carry.`;
const demo: [string, number[]][] = [['Rainwater', [22, 9, 4, 0]], ['Mains', [6, 21, 8, 5]], ['Well', [14, 3, 2, 0]], ['Recycled', [5, 0, 7, 3]]];
const uses = ['Garden', 'Kitchen', 'Laundry', 'Cleaning'];

export default defineChart({
  id: 'H20',
  name: 'Two-bank Flow',
  family: 'headline',
  kinds: ['flow'],
  description: 'Sources on one bank, uses on the other, with bands as thick as what moves between them.',
  card: { width: 700, chartHeight: 370 },
  size: { w: 640, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 400, columns: [col('source', 'From', 't', 'source'), col('target', 'To', 't', 'target'), col('value', 'Amount', 'n', 'weight', { min: 0 })] }] },
  defaultData: { rows: demo.flatMap(([source, v]) => v.map((value, i) => ({ source, target: uses[i], value }))).filter((r) => r.value) },
  text: { title: 'Rain waters the garden, not the tap', subtitle: 'Where the community house gets its water and where it goes', source: 'Sample data' },
  fields: [
    num('scale', 'Band thickness', 0.05, 1, 0.01, 1, { section: 'Bands', unit: 'of the room', help: 'At 1 the bands fill the height.' }),
    num('ribbonOpacity', 'Band opacity', 0.05, 1, 0.05, 0.5, { section: 'Bands' }),
    num('bend', 'Band bend', 0, 1, 0.05, 0.5, { section: 'Bands' }),
    num('gapLeft', 'Gap between sources', 0, 60, 1, 14, { section: 'Banks', unit: 'px' }),
    num('gapRight', 'Gap between targets', 0, 60, 1, 14, { section: 'Banks', unit: 'px' }),
    num('leftX', 'Left bank position', 0, 45, 1, 17, { section: 'Banks', unit: '%' }),
    num('rightX', 'Right bank position', 55, 100, 1, 83, { section: 'Banks', unit: '%' }),
    num('barWidth', 'Bank thickness', 1, 40, 1, 10, { section: 'Banks', unit: 'px' }),
    words('measure', 'What flows', 'litres', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), rows = ctx.rows.map((r) => ({ s: String(r.source), t: String(r.target), v: Math.max(0, N(r.value)) })), S = uniq(rows.map((r) => r.s)), T = uniq(rows.map((r) => r.t)), box = area(0, 4, ctx.w, nb.b - 4);
    const all = sum(rows.map((r) => r.v)) || 1, gL = Math.min(ctx.num('gapLeft'), (box.h * 0.5) / S.length), gR = Math.min(ctx.num('gapRight'), (box.h * 0.5) / T.length), k = ((box.h - Math.max(gL * (S.length - 1), gR * (T.length - 1))) / all) * ctx.num('scale');
    const bank = (names: string[], key: 's' | 't', gap: number) => {
      const size = names.map((n) => sum(rows.filter((r) => r[key] === n).map((r) => r.v)) * k), tall = sum(size) + gap * (names.length - 1);
      let y = box.y + (box.h - tall) / 2;
      return names.map((n, i) => {
        const at = y;
        y += size[i] + gap;
        return { n, y: at, h: size[i], used: 0 };
      });
    };
    const L = bank(S, 's', gL), R = bank(T, 't', gR), w = ctx.num('barWidth'), edge = (list: typeof L) => (ctx.bool('categoryLabels') ? widest(ctx, list.map((b) => b.n), 13, 600, ctx.w * 0.28) + 14 : 0), xl = Math.max((ctx.w * ctx.num('leftX')) / 100, edge(L)), xr = Math.min((ctx.w * ctx.num('rightX')) / 100, ctx.w - edge(R) - w);
    const lead = L.reduce((m, b, i) => (b.h > L[m].h ? i : m), 0), tint = (i: number) => (ctx.spot ? (i === lead ? ctx.c.accent : ctx.c.series[i % 4]) : hue(ctx, i)), web = el(ctx.root, 'g');
    S.forEach((s, i) => T.forEach((t, j) => {
      const v = sum(rows.filter((r) => r.s === s && r.t === t).map((r) => r.v)), h = v * k;
      if (!h) return;
      const a = L[i], b = R[j], y0 = a.y + a.used, y1 = b.y + b.used, bend = ctx.num('bend');
      a.used += h;
      b.used += h;
      const d = `${link(xl + w, y0, xr, y1, bend)}V${y1 + h}${link(xr, y1 + h, xl + w, y0 + h, bend).replace(/^M[^C]*/, '')}Z`;
      const n = el(web, 'path', { d, fill: tint(i), 'fill-opacity': ctx.num('ribbonOpacity'), 'data-cs-rel': `ms${i} mt${j}`, style: '--cs-dim:.1' }, fade(0.3 + i * 0.12, 0.7));
      n.tip = `${s} to ${t}: ${ctx.fmt(v)} ${ctx.str('measure')}`;
    }));
    const side = (list: typeof L, left: boolean) => list.forEach((b, i) => {
      const near = [left ? `ms${i}` : `mt${i}`, ...(left ? T : S).map((o, j) => (rows.some((r) => r.v > 0 && (left ? r.s === b.n && r.t === o : r.t === b.n && r.s === o)) ? `${left ? 'mt' : 'ms'}${j}` : '')).filter(Boolean)].join(' ');
      const total = b.h / k || 0, g = live(el(ctx.root, 'g', { 'data-cs-rel': near }), `${left ? 's' : 't'}${i}`, `${b.n}: ${ctx.fmt(Math.round(total * 100) / 100)} ${ctx.str('measure')}`), x = left ? xl : xr, mid = b.y + b.h / 2, at = left ? 'end' : 'start', tx = left ? xl - 12 : xr + w + 12, room = left ? tx - 2 : ctx.w - tx;
      el(g, 'rect', { x, y: b.y, width: w, height: Math.max(0.5, b.h), rx: Math.min(3, w / 2), fill: left ? tint(i) : ctx.c.ink }, rise(mid, 0.1 + i * 0.08, 0.6));
      const both = ctx.bool('dataLabels') && b.h > ctx.fs(26);
      if (ctx.bool('categoryLabels')) label(ctx, g, tx, both ? mid - ctx.fs(2) : mid, clip(ctx, both || !ctx.bool('dataLabels') ? b.n : `${b.n} ${ctx.fmt(Math.round(total * 100) / 100)}`, room, 13, 600), { size: 13, weight: 600, fill: ctx.c.ink, at, v: both ? 'base' : 'mid', enter: settle(0.4 + i * 0.08, 0, left ? 8 : -8) });
      if (both) label(ctx, g, tx, mid + ctx.fs(14), ctx.fmt(Math.round(total * 100) / 100), { size: 13, at, enter: settle(0.45 + i * 0.08, 0, left ? 8 : -8) });
    });
    side(L, true);
    side(R, false);
  },
});
