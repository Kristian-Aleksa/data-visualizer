import { defineChart } from '../../core/define';
import { mix } from '../../core/color';
import type { ChartData, Settings } from '../../core/types';
import { area, clip, col, el, fade, gridX, label, line, live, menu, N, noted, num, peak, rise, settle, shade, slots, smooth, trace, under, uniq, words, type P } from '../shared/kit';

const note = (s: Settings) => `Each hill shows where one group’s ${s.tooltipText}s fall; the peak is the typical value.`;
interface Hill { name: string; f: (x: number) => number; at: number }
/** Hills from a typical value and spread, or from raw samples (Gaussian smoothing). */
function hills(d: ChartData, s: Settings): Hill[] {
  if (s.shapeFrom !== 'samples') return (d.rows ?? []).map((r) => {
    const m = N(r.centre), sd = Math.max(1e-6, N(r.spread)), second = Number(s.bumpShare), at2 = m * Number(s.bumpAt);
    return { name: String(r.name), at: m, f: (x) => Math.exp(-0.5 * ((x - m) / sd) ** 2) + second * Math.exp(-0.5 * ((x - at2) / (sd * 1.2)) ** 2) };
  });
  return uniq((d.samples ?? []).map((r) => String(r.name))).slice(0, 12).map((name) => {
    const v = (d.samples ?? []).filter((r) => String(r.name) === name).map((r) => N(r.value)), mean = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, v.length - 1)) || 1, h = 1.06 * sd * v.length ** -0.2, f = (x: number) => v.reduce((a, y) => a + Math.exp(-0.5 * ((x - y) / h) ** 2), 0), lo = Math.min(...v), hi = Math.max(...v);
    let at = lo;
    for (let k = 0; k <= 200; k++) if (f(lo + ((hi - lo) * k) / 200) > f(at)) at = lo + ((hi - lo) * k) / 200;
    return { name, at, f };
  });
}

