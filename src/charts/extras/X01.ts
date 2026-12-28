import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import type { Settings } from '../../core/types';
import { apportion, clip, col, el, fade, label, legend, live, N, noted, num, reach, rise, settle, shade, sum, textWidth, words } from '../shared/kit';

const note = (s: Settings) => `One picket is ${Number(s.ticks) === 100 ? '1%' : `${Math.round(10000 / Number(s.ticks)) / 100}%`} of the ${s.unit}${Number(s.dotEvery) > 0 ? `; a post stands every ${s.dotEvery}` : ''}.`;

export default defineChart({
  id: 'X01',
  name: 'Picket Fence',
  family: 'extras',
  kinds: ['part-to-whole'],
  description: 'A slim strip of a hundred pickets, painted in runs, for one short breakdown.',
  card: { width: 740, chartHeight: 150 },
  size: { w: 680, h: 150, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 8, columns: [col('label', 'Segment', 't', 'label'), col('value', 'Share', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Walked', 46], ['Cycled', 29], ['By bus', 17], ['By car', 8]].map(([label, value]) => ({ label, value })) },
  text: { title: 'How 640 pupils got to school this morning', subtitle: 'Counted at the gate on the first Tuesday of term', source: 'Sample data' },
  fields: [
    num('ticks', 'Pickets', 10, 300, 1, 100, { section: 'Fence' }),
    num('tickHeight', 'Picket height', 1, 40, 0.5, 40, { section: 'Fence', unit: 'px' }),
    num('tickJitter', 'Height variation', 0, 20, 0.5, 0, { section: 'Fence', unit: 'px' }),
    num('dotEvery', 'Post every', 0, 50, 1, 10, { section: 'Fence', unit: 'pickets' }),
    words('unit', 'Tooltip ending', 'pupils', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, grid: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const full = noted(ctx, note(ctx.s)), rows = ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) })), n = Math.round(ctx.num('ticks')), parts = apportion(rows.map((r) => r.v), n), all = sum(rows.map((r) => r.v)) || 1, shown = ctx.bool('categoryLabels'), pct = (v: number) => `${Math.round((v / all) * 100)}%`, need = rows.map((r) => textWidth(ctx, pct(r.v), 16, 600) + textWidth(ctx, r.name, 12) + 14), tight = shown && rows.some((_, i) => parts[i] > 0 && (i < rows.length - 1 ? (parts[i] / n) * ctx.w < Math.min(need[i], textWidth(ctx, pct(rows[i].v), 16, 600) + 40) + (i === rows.length - 2 ? Math.max(0, need[i + 1] - (parts[i + 1] / n) * ctx.w) : 0) : false)), paint = (i: number) => (ctx.spot && i === 0 ? ctx.c.accent : shade(ctx, (ctx.spot ? 4.6 : 5) - i * Math.min(1.5, 4 / Math.max(1, rows.length - 1)), 6)), nb = tight ? legend(ctx, full, rows.map((r, i) => ({ text: `${pct(r.v)} ${r.name}`, fill: paint(i), key: `m${i}` })), 'top', 12) : full, names = shown && !tight, step = ctx.w / n, w = Math.min(6, step * 0.62), every = Math.round(ctx.num('dotEvery'));
    const tall = Math.min(ctx.num('tickHeight'), nb.h - (names ? ctx.fs(16) + 20 : 8)), base = nb.y + (names ? ctx.fs(16) + 14 + tall + (nb.h - ctx.fs(16) - 14 - tall - 6) / 2 : nb.h / 2 + tall / 2);
    if (ctx.bool('showGrid')) [0.3, 0.72].forEach((k, i) => el(ctx.root, 'line', { x1: 0, x2: ctx.w, y1: base - tall * k, y2: base - tall * k, stroke: ctx.c.rule, 'stroke-width': Math.min(3, tall * 0.08) }, reach(0, i * 0.1, 0.7)));
    let at = 0;
    rows.forEach((r, i) => {
      const from = at, fill = paint(i), g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)}${all === 100 ? '%' : ''} of ${ctx.str('unit')}`);
      for (; at < from + parts[i]; at++) {
        const post = every > 0 && (at + 1) % every === 0, h = Math.max(1, tall - ctx.num('tickJitter') * noise(at, 60)), x = step * (at + 0.5), tip = Math.min(h, w * 0.9), foot = base + (post ? 5 : 0);
        // a picket: flat foot, pointed top
        el(g, 'path', { d: `M${(x - w / 2).toFixed(2)} ${foot.toFixed(2)}V${(base - h + tip).toFixed(2)}L${x.toFixed(2)} ${(base - h).toFixed(2)}L${(x + w / 2).toFixed(2)} ${(base - h + tip).toFixed(2)}V${foot.toFixed(2)}Z`, fill }, rise(foot, (at / n) * 0.8, 0.4));
      }
      if (!names || !parts[i]) return;
      const x = from * step + (step - w) / 2, room = parts[i] * step - 6, top = base - tall - 10, share = pct(r.v), last = i === rows.length - 1 && room < 70, d = 0.3 + (from / n) * 0.8, used = textWidth(ctx, share, 16, 600) + 6;
      label(ctx, g, last ? ctx.w - (step - w) / 2 : x, top, share, { size: 16, weight: 600, fill: ctx.c.ink, at: last ? 'end' : 'start', enter: settle(d) });
      if (last) label(ctx, g, ctx.w - (step - w) / 2 - used, top, r.name, { size: 12, at: 'end', enter: fade(d + 0.1), halo: 3 });
      else label(ctx, g, x + used, top, clip(ctx, r.name, Math.max(20, room - used), 12), { size: 12, enter: fade(d + 0.1) });
    });
  },
});
