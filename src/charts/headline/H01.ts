import { defineChart } from '../../core/define';
import { area, clip, col, el, floor, hue, label, live, menu, N, num, onFill, ORDER, ordered, peak, progress, shade, slots, tab, textWidth, words } from '../shared/kit';

export default defineChart({
  id: 'H01',
  name: 'Block Bars',
  family: 'headline',
  kinds: ['bars', 'ranking'],
  description: 'Broad blocks with the number and the name written inside them.',
  card: { width: 700, chartHeight: 330 },
  size: { w: 640, h: 330, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 24, columns: [col('label', 'Label', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Day pass', 318], ['Weekend', 541], ['Season', 402], ['Family', 187]].map(([label, value]) => ({ label, value })) },
  text: { title: 'Weekend tickets fill the lido', subtitle: 'Tickets sold in the first week of summer', source: 'Sample data' },
  fields: [
    num('barWidth', 'Block width', 5, 100, 1, 95, { section: 'Blocks', unit: '% of slot' }),
    num('radius', 'Corner rounding', 0, 99, 1, 10, { section: 'Blocks', unit: 'px' }),
    num('headroom', 'Space above the tallest block', 0, 100, 1, 2, { section: 'Blocks', unit: '%' }),
    menu('colorBy', 'Colour blocks by', 'rank:Rank (largest strongest)|one:One colour|position:Position (series colours)', { section: 'Blocks' }),
    menu('sort', 'Order', ORDER, { section: 'Blocks' }),
    num('labelGap', 'Number inset', 0, 40, 1, 14, { section: 'Labels', unit: 'px' }),
    num('valueSize', 'Number size', 6, 60, 1, 30, { section: 'Labels', unit: 'px' }),
    num('axisSize', 'Name size', 5, 30, 0.5, 13, { section: 'Labels', unit: 'px' }),
    words('measure', 'What is measured', 'tickets', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: (ctx) => 0.9 + ctx.rows.length * 0.09 * ctx.stagger,
  draw(ctx) {
    const rows = ordered(ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) })), (r) => r.v, ctx.str('sort')), ranks = [...rows].sort((a, b) => b.v - a.v);
    const box = area(0, 0, ctx.w, ctx.h - 2), S = slots(rows.length, box.w / rows.length, box.w), w = S.step * (ctx.num('barWidth') / 100);
    const tall = peak(rows.map((r) => r.v), 1e-9) * (1 + ctx.num('headroom') / 100), names = ctx.bool('categoryLabels'), vs = Math.min(ctx.num('valueSize'), w * 0.34);
    const outside = ctx.fs(vs) + ctx.fs(ctx.num('axisSize')) + 26;
    floor(ctx, ctx.root, 0, ctx.w, box.b, { fx: 'fade', delay: 0, dur: 0.3 });
    rows.forEach((r, i) => {
      const p = progress(ctx, i * 0.09, 0.9), h = (r.v / tall) * box.h * p, x = S.at(i) - w / 2, y = box.b - h, rank = ranks.indexOf(r);
      const fill = ctx.str('colorBy') === 'position' ? hue(ctx, i) : ctx.str('colorBy') === 'one' ? ctx.c.series[0] : shade(ctx, rank === 0 ? 5 : Math.max(1, 4 - rank * 0.9), 6);
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)} ${ctx.str('measure')}`);
      el(g, 'path', { d: tab(x, y, w, h, ctx.num('radius'), 'up'), fill });
      const inside = (r.v / tall) * box.h > outside, tone = inside ? onFill(ctx, fill) : ctx.c.ink, text = ctx.fmt(r.v * p), fits = Math.min(vs, (vs * (w - 12)) / Math.max(1, textWidth(ctx, ctx.fmt(r.v), vs, 600)));
      const shown = Math.min(1, p * 1.6);
      if (ctx.bool('dataLabels')) label(ctx, g, inside ? x + Math.min(ctx.num('labelGap'), w * 0.12) : S.at(i), inside ? y + ctx.num('labelGap') : y - 10, Number.isInteger(r.v) ? ctx.fmt(Math.round(r.v * p)) : text, { size: fits, weight: 600, fill: tone, v: inside ? 'top' : 'base', at: inside ? 'start' : 'middle', attrs: { opacity: shown } });
      if (names) label(ctx, g, inside ? x + Math.min(ctx.num('labelGap'), w * 0.12) : S.at(i), inside ? box.b - 14 : y - 14 - ctx.fs(ctx.bool('dataLabels') ? fits : 0), clip(ctx, r.name, inside ? w - ctx.num('labelGap') - 4 : S.step - 4, ctx.num('axisSize')), { size: ctx.num('axisSize'), fill: inside ? tone : ctx.c.soft, at: inside ? 'start' : 'middle', attrs: { opacity: shown } });
    });
  },
});
