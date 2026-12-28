import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { area, clip, col, el, fade, flag, label, live, N, num, onFill, peak, pop, shade, slots, snug, trace, uniq, widest, words } from '../shared/kit';

const ports = ['Oban', 'Mallaig', 'Ullapool', 'Tarbert', 'Lerwick', 'Kirkwall', 'Stromness', 'Portree', 'Tobermory', 'Craignure'], boats = ['Creelers', 'Trawlers', 'Dredgers', 'Netters', 'Yachts', 'Dive boats', 'Tenders'];
const demo = boats.flatMap((row, i) => ports.map((column, j) => ({ row, column, value: Math.max(0, Math.round((46 - i * 5) * Math.exp(-(((j - 1.5 - i * 0.9) / 3.4) ** 2)) + noise(i * 20 + j, 160) * 12 - 3)) })));

export default defineChart({
  id: 'S04',
  name: 'Swell Grid',
  family: 'story',
  kinds: ['heatmap', 'comparison'],
  description: 'A grid of bubbles riding on wavy rows, like boats on a swell.',
  card: { width: 760, chartHeight: 370 },
  size: { w: 700, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 600, columns: [col('row', 'Row', 't', 'category'), col('column', 'Column', 't', 'category'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo },
  text: { title: 'Who ties up where', subtitle: 'Boats moored in July, by type and harbour', source: 'Sample data' },
  fields: [
    num('rowPitch', 'Row spacing', 8, 90, 1, 46, { section: 'Grid', unit: 'px' }),
    num('colPitch', 'Column spacing', 8, 120, 1, 62, { section: 'Grid', unit: 'px' }),
    num('bow', 'Swell height', -60, 60, 1, 8, { section: 'Grid', unit: 'px' }),
    num('waves', 'Waves across', 0, 6, 0.25, 1.5, { section: 'Grid' }),
    flag('autoFit', 'Shrink to fit large grids', true, { section: 'Grid' }),
    num('bubbleScale', 'Bubble size', 0.1, 3, 0.05, 1, { section: 'Bubbles', unit: '×' }),
    num('break1', 'Middle shade from', 0, 100, 1, 30, { section: 'Bubbles', unit: '% of max' }),
    num('break2', 'Darkest shade from', 0, 100, 1, 65, { section: 'Bubbles', unit: '% of max' }),
    num('colourBand', 'Colour shade step', 0, 1e9, 1, 0, { section: 'Bubbles', help: 'One shade darker for every so many. 0 uses the two limits above.' }),
    num('topLabels', 'Biggest cells labelled', 0, 50, 1, 6, { section: 'Labels' }),
    num('labelAngle', 'Column label angle', -90, 90, 1, 0, { section: 'Labels', unit: '°' }),
    words('unit', 'Value unit (tooltips)', 'boats', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, grid: true },
  paletteNeeds: ['sequential'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const cells = ctx.rows.map((r) => ({ r: String(r.row), c: String(r.column), v: N(r.value) })), R = uniq(cells.map((c) => c.r)), C = uniq(cells.map((c) => c.c)), names = ctx.bool('categoryLabels'), bow = ctx.num('bow'), fit = ctx.bool('autoFit'), tilt = ctx.num('labelAngle');
    const side = names ? widest(ctx, R, 12, 500, ctx.w * 0.24) + 14 : 0, box = area(side, (names ? (tilt ? 50 : ctx.fs(11) + 10) : 0) + Math.abs(bow), ctx.w, ctx.h - Math.abs(bow)), SX = slots(C.length, ctx.num('colPitch'), box.w, fit), SY = slots(R.length, ctx.num('rowPitch'), box.h, fit);
    const swell = (x: number) => Math.sin(((x - box.x) / box.w) * Math.PI * 2 * ctx.num('waves')) * bow, max = peak(cells.map((c) => c.v), 1e-9), full = Math.min(SX.step, SY.step) * 0.52 * ctx.num('bubbleScale'), x0 = box.x + SX.at(0) - SX.step / 2, x1 = box.x + SX.at(C.length - 1) + SX.step / 2;
    R.forEach((r, i) => {
      const y = box.y + SY.at(i);
      if (ctx.bool('showGrid')) {
        let d = '';
        for (let k = 0; k <= 60; k++) {
          const x = x0 + ((x1 - x0) * k) / 60;
          d += `${k ? 'L' : 'M'}${x.toFixed(1)} ${(y + swell(x)).toFixed(1)}`;
        }
        el(ctx.root, 'path', { d, fill: 'none', stroke: ctx.c.rule, 'stroke-width': ctx.sw(1) }, trace(i * 0.06, 0.9));
      }
      if (names) label(ctx, ctx.root, x0 - 12, y + swell(x0), clip(ctx, r, side - 12, 12), { size: 12, at: 'end', v: 'mid', fill: ctx.c.ink });
    });
    if (names) C.forEach((c, j) => {
      const x = box.x + SX.at(j), y = box.y + SY.at(0) - SY.step / 2 + swell(x) - 6;
      label(ctx, ctx.root, x, y, clip(ctx, c, tilt ? 90 : SX.step - 3, tilt ? 11 : snug(ctx, C, SX.step - 3, 11)), { size: tilt ? 11 : snug(ctx, C, SX.step - 3, 11), at: tilt < 0 ? 'start' : tilt > 0 ? 'end' : 'middle', turn: tilt || undefined, fill: ctx.c.soft });
    });
    const top = [...cells].sort((a, b) => b.v - a.v).slice(0, Math.round(ctx.num('topLabels')));
    cells.forEach((k) => {
      const i = R.indexOf(k.r), j = C.indexOf(k.c), x = box.x + SX.at(j), y = box.y + SY.at(i) + swell(x), share = k.v / max, rad = k.v > 0 ? Math.max(1.4, full * Math.sqrt(share)) : 1.2, step = share * 100 >= ctx.num('break2') ? 2 : share * 100 >= ctx.num('break1') ? 1 : 0, band = ctx.num('colourBand'), fill = k.v <= 0 ? ctx.c.rule : band > 0 ? shade(ctx, Math.min(5, 1 + Math.floor(k.v / band)), 6) : shade(ctx, [1.5, 3, ctx.spot && k !== top[0] ? 4 : 5][step], 6), d = (i + j) * 0.04;
      live(el(ctx.root, 'circle', { cx: x, cy: y, r: rad, fill, stroke: ctx.c.card, 'stroke-width': 1.5 }, pop(d)), `r${i}`, `${k.r}, ${k.c}: ${ctx.fmt(k.v)} ${ctx.str('unit')}`);
      if (ctx.bool('dataLabels') && k.v > 0 && top.includes(k)) label(ctx, ctx.root, x, y, ctx.fmt(k.v), { size: Math.min(12, rad * 0.95), weight: 600, fill: onFill(ctx, fill), at: 'middle', v: 'mid', enter: fade(d + 0.3), attrs: { 'pointer-events': 'none', 'data-cs-rel': `mr${i}` } });
    });
  },
});
