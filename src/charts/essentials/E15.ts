import { defineChart } from '../../core/define';
import { wiggle } from '../../core/rnd';
import type { ChartData, Settings } from '../../core/types';
import { area, clip, col, el, EMPHASIS, fade, flag, gridX, label, line, live, menu, N, noted, num, peak, pop, quantile, reach, settle, shade, slots, uniq, wants, words, onFill } from '../shared/kit';

interface Box5 { name: string; lo: number; q1: number; mid: number; q3: number; hi: number; out: number[] }
/** Five-number summaries, typed in or worked out from raw samples (whiskers reach 1.5 × the box). */
function boxesOf(data: ChartData, s: Settings): Box5[] {
  if (s.dataMode !== 'samples') return (data.boxes ?? []).map((r) => ({ name: String(r.label), lo: N(r.min), q1: N(r.q1), mid: N(r.median), q3: N(r.q3), hi: N(r.max), out: String(r.outliers ?? '').split(/[;,\s]+/).filter(Boolean).map(Number).filter(Number.isFinite) }));
  return uniq((data.samples ?? []).map((r) => String(r.group))).slice(0, 8).map((name) => {
    const v = (data.samples ?? []).filter((r) => String(r.group) === name).map((r) => N(r.value)).sort((a, b) => a - b), q1 = quantile(v, 0.25), q3 = quantile(v, 0.75), far = 1.5 * (q3 - q1), inside = v.filter((x) => x >= q1 - far && x <= q3 + far);
    return { name, lo: inside[0] ?? q1, q1, mid: quantile(v, 0.5), q3, hi: inside[inside.length - 1] ?? q3, out: v.filter((x) => x < q1 - far || x > q3 + far) };
  });
}
const note = (s: Settings) => `The bar is the middle half of the ${s.measure}s and the notch its middle value; rings are outliers.`;

