import { defineChart } from '../../core/define';
import type { ChartData, Settings } from '../../core/types';
import { fitPitch, plateFields, stack } from '../shared/plates';
import { area, col, EMPHASIS, el, flag, floor, label, live, menu, N, noted, num, peak, quantile, settle, shade, slots, sum, trace, wants, words } from '../shared/kit';

const note = (s: Settings) => `Each plate is ${s.plateMeaning}; columns cover ${s.binWidth} ${s.binUnitWord}.`;

/** Counts per bin, from the Bins table or worked out from raw values. */
function binned(data: ChartData, s: Settings) {
  const from = Number(s.binStart), width = Number(s.binWidth), raw = (data.values ?? []).map((r) => N(r.value)).sort((a, b) => a - b);
  if (s.dataMode === 'values') {
    const counts = Array.from({ length: Math.round(Number(s.binCount)) }, () => 0);
    for (const v of raw) {
      const k = Math.floor((v - from) / width);
      if (k >= 0 && k < counts.length) counts[k]++;
    }
    return { counts, median: raw.length ? quantile(raw, 0.5) : null };
  }
  const counts = (data.bins ?? []).map((r) => Math.max(0, N(r.count))), half = sum(counts) / 2;
  let seen = 0;
  for (let k = 0; k < counts.length; k++) {
    if (seen + counts[k] >= half && counts[k] > 0) return { counts, median: from + width * (k + (half - seen) / counts[k]) };
    seen += counts[k];
  }
  return { counts, median: null };
}

