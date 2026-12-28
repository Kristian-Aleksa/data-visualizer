import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { area, col, el, gridY, hit, label, live, menu, N, num, peak, progress, shade, slots, ticks, words } from '../shared/kit';

const demo = Array.from({ length: 56 }, (_, i) => ({ label: `${Math.floor(i / 4) + 9}:${String((i % 4) * 15).padStart(2, '0')}`, value: Math.round(12 + 74 * Math.exp(-(((i - 17) / 7) ** 2)) + 96 * Math.exp(-(((i - 42) / 8) ** 2)) + noise(i, 80) * 16) }));
/** A damped spring: past the mark, then back. */
const spring = (t: number) => (t >= 1 ? 1 : 1 - Math.exp(-6.2 * t) * Math.cos(9.5 * t));

export default defineChart({
  id: 'H10',
  name: 'Pulse Bars',
  family: 'headline',
  kinds: ['bars'],
  description: 'Many slim bars centred on one line, springing out one after another like a sound wave.',
  card: { width: 700, chartHeight: 320 },
  size: { w: 640, h: 320, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 200, columns: [col('label', 'Label', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo },
  text: { title: 'The food court breathes twice a day', subtitle: 'People seated, every quarter of an hour from nine to eleven', source: 'Sample data' },
  fields: [
    num('barGap', 'Gap between bars', 0, 90, 1, 38, { section: 'Bars', unit: '% of slot' }),
    num('radius', 'Corner radius', 0, 30, 1, 8, { section: 'Bars', unit: 'px' }),
    menu('colorBy', 'Colour bars by', 'auto:As the palette does|band:Value bands|rank:Rank|one:One colour', { section: 'Bars' }),
    num('waveDelay', 'Delay between bars', 0, 300, 1, 18, { section: 'Timing', unit: 'ms' }),
    num('springTime', 'Spring time per bar', 50, 3000, 10, 900, { section: 'Timing', unit: 'ms' }),
    num('labelEvery', 'Category label every', 1, 50, 1, 8, { section: 'Axis', unit: 'bars' }),
    num('splitNumber', 'About this many grid steps', 1, 12, 1, 3, { section: 'Axis' }),
    words('measure', 'Tooltip ending', 'people', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, axes: true, grid: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: (ctx) => (ctx.num('springTime') + ctx.rows.length * ctx.num('waveDelay') * ctx.stagger) / 1000,
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) })), axes = ctx.bool('showAxes'), names = ctx.bool('categoryLabels');
    const box = area(axes ? 34 : 0, 6, ctx.w, ctx.h - (names ? ctx.fs(10.5) + 12 : 4)), mid = (box.y + box.b) / 2, max = peak(rows.map((r) => r.v), 1e-9), half = box.h / 2, k = (half * 0.96) / max;
    for (const t of ticks(0, max, ctx.num('splitNumber'))) for (const s of t ? [-1, 1] : [1]) if (ctx.bool('showGrid') || axes) gridY(ctx, ctx.root, ctx.bool('showGrid') ? box : { ...box, r: box.x }, mid + s * t * k, axes ? ctx.fmt(t) : null);
    const S = slots(rows.length, box.w / rows.length, box.w), w = Math.max(0.5, S.step * (1 - ctx.num('barGap') / 100)), order = [...rows].sort((a, b) => a.v - b.v), mode = ctx.str('colorBy');
    rows.forEach((r, i) => {
      const p = progress(ctx, (i * ctx.num('waveDelay')) / 1000, ctx.num('springTime') / 1000, spring), h = Math.max(0, r.v * k * p), x = box.x + S.at(i) - w / 2;
      const fill = ctx.spot && r.v === max && mode === 'auto' ? ctx.c.accent : mode === 'one' ? ctx.c.series[0] : mode === 'rank' ? shade(ctx, 1 + (order.indexOf(r) / Math.max(1, rows.length - 1)) * (ctx.spot ? 3 : 4), 6) : mode === 'band' ? shade(ctx, 1 + Math.min(3, Math.floor((r.v / max) * 4)) + (ctx.spot ? 0 : Number(r.v / max > 0.75)), 6) : shade(ctx, ctx.spot ? 1.4 + (r.v / max) * 2.4 : 1.2 + (r.v / max) * 3.8, 6);
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)} ${ctx.str('measure')}`);
      hit(g, box.x + S.at(i) - S.step / 2, box.y, S.step, box.h);
      el(g, 'rect', { x, y: mid - h, width: w, height: h * 2, rx: Math.min(ctx.num('radius'), w / 2, h), fill });
      if (names && i % Math.round(ctx.num('labelEvery')) === 0) label(ctx, ctx.root, x + w / 2, box.b + 6, r.name, { size: 10.5, at: i ? 'middle' : 'start', v: 'top', fill: ctx.c.faint });
    });
  },
});