export default defineChart({
  id: 'E15',
  name: 'Lying Box Plot',
  family: 'essentials',
  kinds: ['distribution'],
  description: 'Box plots laid on their side: a capsule for the middle half, a notch at the median, rings for outliers.',
  card: { width: 640, chartHeight: 310 },
  size: { w: 580, h: 310, responsive: true },
  dataSchema: { tables: [
    { key: 'boxes', label: 'Summaries', minRows: 0, maxRows: 8, columns: [col('label', 'Label', 't', 'label'), ...[['min', 'Min'], ['q1', 'Q1'], ['median', 'Median'], ['q3', 'Q3'], ['max', 'Max']].map(([k, l]) => col(k, l, 'n', 'value')), col('outliers', 'Outliers', 't', undefined, { required: false, help: 'Separate several with spaces.' })] },
    { key: 'samples', label: 'Raw samples', minRows: 0, maxRows: 20000, columns: [col('group', 'Group', 't', 'category'), col('value', 'Value', 'n', 'value')] },
  ] },
  defaultData: { boxes: [['Letters', 1, 1.8, 2.3, 3, 4.4, '6.1'], ['Small parcels', 1.6, 2.7, 3.6, 4.8, 7, '9.4'], ['Large parcels', 2.4, 4.1, 5.5, 7.6, 11.2, '14.3 15.1'], ['Overseas', 5, 7.9, 10.4, 13.2, 18.5, '22.6']].map(([label, min, q1, median, q3, max, outliers]) => ({ label, min, q1, median, q3, max, outliers })), samples: [] },
  text: { title: 'How long the post really takes', subtitle: 'Delivery time by type of item, in days', source: 'Sample data' },
  fields: [
    menu('dataMode', 'Data is', 'summary:Five-number summaries|samples:Raw samples (worked out for you)', { section: 'Data' }),
    num('yMax', 'Scale end', 0.1, 1e6, 0.1, 24, { section: 'Scale' }),
    num('gridStep', 'Grid line every', 0.1, 1e6, 0.1, 4, { section: 'Scale' }),
    flag('autoRange', 'Extend the scale to fit the data', true, { section: 'Scale' }),
    words('axisUnit', 'Unit', ' d', { section: 'Scale' }),
    num('boxWidth', 'Box thickness', 4, 70, 1, 24, { section: 'Boxes', unit: 'px' }),
    num('boxRadius', 'Corner radius', 0, 35, 1, 12, { section: 'Boxes', unit: 'px' }),
    num('capWidth', 'Whisker cap size', 0, 40, 1, 9, { section: 'Boxes', unit: 'px' }),
    num('boxSpacing', 'Box spacing', 20, 160, 1, 62, { section: 'Boxes', unit: 'px' }),
    num('outlierJitter', 'Outlier spread', 0, 30, 1, 0, { section: 'Outliers', unit: 'px' }),
    num('outlierRadius', 'Outlier size', 0.5, 8, 0.1, 3.4, { section: 'Outliers', unit: 'px' }),
    menu('shadeBy', 'Darkest box', 'median:The lowest median|row:The first row', { section: 'Colour' }),
    menu('highlightSlowest', 'Accent the highest median', EMPHASIS, { section: 'Colour' }),
    words('measure', 'What is measured', 'delivery time', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  validate: (data, s) => (boxesOf(data, s).length ? [] : [{ message: s.dataMode === 'samples' ? 'Add raw samples to the second table.' : 'Add at least one summary row.', fatal: true }]),
  draw(ctx) {
    const boxes = boxesOf(ctx.data, ctx.s), nb = noted(ctx, note(ctx.s)), u = ctx.str('axisUnit'), names = ctx.bool('categoryLabels');
    const side = names ? Math.min(ctx.w * 0.3, 96) : 4, low = Math.min(0, ...boxes.flatMap((b) => [b.lo, ...b.out]));
    let end = ctx.num('yMax');
    if (ctx.bool('autoRange')) end = Math.max(end, peak(boxes.flatMap((b) => [b.hi, ...b.out])));
    if (end <= low) end = low + 1;
    const area1 = area(side, 6, ctx.w - 14, nb.b - ctx.fs(10) - 12), X = line(low, end, area1.x, area1.r), S = slots(boxes.length, ctx.num('boxSpacing'), area1.h);
    const step = Math.max(ctx.num('gridStep'), (end - low) / 24);
    for (let v = Math.ceil(low / step) * step; v <= end + 1e-9; v += step) gridX(ctx, ctx.root, area1, X(v), `${ctx.fmt(Math.round(v * 1e6) / 1e6)}${u}`, { solid: Math.abs(v) < 1e-9 });
    const byMid = [...boxes].sort((a, b) => a.mid - b.mid), slow = byMid[byMid.length - 1], hot = wants(ctx, 'highlightSlowest', ctx.spot);
    boxes.forEach((b, i) => {
      const y = S.at(i), h = Math.min(ctx.num('boxWidth'), S.step * 0.8), rank = ctx.str('shadeBy') === 'row' ? i : byMid.indexOf(b), fill = hot && b === slow ? ctx.c.accent : shade(ctx, 4.4 - (rank / Math.max(1, boxes.length - 1)) * 2.6, 6), d = i * 0.1;
      const g = live(el(ctx.root, 'g'), i, `${b.name}\nMiddle value: ${ctx.fmt(b.mid)}${u}\nMiddle half: ${ctx.fmt(b.q1)}–${ctx.fmt(b.q3)}${u}\nRange: ${ctx.fmt(b.lo)}–${ctx.fmt(b.hi)}${u}`), cap = ctx.num('capWidth') / 2;
      el(g, 'path', { d: `M${X(b.lo)} ${y}H${X(b.hi)}M${X(b.lo)} ${y - cap}V${y + cap}M${X(b.hi)} ${y - cap}V${y + cap}`, stroke: fill, 'stroke-width': ctx.sw(1.5), fill: 'none' }, reach(X(b.mid), d, 0.5));
      const w = Math.max(1, X(b.q3) - X(b.q1));
      el(g, 'rect', { x: X(b.q1), y: y - h / 2, width: w, height: h, rx: Math.min(ctx.num('boxRadius'), h / 2, w / 2), fill }, reach(X(b.mid), d + 0.15, 0.6));
      el(g, 'line', { x1: X(b.mid), x2: X(b.mid), y1: y - h / 2 + 4, y2: y + h / 2 - 4, stroke: onFill(ctx, fill), 'stroke-width': 2.4, 'stroke-linecap': 'round' }, fade(d + 0.6));
      b.out.forEach((v, k) => el(g, 'circle', { cx: X(v), cy: y + ctx.num('outlierJitter') * wiggle(k + i * 40, 2), r: ctx.num('outlierRadius'), fill: ctx.c.card, stroke: fill, 'stroke-width': ctx.sw(1.3) }, pop(d + 0.6 + k * 0.05)));
      if (names) label(ctx, g, 0, y, clip(ctx, b.name, side - 10, 12), { size: 12, v: 'mid', fill: ctx.c.ink });
      if (ctx.bool('dataLabels')) label(ctx, g, X(b.mid), y - h / 2 - 6, `${ctx.fmt(b.mid)}${u}`, { size: 12, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 3, enter: settle(d + 0.6) });
    });
  },
});
