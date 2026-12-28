import { mix } from '../../core/color';
import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { clip, col, el, hue, label, live, N, num, flag, peak, pop, rise, settle, sum, uniq, words, fade } from '../shared/kit';

const sites: [string, number, number, number][] = [['Harbour', 3.6, 1.2, 11], ['Old town', 2.4, 2.6, 9], ['Station', 1.4, 3.8, 13], ['Hillside', 3, 3, 5]];
const demo = sites.flatMap(([plane, cx, cy, top], p) => Array.from({ length: 6 }, (_, c) => Array.from({ length: 6 }, (_, r) => ({ plane, column: `Street ${c + 1}`, row: `Block ${'ABCDEF'[r]}`, value: Math.max(0, Math.round(top * Math.exp(-((c - cx) ** 2 + (r - cy) ** 2) / 6) + noise(p * 40 + c * 7 + r, 170) * 2.4)) }))).flat());

export default defineChart({
  id: 'S08',
  name: 'Little Cities',
  family: 'story',
  kinds: ['heatmap'],
  description: 'Every group is a small block model, each cell a tower as tall as its value.',
  card: { width: 960, chartHeight: 330 },
  size: { w: 900, h: 330, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 2000, columns: [col('plane', 'Model', 't', 'group'), col('column', 'Column', 't', 'category'), col('row', 'Row', 't', 'category'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo },
  text: { title: 'Four neighbourhoods, one scale', subtitle: 'Storeys approved per block in the last ten years', source: 'Sample data' },
  fields: [
    num('pitch', 'Block size', 4, 60, 0.5, 22, { section: 'Models', unit: 'px' }),
    num('deckGap', 'Gap between models', 0, 200, 1, 18, { section: 'Models', unit: 'px' }),
    num('perRow', 'Models per row', 1, 8, 1, 4, { section: 'Models', help: 'At most. Tall cards use fewer when the models get bigger that way.' }),
    flag('autoFit', 'Shrink to fit more or bigger models', true, { section: 'Models' }),
    num('slabOpacity', 'Ground opacity', 0, 1, 0.05, 1, { section: 'Models' }),
    num('dotBase', 'Tower footprint', 5, 100, 1, 78, { section: 'Towers', unit: '% of block' }),
    num('dotScale', 'Tower height for the largest', 0, 300, 1, 140, { section: 'Towers', unit: 'px' }),
    words('unit', 'Value unit (tooltips)', 'storeys', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, dataLabels: true },
  paletteNeeds: ['categorical'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ p: String(r.plane), c: String(r.column), r: String(r.row), v: N(r.value) })), P = uniq(rows.map((r) => r.p)), C = uniq(rows.map((r) => r.c)), R = uniq(rows.map((r) => r.r)), names = ctx.bool('categoryLabels');
    const wUnits = (C.length + R.length) * 0.866, hUnits = (C.length + R.length) * 0.5, foot = names ? ctx.fs(14) + (ctx.bool('dataLabels') ? ctx.fs(16) : 0) + 12 : 6;
    // blocks and towers shrink together so the whole set always fits
    const most = Math.min(P.length, Math.round(ctx.num('perRow'))), fits = (n: number) => Math.min(1, (ctx.w - ctx.num('deckGap') * (n - 1)) / n / (wUnits * ctx.num('pitch')), ctx.h / Math.ceil(P.length / n) / (hUnits * ctx.num('pitch') + ctx.num('dotScale') + foot));
    let across = most;
    if (ctx.bool('autoFit')) for (let n = most - 1; n >= 1; n--) if (fits(n) > fits(across) * 1.15) across = n;
    const slotH = ctx.h / Math.ceil(P.length / across), k = ctx.bool('autoFit') ? fits(across) : 1, u = ctx.num('pitch') * k, tall = ctx.num('dotScale') * k, max = peak(rows.map((r) => r.v), 1e-9);
    const full = across * wUnits * u + (across - 1) * ctx.num('deckGap'), best = P.reduce((m, p) => (sum(rows.filter((r) => r.p === p).map((r) => r.v)) > sum(rows.filter((r) => r.p === m).map((r) => r.v)) ? p : m), P[0]);
    P.forEach((p, i) => {
      const base = ctx.spot ? (p === best ? ctx.c.accent : ctx.c.series[1]) : hue(ctx, i), x0 = (ctx.w - full) / 2 + (i % across) * (wUnits * u + ctx.num('deckGap')) + R.length * 0.866 * u, block = hUnits * u + tall + foot, y0 = Math.floor(i / across) * slotH + (slotH - block) / 2 + tall;
      const iso = (c: number, r: number, h = 0) => [x0 + (c - r) * 0.866 * u, y0 + (c + r) * 0.5 * u - h] as const, pt = (q: readonly [number, number]) => `${q[0].toFixed(2)},${q[1].toFixed(2)}`, d0 = i * 0.15;
      const g = live(el(ctx.root, 'g'), i);
      if (ctx.num('slabOpacity') > 0) el(g, 'polygon', { points: [iso(-0.25, -0.25), iso(C.length + 0.25, -0.25), iso(C.length + 0.25, R.length + 0.25), iso(-0.25, R.length + 0.25)].map(pt).join(' '), fill: ctx.c.wash, 'fill-opacity': ctx.num('slabOpacity') }, fade(d0));
      const own = rows.filter((r) => r.p === p), s = ctx.num('dotBase') / 200, top = mix(base, ctx.c.card, 0.22), left = base, right = mix(base, '#000000', 0.24);
      // painted back to front, so nearer towers cover the ones behind
      own.map((o) => ({ ...o, i: C.indexOf(o.c), j: R.indexOf(o.r) })).sort((a, b) => a.i + a.j - (b.i + b.j)).forEach((o) => {
        const h = (o.v / max) * tall, cx = o.i + 0.5, cy = o.j + 0.5, t = d0 + 0.15 + (o.i + o.j) * 0.035, floorY = iso(cx, cy)[1];
        const A = iso(cx - s, cy - s, h), B = iso(cx + s, cy - s, h), Cc = iso(cx + s, cy + s, h), D = iso(cx - s, cy + s, h), b2 = iso(cx + s, cy - s), c2 = iso(cx + s, cy + s), d2 = iso(cx - s, cy + s);
        const box = el(g, 'g', {}, h > 0.5 ? rise(floorY + s * u, t, 0.6) : pop(t, 0.3));
        box.tip = `${p}\n${o.c}, ${o.r}: ${ctx.fmt(o.v)} ${ctx.str('unit')}`;
        if (h > 0.5) {
          el(box, 'polygon', { points: [D, Cc, c2, d2].map(pt).join(' '), fill: left });
          el(box, 'polygon', { points: [Cc, B, b2, c2].map(pt).join(' '), fill: right });
        }
        el(box, 'polygon', { points: [A, B, Cc, D].map(pt).join(' '), fill: h > 0.5 ? top : mix(base, ctx.c.card, 0.7) });
      });
      if (!names) return;
      const mid = iso(C.length / 2, R.length / 2)[0], y = iso(C.length, R.length)[1] + 14;
      label(ctx, g, mid, y, clip(ctx, p, wUnits * u + ctx.num('deckGap'), 14, 600), { size: 14, weight: 600, fill: ctx.c.ink, at: 'middle', v: 'top', enter: settle(d0 + 0.4, 6) });
      if (ctx.bool('dataLabels')) label(ctx, g, mid, y + ctx.fs(17), `${ctx.fmt(sum(own.map((o) => o.v)))} ${ctx.str('unit')}`, { size: 12, at: 'middle', v: 'top', enter: fade(d0 + 0.5) });
    });
  },
});
