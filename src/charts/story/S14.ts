import { defineChart } from '../../core/define';
import { onDial } from '../../core/geom';
import { noise } from '../../core/rnd';
import type { Settings } from '../../core/types';
import { apportion, clip, col, el, fade, hue, label, legend, live, menu, N, noted, num, pop, settle, sum, trace } from '../shared/kit';

const note = (s: Settings) => `${s.seats} seats, one for every ${Number(s.seats) === 100 ? 'person in a hundred' : `${Math.round((10000 / Number(s.seats))) / 100}% of the answers`}.`;

export default defineChart({
  id: 'S14',
  name: 'Full House',
  family: 'story',
  kinds: ['part-to-whole'],
  description: 'A theatre of a hundred seats, filled block by block with each group.',
  card: { width: 740, chartHeight: 330 },
  size: { w: 680, h: 330, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 12, columns: [col('name', 'Group', 't', 'label'), col('people', 'People', 'n', 'value', { min: 0 }), col('x', 'Label nudge →', 'n', 'x', { required: false }), col('y', 'Label nudge ↓', 'n', 'y', { required: false })] }] },
  defaultData: { rows: [['Came for the lead', 34], ['Came with a friend', 27], ['Season ticket', 21], ['Won the seat', 7], ['Out of the rain', 11]].map(([name, people]) => ({ name, people, x: null, y: null })) },
  text: { title: 'Why are you here tonight?', subtitle: 'A hundred answers from the stalls of the Little Theatre', source: 'Sample data' },
  fields: [
    num('seats', 'Seats', 10, 400, 1, 100, { section: 'House' }),
    num('rowsOfSeats', 'Rows', 1, 14, 1, 5, { section: 'House' }),
    num('spiral', 'Stage size', 5, 80, 1, 38, { section: 'House', unit: '%', help: 'Radius of the front row against the back row.' }),
    num('opening', 'House opening', 60, 300, 1, 184, { section: 'House', unit: '°' }),
    num('dotMin', 'Seat size', 10, 110, 1, 80, { section: 'Seats', unit: '% of room' }),
    num('dotJitter', 'Seat size variation', 0, 60, 1, 0, { section: 'Seats', unit: '%' }),
    num('jitter', 'Fidgeting', 0, 20, 0.5, 0, { section: 'Seats', unit: 'px' }),
    num('spokeEvery', 'Empty every', 0, 50, 1, 0, { section: 'Seats', unit: 'seats', help: 'Draws every nth seat as an outline; 0 for none.' }),
    menu('links', 'Lines around blocks', 'aisles:Aisles between them|rim:A rim behind each|none:None', { section: 'Seats' }),
  ],
  supports: { categoryLabels: true, dataLabels: true, grid: true, caption: true },
  caption: note,
  paletteNeeds: ['categorical'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const full = noted(ctx, note(ctx.s)), rows = ctx.rows.map((r) => ({ name: String(r.name), v: N(r.people), dx: N(r.x), dy: N(r.y) })), seats = Math.round(ctx.num('seats')), counts = apportion(rows.map((r) => r.v), seats), all = sum(rows.map((r) => r.v)) || 1, open = ctx.num('opening'), shown = ctx.bool('categoryLabels'), best = counts.indexOf(Math.max(...counts)), tint = (i: number) => (ctx.spot ? (i === best ? ctx.c.accent : ctx.c.series[i % 4]) : hue(ctx, i));
    // narrow cards have no room beside the house, so the names move into a legend
    const tight = shown && ctx.w / 2 - 136 < Math.min(150, full.h * 0.45), nb = tight ? legend(ctx, full, rows.map((r, i) => ({ text: ctx.bool('dataLabels') ? `${r.name} ${Math.round((r.v / all) * 100)}%` : r.name, fill: tint(i), key: `m${i}` })), 'top', 12) : full, names = shown && !tight;
    const drop = open > 180 ? Math.sin((((open - 180) / 2) * Math.PI) / 180) : 0, R = Math.min((nb.h - (names ? 62 : 10)) / (1 + drop + 0.04), ctx.w / 2 - (names ? 136 : 16)), cx = ctx.w / 2, used = R * (1 + drop) + (names ? 62 : 10), cy = nb.y + (nb.h - used) / 2 + (names ? 56 : 6) + R, lines = Math.min(seats, Math.round(ctx.num('rowsOfSeats'))), r0 = (R * ctx.num('spiral')) / 100, radii = Array.from({ length: lines }, (_, k) => (lines === 1 ? R : r0 + ((R - r0) * k) / (lines - 1)));
    // longer rows get more seats, so seats keep an even distance everywhere
    const per = apportion(radii, seats), spots = radii.flatMap((r, k) => Array.from({ length: per[k] }, (_, j) => ({ r, a: -open / 2 + (per[k] === 1 ? open / 2 : (j / (per[k] - 1)) * open) }))).sort((p, q) => p.a - q.a || p.r - q.r);
    const gapR = lines > 1 ? (R - r0) / (lines - 1) : R * 0.4, gapA = Math.min(...radii.map((r, k) => (per[k] > 1 ? (r * open * Math.PI) / 180 / (per[k] - 1) : 99))), room = Math.min(gapR, gapA), size = (room * ctx.num('dotMin')) / 200;
    let at = 0;
    if (ctx.bool('showGrid')) el(ctx.root, 'path', { d: `M${cx - r0 * 0.62} ${cy + 4}A${r0 * 0.62} ${r0 * 0.62} 0 0 1 ${cx + r0 * 0.62} ${cy + 4}Z`, fill: ctx.c.wash }, pop(0, 0.6, cx, cy));
    rows.forEach((r, i) => {
      const mine = spots.slice(at, at + counts[i]), g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)} (${Math.round((r.v / all) * 100)}%)`);
      mine.forEach((s, k) => {
        const n = at + k, p = onDial(cx, cy, s.r, s.a), q = size * (1 - (ctx.num('dotJitter') / 100) * noise(n, 51)), x = p.x + (noise(n, 52) - 0.5) * ctx.num('jitter'), y = p.y + (noise(n, 53) - 0.5) * ctx.num('jitter'), empty = ctx.num('spokeEvery') > 0 && (n + 1) % Math.round(ctx.num('spokeEvery')) === 0;
        // a seat: rounded back, turned to face the stage
        el(g, 'rect', { x: x - q, y: y - q, width: q * 2, height: q * 2, rx: q * 0.62, fill: empty ? 'none' : tint(i), stroke: empty ? tint(i) : undefined, 'stroke-width': empty ? 1.4 : undefined, transform: `rotate(${s.a.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})` }, pop((n / seats) * 0.9, 0.4, x, y));
      });
      const next = spots[at + counts[i]];
      if (ctx.str('links') === 'aisles' && next && mine.length) {
        const a = (mine[mine.length - 1].a + next.a) / 2, p = onDial(cx, cy, R + room * 0.75, a), q = onDial(cx, cy, R + room * 0.75 + 8, a);
        el(ctx.root, 'line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: ctx.c.rule, 'stroke-width': ctx.sw(1.4), 'stroke-linecap': 'round' }, fade(0.9));
      }
      if (ctx.str('links') === 'rim' && mine.length) {
        const p = onDial(cx, cy, R + room * 0.75, mine[0].a), last = mine[mine.length - 1].a, q = onDial(cx, cy, R + room * 0.75, last);
        el(g, 'path', { d: `M${p.x.toFixed(2)} ${p.y.toFixed(2)}A${(R + room * 0.75).toFixed(2)} ${(R + room * 0.75).toFixed(2)} 0 ${last - mine[0].a > 180 ? 1 : 0} 1 ${q.x.toFixed(2)} ${q.y.toFixed(2)}`, fill: 'none', stroke: tint(i), 'stroke-width': ctx.sw(1.6), 'stroke-linecap': 'round' }, trace(0.6 + i * 0.1, 0.6));
      }
      if (names && mine.length) {
        const mid = (mine[0].a + mine[mine.length - 1].a) / 2, p = onDial(cx, cy, R + room * 0.7 + 10, mid), s = Math.sin((mid * Math.PI) / 180), side = s > 0.2 ? 'start' : s < -0.2 ? 'end' : 'middle', x = p.x + r.dx, y = p.y + r.dy, w = side === 'middle' ? 180 : side === 'start' ? ctx.w - x : x;
        if (ctx.bool('dataLabels')) label(ctx, g, x, y - ctx.fs(side === 'middle' ? 15 : 7), `${Math.round((r.v / all) * 100)}%`, { size: 17, weight: 600, fill: ctx.c.ink, at: side, enter: settle(0.7 + i * 0.1) });
        label(ctx, g, x, y + ctx.fs(side === 'middle' ? 0 : 8), clip(ctx, r.name, Math.max(30, w), 12), { size: 12, at: side, enter: settle(0.75 + i * 0.1) });
      }
      at += counts[i];
    });
  },
});
