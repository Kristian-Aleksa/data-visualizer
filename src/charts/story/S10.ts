import { defineChart } from '../../core/define';
import { onDial, ringSlice } from '../../core/geom';
import { bell, noise } from '../../core/rnd';
import type { Settings } from '../../core/types';
import { col, el, fade, label, live, N, noted, num, peak, pop, shade, words } from '../shared/kit';

const note = (s: Settings) => `Midnight is at the top. Each arc is one ${s.itemWord}: long arcs lasted longer, thick arcs were bigger.`;
const demo = Array.from({ length: 66 }, (_, i) => {
  const at = Math.max(0.2, Math.min(23.4, i % 3 === 0 ? 19.4 + bell(i, 190) * 2.2 : i % 3 === 1 ? 8.2 + bell(i, 191) * 1.7 : 13.6 + bell(i, 192) * 3.4)), m = Math.round(at * 60);
  return { time: `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, files: Math.round(2 + noise(i, 193) * 16), minutes: Math.round(25 + noise(i, 194) * 95), incident: i === 12 || i === 29 || i === 49 ? 'yes' : null };
});
/** "14:30", "2.30 pm" or a plain hour → hours after midnight. */
function hours(v: unknown): number | null {
  const s = String(v ?? '').trim().toLowerCase(), m = /^(\d{1,2})(?:[:.h](\d{2}))?\s*(am|pm)?/.exec(s);
  if (!m) return null;
  let h = Number(m[1]) + Number(m[2] ?? 0) / 60;
  if (m[3] === 'pm' && h < 12) h += 12;
  if (m[3] === 'am' && h >= 12) h -= 12;
  return h >= 0 && h <= 24 ? h % 24 : null;
}

export default defineChart({
  id: 'S10',
  name: 'Day Rings',
  family: 'story',
  kinds: ['distribution', 'time'],
  description: 'A 24-hour dial where every event is an arc, stacked outwards like tree rings.',
  card: { width: 740, chartHeight: 440 },
  size: { w: 680, h: 440, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 1000, columns: [col('time', 'Time of day', 't', 'x', { help: 'Like 14:30 or 2:30 pm.' }), col('files', 'Size', 'n', 'size', { min: 0 }), col('minutes', 'Duration (min)', 'n', 'value', { min: 0, required: false }), col('incident', 'Flag', 't', undefined, { required: false, help: 'Any text marks the arc.' })] }] },
  defaultData: { rows: demo },
  text: { title: 'When the piano gets played', subtitle: 'A week at the station’s public piano. Marked arcs drew a crowd.', source: 'Sample data' },
  fields: [
    num('maxReach', 'Outer radius', 20, 260, 1, 176, { section: 'Dial', unit: 'px' }),
    num('innerRadius', 'Inner radius', 0, 160, 1, 62, { section: 'Dial', unit: 'px' }),
    num('clockRadius', 'Hour ring distance', 0, 60, 1, 12, { section: 'Dial', unit: 'px' }),
    num('defaultMinutes', 'Length without a duration', 1, 600, 1, 30, { section: 'Arcs', unit: 'min' }),
    num('arcGap', 'Space between rings', 0, 10, 0.5, 2, { section: 'Arcs', unit: 'px' }),
    num('opacityMin', 'Arc opacity', 0, 1, 0.05, 1, { section: 'Arcs' }),
    num('opacityJitter', 'Opacity variation', 0, 1, 0.05, 0, { section: 'Arcs' }),
    num('outlineWidth', 'Flag size', 0, 10, 0.5, 4, { section: 'Arcs', unit: 'px' }),
    words('itemWord', 'One arc is a…', 'player', { section: 'Wording' }),
    words('unit', 'Size unit (tooltips)', 'listeners', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, grid: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  validate: (d) => (d.rows ?? []).flatMap((r, row) => (hours(r.time) === null ? [{ table: 'rows', row, column: 'time', message: `Row ${row + 1}: “${String(r.time)}” isn’t a time of day, so it is left out.` }] : [])),
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), rows = ctx.rows.map((r, i) => ({ h: hours(r.time), size: N(r.files), min: r.minutes === null || r.minutes === '' || r.minutes === undefined ? ctx.num('defaultMinutes') : N(r.minutes), flag: !!String(r.incident ?? '').trim(), text: String(r.time), i })).filter((r): r is typeof r & { h: number } => r.h !== null);
    const names = ctx.bool('categoryLabels'), R = Math.min(ctx.num('maxReach'), nb.h / 2 - ctx.num('clockRadius') - (names ? 18 : 4), ctx.w / 2 - 50), inner = Math.min(ctx.num('innerRadius'), R * 0.85), cx = ctx.w / 2, cy = nb.h / 2, max = peak(rows.map((r) => r.size), 1e-9);
    // each arc takes the innermost ring that is free at that hour
    const rings: [number, number][][] = [], placed = [...rows].sort((a, b) => a.h - b.h || b.min - a.min).map((r) => {
      const from = r.h * 15, to = from + Math.max(1.5, Math.min(359, r.min / 4)), pad = 2.5;
      let k = rings.findIndex((l) => l.every(([a, b]) => [0, -360, 360].every((o) => to + o + pad <= a || from + o - pad >= b)));
      if (k < 0) k = rings.push([]) - 1;
      rings[k].push([from, to]);
      return { ...r, from, to, k };
    });
    const lane = (R - inner) / Math.max(1, rings.length), out = R + ctx.num('clockRadius');
    if (ctx.bool('showGrid')) {
      el(ctx.root, 'circle', { cx, cy, r: out, fill: 'none', stroke: ctx.c.rule, 'stroke-width': ctx.sw(1) }, fade(0));
      for (let h = 0; h < 24; h++) {
        const long = h % 6 === 0, p = onDial(cx, cy, out - (long ? 7 : 3), h * 15), q = onDial(cx, cy, out, h * 15);
        el(ctx.root, 'line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: long ? ctx.c.ink : ctx.c.rule, 'stroke-width': ctx.sw(long ? 1.4 : 1) }, fade(0));
      }
      // the dark half of the day is shaded in the middle
      if (inner > 14) el(ctx.root, 'path', { d: ringSlice(cx, cy, 0, inner - 8, 270, 450), fill: ctx.c.wash }, fade(0));
    }
    if (names) ([['Midnight', 0], ['6 am', 90], ['Noon', 180], ['6 pm', 270]] as const).forEach(([t, a]) => {
      const p = onDial(cx, cy, out + 8, a);
      label(ctx, ctx.root, p.x, a === 0 ? p.y : a === 180 ? p.y : p.y, t, { size: 11.5, at: a === 90 ? 'start' : a === 270 ? 'end' : 'middle', v: a === 180 ? 'top' : a === 0 ? 'base' : 'mid' });
    });
    if (names && inner > 34) label(ctx, ctx.root, cx, cy, ctx.fmt(rows.length), { size: Math.min(28, inner * 0.5), weight: 600, fill: ctx.c.ink, at: 'middle', v: 'mid', enter: fade(0.5) });
    placed.forEach((r) => {
      const thick = Math.max(0.8, (lane - ctx.num('arcGap')) * (0.3 + 0.7 * (r.size / max))), a = inner + lane * (r.k + 0.5) - thick / 2, d = 0.1 + (r.h / 24) * 0.9, fill = r.flag ? ctx.c.accent : shade(ctx, 1.6 + (r.size / max) * (ctx.spot ? 2.2 : 2.8), 6), mid = onDial(cx, cy, a + thick / 2, r.from);
      const g = live(el(ctx.root, 'g'), r.i, `${r.text}, ${ctx.fmt(r.min)} min\n${ctx.fmt(r.size)} ${ctx.str('unit')}${r.flag ? '\nMarked' : ''}`);
      el(g, 'path', { d: ringSlice(cx, cy, a, a + thick, r.from, r.to), fill, 'fill-opacity': Math.max(0, Math.min(1, ctx.num('opacityMin') - ctx.num('opacityJitter') * noise(r.i, 7))), stroke: fill, 'stroke-width': 0.8, 'stroke-linejoin': 'round' }, pop(d, 0.45, mid.x, mid.y));
      if (r.flag && ctx.num('outlineWidth') > 0) {
        const p = onDial(cx, cy, a + thick / 2, r.to + 2 + (ctx.num('outlineWidth') / (a + thick)) * 57);
        el(g, 'circle', { cx: p.x, cy: p.y, r: ctx.num('outlineWidth'), fill: ctx.c.card, stroke: fill, 'stroke-width': ctx.sw(1.8) }, pop(d + 0.3, 0.35));
      }
    });
  },
});