export default defineChart({
  id: 'E14',
  name: 'Plate Histogram',
  family: 'essentials',
  kinds: ['distribution', 'bars'],
  description: 'A histogram stacked from plates, with bin edges below and the middle value flagged.',
  card: { width: 640, chartHeight: 330 },
  size: { w: 580, h: 330, responsive: true },
  dataSchema: { tables: [
    { key: 'bins', label: 'Bins', minRows: 0, maxRows: 40, columns: [col('count', 'Count', 'n', 'value', { min: 0 })] },
    { key: 'values', label: 'Raw values', minRows: 0, maxRows: 5000, columns: [col('value', 'Value', 'n', 'value')] },
  ] },
  defaultData: { bins: [3, 8, 15, 23, 28, 25, 18, 12, 8, 5, 3, 1].map((count) => ({ count })), values: [] },
  text: { title: 'Most runners finish inside the hour', subtitle: 'Finishing times in the harbour 10K, in five-minute groups', source: 'Sample data' },
  fields: [
    menu('dataMode', 'Data is', 'bins:Counts per bin (Bins table)|values:Raw values (Raw values table)', { section: 'Bins' }),
    num('binStart', 'First bin starts at', -1e6, 1e6, 0.5, 35, { section: 'Bins' }),
    num('binWidth', 'Bin width', 0.01, 1e6, 0.01, 5, { section: 'Bins' }),
    num('binCount', 'Number of bins', 1, 40, 1, 12, { section: 'Bins', when: (s) => s.dataMode === 'values' }),
    words('axisUnit', 'Edge label unit', '', { section: 'Bins' }),
    words('binUnitWord', 'Bin unit in words', 'minutes', { section: 'Bins' }),
    num('edgeLabelEvery', 'Edge label every', 1, 10, 1, 2, { section: 'Bins', unit: 'edges' }),
    ...plateFields({ value: 1, pitch: 8, width: 38, thick: 5 }),
    num('dotEvery', 'Long plate every', 0, 20, 1, 0, { section: 'Plates', unit: 'plates' }),
    menu('shadeByHeight', 'Shade columns by height', EMPHASIS, { section: 'Colour' }),
    flag('fillWidth', 'Spread bins across the width', true, { section: 'Layout' }),
    num('binPitch', 'Bin spacing', 8, 100, 1, 46, { section: 'Layout', unit: 'px', when: (s) => s.fillWidth === false }),
    flag('autoFit', 'Shrink to fit tall piles', true, { section: 'Layout' }),
    flag('showMedian', 'Median flag', true, { section: 'Median' }),
    menu('medianPlace', 'Flag position', 'exact:Exactly, by interpolation|bin:In the middle of its bin', { section: 'Median' }),
    words('medianText', 'Flag text', 'Half are in by {v}', { section: 'Median', help: '{v} becomes the median.' }),
    words('plateMeaning', 'One plate is', 'one runner', { section: 'Wording' }),
    words('measure', 'What is counted', 'runners', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  validate: (data, s) => (sum(binned(data, s).counts) > 0 ? [] : [{ message: s.dataMode === 'values' ? 'No raw values fall inside the bins yet.' : 'Add at least one count to the Bins table.', fatal: true }]),
  draw(ctx) {
    const { counts, median } = binned(ctx.data, ctx.s), names = ctx.bool('categoryLabels'), nb = noted(ctx, note(ctx.s));
    const box = area(0, ctx.bool('showMedian') ? ctx.fs(12) + 18 : ctx.fs(14) + 8, ctx.w, nb.b - (names ? ctx.fs(10.5) + 16 : 6)), top = peak(counts, 1e-9), k0 = counts.indexOf(top);
    const S = slots(counts.length, ctx.bool('fillWidth') ? box.w / counts.length : ctx.num('binPitch'), box.w), pitch = fitPitch(ctx, top / ctx.num('unitValue'), box.h - ctx.fs(13) - 6);
    const width = ctx.bool('autoFit') ? Math.min(ctx.num('plateLength'), S.step * 0.86) : ctx.num('plateLength'), start = S.at(0) - S.step / 2;
    const from = ctx.num('binStart'), bw = ctx.num('binWidth'), byH = wants(ctx, 'shadeByHeight', !ctx.spot), edge = (k: number) => ctx.fmt(Math.round((from + bw * k) * 1e6) / 1e6);
    counts.forEach((v, i) => {
      const g = live(el(ctx.root, 'g'), i, `${edge(i)}–${edge(i + 1)}${ctx.str('axisUnit') || ` ${ctx.str('binUnitWord')}`}: ${ctx.fmt(v)} ${ctx.str('measure')}`);
      const y = stack(ctx, g, { x: S.at(i), base: box.b, count: v / ctx.num('unitValue'), pitch, width, thick: ctx.num('plateWidth') * Math.min(1, pitch / ctx.num('plateStep')), uneven: ctx.num('widthJitter'), mottled: ctx.num('opacityJitter'), ruler: ctx.num('dotEvery'), fill: ctx.spot && i === k0 ? ctx.c.accent : byH ? shade(ctx, 1 + (v / top) * 3.6, 6) : ctx.c.series[ctx.spot ? 1 : 0], delay: i * 0.05, seed: i });
      if (ctx.bool('dataLabels') && i === k0) label(ctx, g, S.at(i), y - 7, ctx.fmt(v), { size: 14, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 3, enter: settle(0.7) });
    });
    floor(ctx, ctx.root, start, start + S.step * counts.length, box.b + 1);
    if (names) for (let k = 0; k <= counts.length; k++) {
      const x = start + S.step * k, long = k % Math.round(ctx.num('edgeLabelEvery')) === 0;
      el(ctx.root, 'line', { x1: x, x2: x, y1: box.b + 1, y2: box.b + (long ? 8 : 5), stroke: long ? ctx.c.ink : ctx.c.rule, 'stroke-width': ctx.sw(1) });
      if (long) label(ctx, ctx.root, x, box.b + 12, `${edge(k)}${ctx.str('axisUnit')}`, { size: 10.5, v: 'top', fill: ctx.c.faint, at: k === 0 ? 'start' : k === counts.length ? 'end' : 'middle' });
    }
    if (ctx.bool('showMedian') && median !== null) {
      const at = (median - from) / bw, x = start + S.step * (ctx.str('medianPlace') === 'bin' ? Math.floor(at) + 0.5 : at), text = ctx.str('medianText').replace('{v}', ctx.fmt(Math.round(median * 10) / 10));
      const right = x < ctx.w * 0.6;
      el(ctx.root, 'path', { d: `M${x} ${box.b}V6H${x + (right ? 8 : -8)}`, fill: 'none', stroke: ctx.spot ? ctx.c.ink : ctx.c.accent, 'stroke-width': ctx.sw(1.3) }, trace(0.6, 0.6));
      label(ctx, ctx.root, x + (right ? 13 : -13), 6, text, { size: 12, weight: 600, fill: ctx.c.ink, v: 'mid', at: right ? 'start' : 'end', enter: settle(1, 0, right ? -8 : 8) });
    }
  },
});
