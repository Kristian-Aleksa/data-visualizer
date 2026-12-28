import { defineChart } from '../../core/define';
import type { Settings } from '../../core/types';
import { area, clip, col, el, fade, floor, label, live, menu, N, noted, num, ORDER, ordered, peak, pop, rise, settle, slots, textWidth, words } from '../shared/kit';

const note = (s: Settings) => `Taller lamps mean more ${s.unit}.`;

export default defineChart({
  id: 'X02',
  name: 'Lamp Posts',
  family: 'extras',
  kinds: ['bars', 'ranking'],
  description: 'A street of thin posts with a lamp on each; the one that matters is switched on.',
  card: { width: 740, chartHeight: 350, dark: true },
  size: { w: 680, h: 350, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 30, columns: [col('label', 'Category', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Swimming outdoors', 88], ['Learning to cook', 81], ['Sleeping in', 67], ['Reading more', 61], ['Seeing friends', 54], ['Growing food', 47], ['A new language', 42], ['Less phone', 38], ['Long walks', 31], ['Playing music', 26], ['Painting', 17]].map(([label, value]) => ({ label, value })) },
  text: { title: 'What people promised themselves this year', subtitle: 'Wishes tied to the tree in the market square', source: 'Sample data' },
  fields: [
    menu('highlight', 'Highlight', 'max:The largest|first:The first row|none:None', { section: 'Lamps' }),
    menu('sort', 'Order', ORDER, { section: 'Lamps' }),
    num('dotRadius', 'Lamp size', 0.5, 12, 0.5, 5.5, { section: 'Lamps', unit: 'px' }),
    num('heroRadius', 'Highlighted lamp size', 0.5, 16, 0.5, 9, { section: 'Lamps', unit: 'px' }),
    num('pitch', 'Post spacing', 8, 80, 1, 62, { section: 'Posts', unit: 'px' }),
    num('scale', 'Height per unit', 0.01, 20, 0.01, 2.4, { section: 'Posts', unit: 'px', help: 'Shrinks to fit the card.' }),
    num('labelAngle', 'Name angle', -90, 90, 1, -32, { section: 'Names', unit: '°' }),
    words('unit', 'Tooltip wording', 'wishes', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, grid: true, caption: true },
  caption: note,
  paletteNeeds: ['highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), all = ctx.rows.map((r, i) => ({ name: String(r.label), v: N(r.value), i })), most = peak(all.map((r) => r.v), 1e-9), pickRow = ctx.str('highlight') === 'max' ? all.find((r) => r.v === most) : ctx.str('highlight') === 'first' ? all[0] : undefined, rows = ordered(all, (r) => r.v, ctx.str('sort')), names = ctx.bool('categoryLabels'), nums = ctx.bool('dataLabels');
    const turn = ctx.num('labelAngle'), rad = (Math.abs(turn) * Math.PI) / 180, span = (r?: { name: string }) => Math.min(140, r ? textWidth(ctx, r.name, 12, 600) : 0), longest = peak(all.map(span)), foot = names ? Math.sin(rad) * longest + ctx.fs(12) * Math.cos(rad) + 14 : 8, lead = names && turn < 0 ? Math.cos(rad) * span(rows[0]) : 0, tail = names && turn > 0 ? Math.cos(rad) * span(rows[rows.length - 1]) : 0;
    const base = nb.b - foot, box = area(0, 0, ctx.w, base), S0 = slots(rows.length, ctx.num('pitch'), ctx.w), shift = Math.max(0, lead - S0.at(0)), S = slots(rows.length, ctx.num('pitch'), ctx.w - shift - Math.max(0, tail - S0.at(0))), X = (i: number) => shift + S.at(i), room = box.h - 26 - ctx.num('heroRadius') * 1.6, k = Math.min(ctx.num('scale'), room / most);
    if (ctx.bool('showGrid')) floor(ctx, ctx.root, X(0) - S.step / 2, X(rows.length - 1) + S.step / 2, base);
    rows.forEach((r, i) => {
      const on = r === pickRow, x = X(i), y = base - r.v * k, d = i * 0.06, q = Math.min(ctx.num(on ? 'heroRadius' : 'dotRadius'), S.step * 0.45), g = live(el(ctx.root, 'g'), r.i, `${r.name}: ${ctx.fmt(r.v)} ${ctx.str('unit')}`);
      el(g, 'line', { x1: x, x2: x, y1: base, y2: y + q, stroke: on ? ctx.c.accent : ctx.c.faint, 'stroke-width': ctx.sw(on ? 2.4 : 1.4), 'stroke-linecap': 'round' }, rise(base, d, 0.6));
      if (on) [3.1, 2].forEach((z, j) => el(g, 'circle', { cx: x, cy: y, r: q * z, fill: ctx.c.accent, 'fill-opacity': 0.12 + j * 0.1 }, pop(d + 0.7 + j * 0.1, 0.6)));
      el(g, 'circle', { cx: x, cy: y, r: q, fill: on ? ctx.c.accent : ctx.c.card, stroke: on ? undefined : ctx.c.ink, 'stroke-width': on ? undefined : ctx.sw(1.8) }, pop(d + 0.4));
      if (nums) label(ctx, g, x, y - q * (on ? 3.1 : 1) - 7, ctx.fmt(r.v), { size: on ? 17 : 13, weight: 600, fill: on ? ctx.c.accent : ctx.c.ink, at: 'middle', enter: settle(d + 0.5) });
      if (names) label(ctx, g, x + (turn < 0 ? 4 : turn > 0 ? -4 : 0), base + 14, clip(ctx, r.name, turn ? 140 : S.step - 4, 12), { size: 12, weight: on ? 600 : 400, fill: on ? ctx.c.ink : ctx.c.soft, at: turn < 0 ? 'end' : turn > 0 ? 'start' : 'middle', turn: turn || undefined, enter: fade(d + 0.2) });
    });
  },
});
