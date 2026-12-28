import { defineChart } from '../../core/define';
import { wiggle } from '../../core/rnd';
import type { Settings } from '../../core/types';
import { area, clip, col, el, fade, flag, gridX, hush, label, line, live, N, noted, num, pop, reach, settle, slots, ticks, words } from '../shared/kit';

const note = (s: Settings) => `From the open end to the solid end; each bead between them is ${Number(s.unitValue) === 1 ? `one ${s.unitName}` : `${s.unitValue} ${s.measure}`}.`;

export default defineChart({
  id: 'E12',
  name: 'Beaded Shift',
  family: 'essentials',
  kinds: ['comparison'],
  description: 'Before and after joined by a capsule filled with one bead per unit of change.',
  card: { width: 640, chartHeight: 310 },
  size: { w: 580, h: 310, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 10, columns: [col('label', 'Label', 't', 'label'), col('before', 'Before', 'n', 'value'), col('after', 'After', 'n', 'value')] }] },
  defaultData: { rows: [['Checking in', 19, 6], ['Finding a bed', 27, 14], ['Laundry', 34, 25], ['Breakfast queue', 23, 9], ['Checking out', 15, 4]].map(([label, before, after]) => ({ label, before, after })) },
  text: { title: 'The hostel stops making people wait', subtitle: 'Minutes per guest before and after the new front desk', source: 'Sample data' },
  fields: [
    num('xMin', 'Scale from', -1e6, 1e6, 1, 0, { section: 'Scale' }),
    num('xMax', 'Scale to', -1e6, 1e6, 1, 35, { section: 'Scale' }),
    flag('autoRange', 'Widen the scale to fit the data', true, { section: 'Scale' }),
    num('unitValue', 'Value per bead', 0.1, 1000, 0.1, 1, { section: 'Beads' }),
    num('beadSize', 'Bead size', 0.3, 8, 0.1, 2, { section: 'Beads', unit: 'px' }),
    num('beadJitter', 'Bead wobble', 0, 10, 0.5, 0, { section: 'Beads', unit: 'px' }),
    num('beforeSize', '“Before” dot size', 1, 16, 0.5, 6.5, { section: 'Ends', unit: 'px' }),
    num('afterSize', '“After” dot size', 1, 16, 0.5, 8, { section: 'Ends', unit: 'px' }),
    num('rowSpacing', 'Row spacing', 16, 80, 1, 52, { section: 'Layout', unit: 'px' }),
    num('labelColumn', 'Label column width', 40, 220, 1, 116, { section: 'Layout', unit: 'px' }),
    words('lowWord', 'Left end label', 'Quicker', { section: 'Wording' }),
    words('highWord', 'Right end label', 'Slower', { section: 'Wording' }),
    words('unitName', 'One unit is a…', 'minute', { section: 'Wording' }),
    words('measure', 'Unit (plural)', 'minutes', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), rows = ctx.rows.map((r) => ({ name: String(r.label), a: N(r.before), b: N(r.after) }));
    let x0 = ctx.num('xMin'), x1 = ctx.num('xMax');
    if (ctx.bool('autoRange')) {
      x0 = Math.min(x0, ...rows.flatMap((r) => [r.a, r.b]));
      x1 = Math.max(x1, ...rows.flatMap((r) => [r.a, r.b]));
    }
    const side = ctx.bool('categoryLabels') ? ctx.num('labelColumn') : 8;
    const box = area(side, 0, ctx.w - 34, nb.b - ctx.fs(10) - 14), X = line(x0, x1, box.x + 8, box.r - 8), S = slots(rows.length, ctx.num('rowSpacing'), box.h);
    for (const t of ticks(Math.min(x0, x1), Math.max(x0, x1), 6)) gridX(ctx, ctx.root, box, X(t), ctx.fmt(t));
    if (ctx.bool('categoryLabels')) {
      label(ctx, ctx.root, 0, box.b + 8, ctx.str('lowWord') && ctx.str('highWord') ? `← ${ctx.str('lowWord')}` : ctx.str('lowWord'), { size: 10, v: 'top', fill: ctx.c.faint, italic: true, enter: fade(0.2) });
      label(ctx, ctx.root, ctx.w, box.b + 8, `${ctx.str('highWord')}${ctx.str('highWord') ? ' →' : ''}`, { size: 10, v: 'top', at: 'end', fill: ctx.c.faint, italic: true, enter: fade(0.2) });
    }
    const strong = ctx.spot ? ctx.c.accent : ctx.c.series[0], pale = hush(ctx, strong, 0.84);
    rows.forEach((r, i) => {
      const y = S.at(i), a = X(r.a), b = X(r.b), half = Math.min(Math.max(ctx.num('beforeSize'), ctx.num('afterSize')), S.step * 0.42), d = i * 0.09;
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.a)} → ${ctx.fmt(r.b)} ${ctx.str('measure')}`);
      el(g, 'rect', { x: Math.min(a, b) - half, y: y - half, width: Math.abs(b - a) + half * 2, height: half * 2, rx: half, fill: pale }, reach(a, d, 0.6));
      const beads = Math.min(400, Math.round(Math.abs(r.b - r.a) / ctx.num('unitValue')));
      for (let k = 1; k < beads; k++) el(g, 'circle', { cx: a + ((b - a) * k) / beads, cy: y + ctx.num('beadJitter') * 0.5 * wiggle(k + i * 50, 3), r: Math.min(ctx.num('beadSize'), Math.max(0.4, (Math.abs(b - a) / beads) * 0.42)), fill: strong, 'fill-opacity': 0.6 }, pop(d + 0.2 + (k / beads) * 0.4, 0.25));
      el(g, 'circle', { cx: a, cy: y, r: Math.max(0.5, ctx.num('beforeSize') - 1), fill: ctx.c.card, stroke: strong, 'stroke-width': ctx.sw(1.4) }, pop(d));
      el(g, 'circle', { cx: b, cy: y, r: ctx.num('afterSize'), fill: strong }, pop(d + 0.6));
      if (ctx.bool('categoryLabels')) label(ctx, g, 0, y, clip(ctx, r.name, side - 14, 12), { size: 12, v: 'mid', fill: ctx.c.ink });
      if (ctx.bool('dataLabels')) {
        const dir = b < a ? -1 : 1;
        label(ctx, g, b + dir * (half + 7), y, ctx.fmt(r.b), { size: 14, weight: 600, fill: ctx.c.ink, at: dir < 0 ? 'end' : 'start', v: 'mid', halo: 3, enter: settle(d + 0.65, 0, dir * -8) });
        label(ctx, g, a - dir * (half + 7), y, ctx.fmt(r.a), { size: 11.5, fill: ctx.c.faint, at: dir < 0 ? 'start' : 'end', v: 'mid', halo: 3, enter: fade(d + 0.1) });
      }
    });
  },
});
