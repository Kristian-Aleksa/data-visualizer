import { defineChart } from '../../core/define';
import type { Settings } from '../../core/types';
import { area, clip, col, el, flag, label, live, N, noted, num, peak, pop, shade, slots, uniq, widest, words } from '../shared/kit';

const note = (s: Settings) => `The bigger the tile, the more ${s.measure}.${s.peakRing ? ' The framed tile is the busiest.' : ''}`;
const hours = ['8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19'];
const load: Record<string, number[]> = {
  Mon: [2, 5, 7, 6, 11, 14, 8, 6, 9, 15, 19, 12], Tue: [3, 6, 8, 7, 12, 13, 9, 7, 11, 17, 22, 14], Wed: [2, 7, 9, 8, 15, 17, 12, 14, 16, 18, 20, 11],
  Thu: [4, 6, 8, 9, 13, 15, 9, 8, 12, 19, 25, 16], Fri: [3, 5, 6, 7, 10, 12, 8, 9, 13, 16, 14, 7], Sat: [9, 16, 23, 27, 24, 19, 17, 18, 13, 8, 5, 2], Sun: [7, 13, 19, 21, 18, 12, 10, 9, 6, 3, 1, 0],
};

export default defineChart({
  id: 'E10',
  name: 'Punch Tiles',
  family: 'essentials',
  kinds: ['heatmap', 'calendar'],
  description: 'A weekly grid of tiles that grow and darken with the count.',
  card: { width: 640, chartHeight: 340 },
  size: { w: 580, h: 340, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 600, columns: [col('row', 'Row', 't', 'category'), col('column', 'Column', 't', 'category'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: Object.entries(load).flatMap(([row, vs]) => vs.map((value, i) => ({ row, column: hours[i], value }))) },
  text: { title: 'When the climbing wall fills up', subtitle: 'Climbers checked in per hour over one week', source: 'Sample data' },
  fields: [
    num('pitchX', 'Column spacing', 8, 90, 1, 46, { section: 'Grid', unit: 'px' }),
    num('pitchY', 'Row spacing', 8, 90, 1, 40, { section: 'Grid', unit: 'px' }),
    flag('autoFit', 'Shrink to fit large grids', true, { section: 'Grid' }),
    num('baseRadius', 'Smallest tile', 0, 20, 0.5, 5, { section: 'Tiles', unit: 'px' }),
    num('radiusScale', 'Tile growth', 0.1, 8, 0.1, 1, { section: 'Tiles', unit: '×', help: 'At 1 the busiest tile fills its cell.' }),
    num('quietRadius', 'Empty-cell tile', 0, 10, 0.5, 3, { section: 'Tiles', unit: 'px' }),
    num('cellRadius', 'Corner rounding', 0, 50, 1, 22, { section: 'Tiles', unit: '%' }),
    num('midStep', 'Middle shade from', 0, 100, 1, 34, { section: 'Shades', unit: '% of max' }),
    num('highStep', 'Darkest shade from', 0, 100, 1, 68, { section: 'Shades', unit: '% of max' }),
    flag('peakRing', 'Frame the peak', true, { section: 'Peak' }),
    num('ringGap', 'Frame gap', 0, 12, 0.5, 2.5, { section: 'Peak', unit: 'px' }),
    num('columnLabelEvery', 'Column label every', 1, 12, 1, 1, { section: 'Labels', unit: 'columns' }),
    words('measure', 'What is counted', 'climbers', { section: 'Wording' }),
    words('cellName', 'One cell is a…', 'hour', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s));
    const cells = ctx.rows.map((r) => ({ r: String(r.row), c: String(r.column), v: N(r.value) }));
    const R = uniq(cells.map((c) => c.r)), C = uniq(cells.map((c) => c.c)), names = ctx.bool('categoryLabels');
    const side = names ? widest(ctx, R, 11.5, 500, ctx.w * 0.25) + 12 : 0;
    const box = area(side, names ? ctx.fs(11) + 8 : 0, ctx.w, nb.b), fit = ctx.bool('autoFit');
    const SX = slots(C.length, ctx.num('pitchX'), box.w, fit), SY = slots(R.length, ctx.num('pitchY'), box.h, fit);
    const cell = Math.min(SX.step, SY.step), max = peak(cells.map((c) => c.v), 1e-9), room = cell * 0.88;
    const top = cells.reduce((a, b) => (b.v > a.v ? b : a));
    const dx = box.x + SX.at(0) - SX.step / 2;
    if (names) {
      R.forEach((r, i) => label(ctx, ctx.root, dx - 12, box.y + SY.at(i), clip(ctx, r, side - 12, 11.5), { size: 11.5, at: 'end', v: 'mid' }));
      C.forEach((c, i) => i % Math.round(ctx.num('columnLabelEvery')) === 0 && label(ctx, ctx.root, box.x + SX.at(i), box.y + SY.at(0) - SY.step / 2 - 6, clip(ctx, c, SX.step * ctx.num('columnLabelEvery') - 2, 11), { size: 11, at: 'middle', fill: ctx.c.faint }));
    }
    cells.forEach((k) => {
      const x = box.x + SX.at(C.indexOf(k.c)), y = box.y + SY.at(R.indexOf(k.r)), share = k.v / max;
      const lowest = Math.min(ctx.num('baseRadius'), room), a = k.v <= 0 ? Math.min(ctx.num('quietRadius'), room) : Math.max(0.5, Math.min(cell * 1.3, lowest + (room - lowest) * Math.sqrt(share) * ctx.num('radiusScale')));
      const step = share * 100 >= ctx.num('highStep') ? 2 : share * 100 >= ctx.num('midStep') ? 1 : 0, round = (a * ctx.num('cellRadius')) / 100;
      const d = 0.03 * (C.indexOf(k.c) + R.indexOf(k.r));
      const hot = k === top && ctx.bool('peakRing');
      const n = el(ctx.root, 'rect', { x: x - a / 2, y: y - a / 2, width: a, height: a, rx: round, fill: k.v <= 0 ? ctx.c.wash : hot && ctx.spot ? ctx.c.accent : shade(ctx, [1, 3, ctx.spot ? 4 : 5][step], 6) }, pop(d));
      live(n, `r${k.r}`, `${k.r}, ${k.c}: ${ctx.fmt(k.v)} ${ctx.str('measure')}`);
      if (hot) {
        const g = a + ctx.num('ringGap') * 2 + 2;
        el(ctx.root, 'rect', { x: x - g / 2, y: y - g / 2, width: g, height: g, rx: round + ctx.num('ringGap'), fill: 'none', stroke: ctx.c.accent, 'stroke-width': ctx.sw(1.4) }, pop(0.9));
      }
    });
  },
});
