import { defineChart } from '../../core/define';
import { onDial, ringSlice } from '../../core/geom';
import { clip, col, el, hue, label, live, N, num, onFill, peak, progress, shade, sum, words } from '../shared/kit';

export default defineChart({
  id: 'H11',
  name: 'Two-way Pie',
  family: 'headline',
  kinds: ['part-to-whole'],
  description: 'Slices as wide as their share and as deep as a second measure, with a two-column key.',
  card: { width: 700, chartHeight: 350 },
  size: { w: 640, h: 350, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 16, columns: [col('label', 'Label', 't', 'label'), col('share', 'Share', 'n', 'value', { min: 0 }), col('depth', 'Depth', 'n', 'size', { min: 0 })] }] },
  defaultData: { rows: [['Podcasts', 31, 38], ['Music', 27, 64], ['Audiobooks', 18, 52], ['Radio', 14, 25], ['Language lessons', 10, 16]].map(([label, share, depth]) => ({ label, share, depth })) },
  text: { title: 'What commuters listen to, and for how long', subtitle: 'Width: share of passengers. Depth: minutes a day.', source: 'Sample data' },
  fields: [
    num('depthMax', 'Depth at the outer edge', 0, 1e6, 1, 70, { section: 'Rings', help: 'Grows by itself if a value is larger. 0 = automatic.' }),
    num('ringEvery', 'Reference ring every', 0, 1e6, 1, 20, { section: 'Rings' }),
    num('outerRadius', 'Outer radius', 10, 50, 1, 48, { section: 'Slices', unit: '% of height' }),
    num('innerRadius', 'Hole', 0, 90, 1, 14, { section: 'Slices', unit: '% of outer' }),
    num('sliceRounding', 'Edge softness', 0, 30, 1, 3, { section: 'Slices', unit: 'px' }),
    num('sliceGap', 'Gap between slices', 0, 12, 0.5, 2.5, { section: 'Slices', unit: 'px' }),
    num('labelDistance', 'Key distance', 0, 160, 1, 54, { section: 'Key', unit: 'px' }),
    words('depthUnit', 'Depth unit', ' min', { section: 'Wording' }),
    words('depthName', 'Depth in words', 'Minutes a day', { section: 'Wording' }),
    words('shareName', 'Share in words', 'Passengers', { section: 'Wording' }),
    num('sliceDelay', 'Delay between slices', 0, 1000, 10, 130, { section: 'Timing', unit: 'ms' }),
  ],
  supports: { dataLabels: true },
  paletteNeeds: ['categorical'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: (ctx) => 0.9 + (ctx.rows.length * ctx.num('sliceDelay') * ctx.stagger) / 1000,
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ name: String(r.label), s: Math.max(0, N(r.share)), d: Math.max(0, N(r.depth)) })), all = sum(rows.map((r) => r.s)) || 1, named = ctx.bool('dataLabels');
    const R = Math.min((ctx.h * ctx.num('outerRadius')) / 100, ctx.w / 2 - 4), keyW = named ? Math.min(270, ctx.w - R * 2 - ctx.num('labelDistance')) : 0, key = keyW > 120;
    const cx = key ? (ctx.w - (R * 2 + ctx.num('labelDistance') + keyW)) / 2 + R : ctx.w / 2, cy = ctx.h / 2, hole = (R * ctx.num('innerRadius')) / 100, deep = Math.max(ctx.num('depthMax'), peak(rows.map((r) => r.d), 1e-9)), D = (v: number) => hole + (v / deep) * (R - hole);
    const every = ctx.num('ringEvery'), step = every > 0 ? Math.max(every, deep / 12) : 0;
    if (step) for (let v = step; v <= deep + 1e-9; v += step) el(ctx.root, 'circle', { cx, cy, r: D(v), fill: 'none', stroke: ctx.c.rule, 'stroke-width': 0.9, 'stroke-dasharray': '1 4', 'stroke-linecap': 'round' });
    const tint = (i: number) => (ctx.spot ? (i === rows.reduce((m, r, k) => (r.s > rows[m].s ? k : m), 0) ? ctx.c.accent : shade(ctx, 3.6 - (i / rows.length) * 2.4, 6)) : hue(ctx, i));
    const rowH = Math.min(44, (ctx.h - 40) / rows.length), kx = cx + R + ctx.num('labelDistance'), ky = cy - (rowH * rows.length) / 2 + 10;
    if (key) {
      label(ctx, ctx.root, kx + keyW - 74, ky - 12, ctx.str('shareName'), { size: 10, at: 'end', fill: ctx.c.faint });
      label(ctx, ctx.root, kx + keyW, ky - 12, clip(ctx, ctx.str('depthName'), 72, 10), { size: 10, at: 'end', fill: ctx.c.faint });
    }
    let a = 0;
    rows.forEach((r, i) => {
      const from = a, to = (a += (r.s / all) * 360), p = progress(ctx, (i * ctx.num('sliceDelay')) / 1000, 0.9), mid = (from + to) / 2, fill = tint(i), pct = `${Math.round((r.s / all) * 100)}%`;
      const g = live(el(ctx.root, 'g'), i, `${r.name}\n${ctx.str('shareName')}: ${pct}\n${ctx.str('depthName')}: ${ctx.fmt(r.d)}${ctx.str('depthUnit')}`), out = hole + (D(r.d) - hole) * p;
      if (out > hole + 0.2) el(g, 'path', { d: ringSlice(cx, cy, hole, out, from, to), fill, stroke: ctx.c.card, 'stroke-width': ctx.num('sliceGap'), 'stroke-linejoin': ctx.num('sliceRounding') > 0 ? 'round' : 'miter' });
      const shown = Math.max(0, p * 2 - 1);
      if (named && D(r.d) - hole > 34 && to - from > 16) {
        const q = onDial(cx, cy, hole + (D(r.d) - hole) * 0.62, mid);
        label(ctx, g, q.x, q.y, pct, { size: 14, weight: 600, fill: onFill(ctx, fill), at: 'middle', v: 'mid', attrs: { opacity: shown } });
      }
      if (!key) return;
      const y = ky + rowH * (i + 0.5);
      el(g, 'line', { x1: kx, x2: kx + keyW, y1: y + rowH / 2, y2: y + rowH / 2, stroke: ctx.c.grid, 'stroke-width': 1 });
      el(g, 'rect', { x: kx, y: y - 6, width: 12, height: 12, rx: 3, fill, opacity: shown });
      label(ctx, g, kx + 20, y, clip(ctx, r.name, keyW - 140, 12.5), { size: 12.5, fill: ctx.c.ink, v: 'mid', attrs: { opacity: shown } });
      label(ctx, g, kx + keyW - 74, y, pct, { size: 13, weight: 600, fill: ctx.c.ink, at: 'end', v: 'mid', attrs: { opacity: shown } });
      label(ctx, g, kx + keyW, y, `${ctx.fmt(r.d)}${ctx.str('depthUnit')}`, { size: 13, at: 'end', v: 'mid', attrs: { opacity: shown } });
    });
    // ring numbers run up the twelve o'clock line, beyond the slices that meet there
    if (step) for (let v = step; v <= deep + 1e-9; v += step) if (v > Math.max(rows[0].d, rows[rows.length - 1].d)) label(ctx, ctx.root, cx, cy - D(v) - 3, `${ctx.fmt(v)}`, { size: 9, fill: ctx.c.faint, at: 'middle', halo: 3 });
  },
});
