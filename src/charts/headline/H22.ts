import { mix } from '../../core/color';
import { defineChart } from '../../core/define';
import { clip, col, el, fade, label, line, live, N, peak, least, pop, settle, slots, smooth, trace, under, type P } from '../shared/kit';

const wave = (a: number, b: number, w: number) => Array.from({ length: 12 }, (_, i) => Math.round((a + ((b - a) * i) / 11 + Math.sin(i * 1.7 + a) * w) * 10) / 10).join(', ');
export default defineChart({
  id: 'H22', name: 'Departure Board', family: 'headline', kinds: ['comparison', 'time'],
  description: 'Your key numbers on a station board: the figure, the change and a small trend for each.',
  card: { width: 820, chartHeight: 370, dark: true }, size: { w: 760, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 10, columns: [col('metric', 'Measure', 't', 'label'), col('now', 'Now', 'n', 'value'), col('before', 'Before', 'n', 'value'), col('trend', 'Trend (numbers, commas)', 't', undefined, { required: false }), col('unit', 'Unit', 't', undefined, { required: false }), col('good', 'Good is', 't', undefined, { required: false, help: '“up” or “down”.' })] }] },
  defaultData: { rows: [['Tickets sold', 8420, 7610, wave(61, 84, 4), '', 'up'], ['Trains on time', 93, 88, wave(86, 93, 2), '%', 'up'], ['Average delay', 6, 9, wave(10, 6, 1), 'min', 'down'], ['Lost umbrellas', 214, 167, wave(150, 214, 14), '', 'down'], ['Coffees at platform 3', 1305, 1290, wave(125, 130, 6), '', 'up']].map(([metric, now, before, trend, unit, good]) => ({ metric, now, before, trend, unit, good })) },
  text: { title: 'The station this week', subtitle: 'Compared with last week, with the last twelve weeks on the right', source: 'Sample data' },
  fields: [], supports: { categoryLabels: true, dataLabels: true }, paletteNeeds: ['highlight'], interactions: ['tooltip', 'hover-highlight'], animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ m: String(r.metric), now: N(r.now), was: N(r.before), t: String(r.trend ?? '').split(/[,;\s]+/).map(Number).filter((v) => Number.isFinite(v)), u: String(r.unit ?? ''), down: /^(d|l|f)/i.test(String(r.good ?? '')) })), S = slots(rows.length, 84, ctx.h), h = S.step, tile = Math.min(28, ctx.w * 0.036), th = Math.min(h * 0.62, tile * 1.5), digits = peak(rows.map((r) => ctx.fmt(r.now).replace(/,/g, '').length)), wide = ctx.w > 560, x1 = wide ? Math.min(230, ctx.w * 0.31) : ctx.w * 0.34, x2 = x1 + digits * (tile + 3) + 58, tw = Math.max(40, ctx.w - x2 - 98), good = ctx.spot ? ctx.c.ink : ctx.c.series[0], bad = ctx.c.accent;
    rows.forEach((r, i) => {
      const y = S.at(i), change = r.was ? ((r.now - r.was) / Math.abs(r.was)) * 100 : 0, fine = r.down ? change <= 0 : change >= 0, c = fine ? good : bad, d = i * 0.12, g = live(el(ctx.root, 'g'), i, `${r.m}\n${ctx.fmt(r.now)} ${r.u}, was ${ctx.fmt(r.was)}`), raw = ctx.fmt(r.now), text = raw.replace(/,/g, '').padStart(digits, ' '), commas = new Set([...raw].flatMap((ch, k) => (ch === ',' ? [digits - raw.slice(k + 1).replace(/,/g, '').length] : [])));
      if (i) el(ctx.root, 'line', { x1: 0, x2: ctx.w, y1: y - h / 2, y2: y - h / 2, stroke: ctx.c.grid, 'stroke-width': 1 });
      if (ctx.bool('categoryLabels')) label(ctx, g, 0, y, clip(ctx, r.m, x1 - 16, 15, 500), { size: 15, weight: 500, fill: ctx.c.ink, v: 'mid', enter: settle(d) });
      [...text].forEach((ch, k) => {
        const x = x1 + k * (tile + 3), e = pop(d + 0.1 + k * 0.05, 0.35), f = el(g, 'g', {}, e), face = mix(ctx.c.wash, ctx.c.ink, ch.trim() ? 0.09 : 0.01);
        el(f, 'rect', { x, y: y - th / 2, width: tile, height: th, rx: 4, fill: face });
        el(f, 'rect', { x, y: y - th / 2, width: tile, height: th / 2, rx: 4, fill: mix(face, ctx.c.ink, 0.05) });
        if (ch.trim()) label(ctx, f, x + tile / 2, y, ch, { size: th * 0.68, weight: 600, fill: ctx.c.ink, at: 'middle', v: 'mid' });
        // the split across the middle of a flap
        el(f, 'line', { x1: x, x2: x + tile, y1: y, y2: y, stroke: ctx.c.card, 'stroke-width': 1, 'stroke-opacity': ch.trim() ? 0.55 : 0.9 });
        if (commas.has(k)) label(ctx, g, x - 1.5, y + th / 2 + 1, ',', { size: th * 0.6, weight: 700, fill: ctx.c.ink, at: 'middle', enter: e });
      });
      if (r.u) label(ctx, g, x1 + digits * (tile + 3) + 6, y, r.u, { size: 13, v: 'mid', enter: fade(d + 0.4) });
      const px = ctx.w - 78, up = change >= 0;
      if (ctx.bool('dataLabels')) {
        if (Math.abs(change) >= 0.05) el(g, 'path', { d: up ? `M${px} ${y + 5}L${px + 6} ${y - 5}L${px + 12} ${y + 5}Z` : `M${px} ${y - 5}L${px + 6} ${y + 5}L${px + 12} ${y - 5}Z`, fill: c, stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round' }, pop(d + 0.5));
        label(ctx, g, ctx.w, y, `${Math.abs(Math.round(change * 10) / 10)}%`, { size: 14, weight: 600, fill: c, at: 'end', v: 'mid', enter: settle(d + 0.5) });
      }
      if (r.t.length > 1 && tw > 30) {
        const X = line(0, r.t.length - 1, x2, x2 + tw), Y = line(least(r.t, Infinity), peak(r.t, -Infinity), y + h * 0.24, y - h * 0.24), pts = r.t.map((v, k): P => [X(k), Y(v)]);
        el(g, 'path', { d: under(pts, y + h * 0.34), fill: c, 'fill-opacity': 0.12 }, fade(d + 0.5));
        el(g, 'path', { d: smooth(pts), fill: 'none', stroke: c, 'stroke-width': ctx.sw(1.6), 'stroke-linecap': 'round' }, trace(d + 0.3, 0.9));
        el(g, 'circle', { cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 3.6, fill: c, stroke: ctx.c.card, 'stroke-width': 1.5 }, pop(d + 1.1));
      }
    });
  },
});
