import { defineChart } from '../../core/define';
import type { Settings } from '../../core/types';
import { area, clip, col, el, flag, label, live, N, noted, num, onFill, pop, quantile, settle, shade, slots, snug, uniq, words } from '../shared/kit';

const note = (s: Settings) => `Darker cells mean ${s.measure ? `more ${s.measure}` : 'higher numbers'}.`;
const demo: Record<string, number[]> = { Beginners: [82, 64, 41, 55, 23, 18], Improvers: [71, 77, 58, 49, 36, 22], Regulars: [44, 69, 83, 62, 57, 41], Advanced: [21, 38, 66, 71, 79, 64], Masters: [9, 17, 35, 48, 74, 88] };
const cols = ['Breath', 'Balance', 'Core', 'Pull', 'Sprint', 'Distance'];
const manual = (s: Settings) => s.autoBreaks === false;

export default defineChart({
  id: 'H18',
  name: 'Heat Table',
  family: 'headline',
  kinds: ['heatmap'],
  description: 'A table that colours itself: broad cells, readable numbers, five shades.',
  card: { width: 700, chartHeight: 330 },
  size: { w: 640, h: 330, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 400, columns: [col('row', 'Row', 't', 'category'), col('column', 'Column', 't', 'category'), col('value', 'Value', 'n', 'value')] }] },
  defaultData: { rows: Object.entries(demo).flatMap(([row, v]) => v.map((value, i) => ({ row, column: cols[i], value }))) },
  text: { title: 'Swim groups train what they need', subtitle: 'Minutes per week on each skill, by group', source: 'Sample data' },
  fields: [
    flag('autoBreaks', 'Automatic shade breaks', true, { section: 'Shades' }),
    num('break1', 'Second shade above', -1e9, 1e9, 1, 20, { section: 'Shades', when: manual }),
    num('break2', 'Third shade above', -1e9, 1e9, 1, 40, { section: 'Shades', when: manual }),
    num('break3', 'Fourth shade above', -1e9, 1e9, 1, 60, { section: 'Shades', when: manual }),
    num('break4', 'Darkest shade above', -1e9, 1e9, 1, 75, { section: 'Shades', when: manual }),
    num('cellWidth', 'Cell width', 8, 160, 1, 92, { section: 'Cells', unit: 'px' }),
    num('cellHeight', 'Cell height', 8, 120, 1, 54, { section: 'Cells', unit: 'px' }),
    num('cellGap', 'Gap between cells', 0, 30, 0.5, 2, { section: 'Cells', unit: 'px' }),
    num('cellRadius', 'Cell rounding', 0, 30, 1, 3, { section: 'Cells', unit: 'px' }),
    num('labelColumn', 'Row label column', 20, 200, 1, 84, { section: 'Layout', unit: 'px' }),
    flag('autoFit', 'Shrink to fit large grids', true, { section: 'Layout' }),
    words('measure', 'What is counted', 'minutes', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), cells = ctx.rows.map((r) => ({ r: String(r.row), c: String(r.column), v: N(r.value) })), R = uniq(cells.map((c) => c.r)), C = uniq(cells.map((c) => c.c)), names = ctx.bool('categoryLabels'), fit = ctx.bool('autoFit');
    const side = names ? ctx.num('labelColumn') : 0, box = area(side, names ? ctx.fs(12) + 12 : 0, ctx.w, nb.b), SX = slots(C.length, ctx.num('cellWidth') + ctx.num('cellGap'), box.w, fit), SY = slots(R.length, ctx.num('cellHeight') + ctx.num('cellGap'), box.h, fit);
    const w = Math.max(1, SX.step - ctx.num('cellGap')), h = Math.max(1, SY.step - ctx.num('cellGap')), sorted = cells.map((c) => c.v).sort((a, b) => a - b), breaks = ctx.bool('autoBreaks') ? [0.2, 0.4, 0.6, 0.8].map((q) => quantile(sorted, q)) : [1, 2, 3, 4].map((k) => ctx.num(`break${k}`)), left = box.x + SX.at(0) - SX.step / 2, top = box.y + SY.at(0) - SY.step / 2;
    if (names) {
      C.forEach((c, i) => label(ctx, ctx.root, box.x + SX.at(i), top - 8, clip(ctx, c, SX.step - 4, snug(ctx, C, SX.step - 4, 12)), { size: snug(ctx, C, SX.step - 4, 12), at: 'middle' }));
      R.forEach((r, i) => label(ctx, ctx.root, left - 12, box.y + SY.at(i), clip(ctx, r, side - 12, 12.5, 600), { size: 12.5, weight: 600, fill: ctx.c.ink, at: 'end', v: 'mid' }));
    }
    const size = Math.min(17, h * 0.42, w * 0.36);
    cells.forEach((k) => {
      const i = R.indexOf(k.r), j = C.indexOf(k.c), x = box.x + SX.at(j) - w / 2, y = box.y + SY.at(i) - h / 2, step = breaks.filter((b) => k.v > b).length, fill = shade(ctx, [0, 1, 2, 3.5, 5][step], 6), d = (i + j) * 0.05;
      const g = live(el(ctx.root, 'g'), `r${i}`, `${k.r}, ${k.c}: ${ctx.fmt(k.v)} ${ctx.str('measure')}`);
      el(g, 'rect', { x, y, width: w, height: h, rx: Math.min(ctx.num('cellRadius'), w / 2, h / 2), fill }, pop(d, 0.4));
      if (ctx.bool('dataLabels') && size > 4) label(ctx, g, x + w / 2, y + h / 2, ctx.fmt(k.v), { size, weight: step === 4 ? 700 : 500, fill: onFill(ctx, fill), at: 'middle', v: 'mid', enter: settle(d + 0.15, 4) });
    });
  },
});