export default defineChart({
  id: 'S18',
  name: 'Hill Range',
  family: 'story',
  kinds: ['distribution'],
  description: 'Filled hills in a row, each overlapping the one behind, with the summits labelled.',
  card: { width: 740, chartHeight: 400 },
  size: { w: 680, h: 400, responsive: true },
  dataSchema: { tables: [
    { key: 'rows', label: 'Hills', minRows: 0, maxRows: 12, columns: [col('name', 'Group', 't', 'label'), col('centre', 'Typical value', 'n', 'value'), col('spread', 'Spread', 'n', 'value', { min: 0.0001 })] },
    { key: 'samples', label: 'Samples', minRows: 0, maxRows: 20000, columns: [col('name', 'Group', 't', 'group'), col('value', 'Value', 'n', 'value')] },
  ] },
  defaultData: { rows: [['Crocus', 9, 2.1], ['Daffodil', 13.5, 2.5], ['Tulip', 18, 2.3], ['Peony', 23.5, 2], ['Rose', 29, 3.6], ['Dahlia', 36.5, 3.4]].map(([name, centre, spread]) => ({ name, centre, spread })), samples: [] },
  text: { title: 'Something is always in bloom', subtitle: 'When visitors photographed each flower, by week of the year', source: 'Sample data' },
  fields: [
    menu('shapeFrom', 'Hills come from', 'typical:Typical value and spread (the Hills table)|samples:Raw samples (the Samples table)', { section: 'Data' }),
    num('bumpShare', 'Second bump height', 0, 2, 0.05, 0, { section: 'Data' }),
    num('bumpAt', 'Second bump at', 1, 5, 0.05, 1.5, { section: 'Data', unit: '× typical' }),
    num('xMin', 'Axis start', -1e9, 1e9, 1, 1, { section: 'Axis' }),
    num('xMax', 'Axis end', 0.001, 1e9, 1, 48, { section: 'Axis' }),
    num('tickEvery', 'Tick every', 0.001, 1e9, 1, 6, { section: 'Axis' }),
    words('valueSuffix', 'Value suffix', '', { section: 'Axis' }),
    num('ridgeHeight', 'Hill height', 5, 200, 1, 104, { section: 'Hills', unit: 'px' }),
    num('rowPitch', 'Row spacing', 10, 120, 1, 52, { section: 'Hills', unit: 'px' }),
    num('samplesPerRidge', 'Points per hill', 8, 300, 1, 90, { section: 'Hills' }),
    num('slabOpacity', 'Hill cover', 0, 1, 0.05, 0.92, { section: 'Hills' }),
    words('tooltipText', 'What is measured', 'photo', { section: 'Wording' }),
  ],
  defaults: { numPrefix: 'week ' },
  supports: { dataLabels: true, categoryLabels: true, axes: true, grid: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  validate: (d, s) => (hills(d, s).length ? [] : [{ message: s.shapeFrom === 'samples' ? 'Add raw samples to the second table.' : 'Add at least one hill.', fatal: true }]),
  draw(ctx) {
    const H = hills(ctx.data, ctx.s), nb = noted(ctx, note(ctx.s)), names = ctx.bool('categoryLabels'), axes = ctx.bool('showAxes'), lo = ctx.num('xMin'), hi = ctx.num('xMax') > lo ? ctx.num('xMax') : lo + 1, n = Math.round(ctx.num('samplesPerRidge')), u = ctx.str('valueSuffix'), bare = (v: number) => ctx.fmt(v).replace(ctx.str('numPrefix'), '');
    const box = area(names ? 78 : 4, 0, ctx.w - 6, nb.b - (axes ? ctx.fs(10) + 14 : 4)), X = line(lo, hi, box.x, box.r), xs = Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n), tops = H.map((h) => peak([...xs.map(h.f), h.at >= lo && h.at <= hi ? h.f(h.at) : 0], 1e-9));
    // the back row needs its full height above it; the rest share what is left
    const room = Math.min(ctx.num('ridgeHeight'), box.h * 0.62), S = slots(H.length, ctx.num('rowPitch'), box.h - room), Y = (i: number) => room + S.at(i) + S.step / 2, step = Math.max(ctx.num('tickEvery'), (hi - lo) / 40);
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) if (axes || ctx.bool('showGrid')) gridX(ctx, ctx.root, ctx.bool('showGrid') ? area(box.x, room * 0.4, box.r, box.b) : { ...box, y: box.b }, X(v), axes ? `${bare(Math.round(v * 1e6) / 1e6)}${u}` : null);
    H.forEach((h, i) => {
      const y = Y(i), pts = xs.map((x): P => [X(x), y - (h.f(x) / tops[i]) * room * 0.96]), base = ctx.spot ? (i === H.length - 1 ? ctx.c.accent : shade(ctx, 1.4 + (i / H.length) * 2.8, 6)) : shade(ctx, 1.2 + (i / Math.max(1, H.length - 1)) * 3.4, 6), d = i * 0.12, g = live(el(ctx.root, 'g'), i, `${h.name}\nTypical ${ctx.str('tooltipText')}: ${ctx.fmt(Math.round(h.at * 100) / 100)}${u}`);
      if (ctx.num('slabOpacity') > 0) el(g, 'path', { d: under(pts, y), fill: base, 'fill-opacity': ctx.num('slabOpacity') }, rise(y, d, 0.8));
      el(g, 'path', { d: smooth(pts), fill: 'none', stroke: ctx.c.card, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, rise(y, d, 0.8));
      el(g, 'line', { x1: box.x, x2: box.r, y1: y, y2: y, stroke: mix(base, ctx.c.card, 0.2), 'stroke-width': ctx.sw(1) }, trace(d, 0.6));
      if (names) label(ctx, g, 0, y - 4, clip(ctx, h.name, box.x - 8, 13, 600), { size: 13, weight: 600, fill: ctx.c.ink, enter: settle(d + 0.1, 0, -8) });
      if (ctx.bool('dataLabels') && h.at >= lo && h.at <= hi) label(ctx, g, X(h.at), y - room * 0.96 - 5, `${ctx.fmt(Math.round(h.at * 100) / 100)}${u}`, { size: 11.5, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 3, enter: fade(d + 0.6) });
    });
  },
});
