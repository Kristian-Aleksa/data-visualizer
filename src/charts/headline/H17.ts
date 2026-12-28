import { defineChart } from '../../core/define';
import { bell } from '../../core/rnd';
import type { Settings } from '../../core/types';
import { area, clip, col, el, EMPHASIS, flag, gridX, label, line, live, menu, N, noted, num, onFill, peak, poly, quantile, reach, settle, shade, slots, uniq, wants, words, fade, type P } from '../shared/kit';

const note = (s: Settings) => `Thicker where more of the ${s.measure} fall. The pale bar is the middle half; the dot is the middle value.`;
const demo = ([['Walk-in', 9, 0.3, 60], ['Online', 15, 0.34, 70], ['Phone', 24, 0.3, 60], ['Referral', 38, 0.26, 60]] as const).flatMap(([group, mid, sd, n], g) => Array.from({ length: n }, (_, i) => ({ group, value: Math.round(mid * Math.exp(sd * bell(i, 240 + g)) * 10) / 10 })));

export default defineChart({
  id: 'H17',
  name: 'Drift Shapes',
  family: 'headline',
  kinds: ['distribution'],
  description: 'Violin shapes lying along one scale, with the middle half drawn inside.',
  card: { width: 700, chartHeight: 370 },
  size: { w: 640, h: 370, responsive: true },
  dataSchema: { tables: [
    { key: 'samples', label: 'Samples', minRows: 2, maxRows: 20000, columns: [col('group', 'Group', 't', 'category'), col('value', 'Value', 'n', 'value')] },
    { key: 'groups', label: 'Smoothing (optional)', minRows: 0, maxRows: 20, columns: [col('group', 'Group', 't', 'category'), col('bandwidth', 'Smoothing width', 'n', 'value', { min: 0.0001 })] },
  ] },
  defaultData: { samples: demo, groups: [] },
  text: { title: 'Referrals wait longest at the clinic', subtitle: 'Days until the first appointment, by how people got in touch', source: 'Sample data' },
  fields: [
    num('yMax', 'Scale end', 0.1, 1e6, 0.1, 60, { section: 'Scale' }),
    num('gridStep', 'Grid line every', 0.1, 1e6, 0.1, 10, { section: 'Scale' }),
    flag('autoRange', 'Extend the scale to fit the data', true, { section: 'Scale' }),
    num('halfWidth', 'Shape half-height', 4, 80, 1, 32, { section: 'Shapes', unit: 'px' }),
    num('spacing', 'Shape spacing', 20, 160, 1, 84, { section: 'Shapes', unit: 'px' }),
    num('smoothing', 'Automatic smoothing', 0.1, 4, 0.05, 1, { section: 'Shapes', unit: '×' }),
    num('tailPad', 'Tail length', 0, 5, 0.1, 2, { section: 'Shapes', unit: '× smoothing' }),
    num('points', 'Outline points', 8, 200, 1, 80, { section: 'Shapes' }),
    menu('highlightSlowest', 'Accent the highest median', EMPHASIS, { section: 'Shapes' }),
    words('measure', 'What each sample is', 'patients', { section: 'Wording' }),
  ],
  defaults: { numSuffix: ' d' },
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), rows = (ctx.data.samples ?? []).map((r) => ({ g: String(r.group), v: N(r.value) })), own = new Map((ctx.data.groups ?? []).map((r) => [String(r.group), N(r.bandwidth)])), n = Math.round(ctx.num('points'));
    const G = uniq(rows.map((r) => r.g)).map((g) => {
      const v = rows.filter((r) => r.g === g).map((r) => r.v).sort((a, b) => a - b), mean = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, v.length - 1)), iqr = quantile(v, 0.75) - quantile(v, 0.25);
      // Silverman's rule of thumb unless the Smoothing table gives a width
      const h = own.get(g) || Math.max(1e-6, 0.9 * Math.min(sd || Infinity, iqr / 1.34 || sd || 1) * v.length ** -0.2 * ctx.num('smoothing')) || 1, a = v[0] - h * ctx.num('tailPad'), b = v[v.length - 1] + h * ctx.num('tailPad');
      const xs = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), d = xs.map((x) => v.reduce((s, y) => s + Math.exp(-0.5 * ((x - y) / h) ** 2), 0) / (v.length * h));
      return { g, v, xs: b > a ? xs : [a - 1e-6, a, a + 1e-6], d, mid: quantile(v, 0.5), q1: quantile(v, 0.25), q3: quantile(v, 0.75) };
    });
    const names = ctx.bool('categoryLabels'), box = area(names ? 74 : 6, 14, ctx.w - 10, nb.b - 22), lo = Math.min(0, ...G.flatMap((g) => g.xs[0] < 0 && g.v[0] >= 0 ? [0] : [g.xs[0]]));
    let hi = ctx.num('yMax');
    if (ctx.bool('autoRange')) hi = Math.max(hi, ...G.map((g) => g.xs[g.xs.length - 1]));
    if (hi <= lo) hi = lo + 1;
    const X = line(lo, hi, box.x, box.r), step = Math.max(ctx.num('gridStep'), (hi - lo) / 24), S = slots(G.length, ctx.num('spacing'), box.h), half = Math.min(ctx.num('halfWidth'), S.step * 0.47);
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) gridX(ctx, ctx.root, box, X(v), ctx.fmt(Math.round(v * 1e6) / 1e6), { solid: Math.abs(v) < 1e-9 });
    const byMid = [...G].sort((a, b) => a.mid - b.mid), hot = wants(ctx, 'highlightSlowest', ctx.spot);
    G.forEach((g, i) => {
      const y = box.y + S.at(i), top = peak(g.d, 1e-12), fill = hot && g === byMid[G.length - 1] ? ctx.c.accent : shade(ctx, 4.5 - (byMid.indexOf(g) / Math.max(1, G.length - 1)) * 2.6, 6), d = i * 0.12;
      const up = g.xs.map((x, k): P => [X(x), y - ((g.d[k] ?? top) / top) * half]), down = g.xs.map((x, k): P => [X(x), y + ((g.d[k] ?? top) / top) * half]).reverse();
      const c = live(el(ctx.root, 'g'), i, `${g.g}\nMiddle value: ${ctx.fmt(Math.round(g.mid * 10) / 10)}\nMiddle half: ${ctx.fmt(Math.round(g.q1 * 10) / 10)} to ${ctx.fmt(Math.round(g.q3 * 10) / 10)}\n${g.v.length} ${ctx.str('measure')}`);
      el(c, 'path', { d: `${poly([...up, ...down])}Z`, fill, 'stroke-linejoin': 'round' }, reach(X(g.mid), d, 0.8));
      const ink = onFill(ctx, fill);
      el(c, 'rect', { x: X(g.q1), y: y - 3, width: Math.max(1, X(g.q3) - X(g.q1)), height: 6, rx: 3, fill: ink, 'fill-opacity': 0.45 }, reach(X(g.mid), d + 0.3, 0.6));
      el(c, 'circle', { cx: X(g.mid), cy: y, r: 5, fill: ink }, fade(d + 0.6));
      if (names) label(ctx, c, 0, y, clip(ctx, g.g, 66, 12.5, 600), { size: 12.5, weight: 600, fill: ctx.c.ink, v: 'mid' });
      if (ctx.bool('dataLabels')) label(ctx, c, X(g.mid), y - half - 6, ctx.fmt(Math.round(g.mid * 10) / 10), { size: 13, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 3, enter: settle(d + 0.7) });
    });
  },
});
