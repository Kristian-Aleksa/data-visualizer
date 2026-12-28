import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import type { Settings } from '../../core/types';
import { area, clip, col, el, hue, label, live, menu, N, noted, num, pop, settle, slots, wave } from '../shared/kit';

const note = (s: Settings) => `Every row has ${s.ticks} beads; the big ones picked that answer. People could pick several.`;

export default defineChart({
  id: 'S15',
  name: 'Abacus Rows',
  family: 'story',
  kinds: ['bars', 'part-to-whole'],
  description: 'One wire of a hundred beads per answer, in tens; the beads that said yes stand out.',
  card: { width: 760, chartHeight: 370 },
  size: { w: 700, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 10, columns: [col('answer', 'Answer', 't', 'label'), col('value', 'Picked by', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Somewhere to sit outside', 68], ['A place to lock a bike', 54], ['Shade in the afternoon', 47], ['Drinking water', 39], ['Less traffic noise', 25]].map(([answer, value]) => ({ answer, value })) },
  text: { title: 'What would make you stay in the square?', subtitle: 'Answers per hundred people asked on market day', source: 'Sample data' },
  fields: [
    num('ticks', 'Beads per row', 10, 300, 1, 100, { section: 'Beads' }),
    num('pickedHeight', 'Picked bead size', 10, 140, 1, 92, { section: 'Beads', unit: '% of room' }),
    num('pickedJitter', 'Picked size variation', 0, 60, 1, 0, { section: 'Beads', unit: '%' }),
    num('blankHeight', 'Other bead size', 0, 100, 1, 34, { section: 'Beads', unit: '% of room' }),
    num('blankJitter', 'Other size variation', 0, 60, 1, 0, { section: 'Beads', unit: '%' }),
    num('dotEvery', 'Gap every', 0, 50, 1, 10, { section: 'Beads', unit: 'beads' }),
    num('rowPitch', 'Row spacing', 30, 120, 1, 66, { section: 'Layout', unit: 'px' }),
    menu('highlight', 'Highlight', 'auto:As the palette does|max:The most picked|none:None', { section: 'Colour' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, grid: true, caption: true },
  caption: note,
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), rows = ctx.rows.map((r) => ({ name: String(r.answer), v: N(r.value) })), n = Math.round(ctx.num('ticks')), every = Math.round(ctx.num('dotEvery')), left = ctx.bool('dataLabels') ? 58 : 0, box = area(left, 0, ctx.w, nb.b), gaps = every ? Math.floor((n - 1) / every) : 0, step = box.w / (n + gaps * 0.8), X = (k: number) => box.x + step * (k + 0.5 + (every ? Math.floor(k / every) * 0.8 : 0)), S = slots(rows.length, ctx.num('rowPitch'), box.h), top = Math.max(...rows.map((r) => r.v));
    rows.forEach((r, i) => {
      const names = ctx.bool('categoryLabels'), y = S.at(i) + (names ? ctx.fs(8) : 0), hot = r.v === top && (ctx.str('highlight') === 'max' || (ctx.str('highlight') === 'auto' && ctx.spot)), fill = hot ? ctx.c.accent : ctx.spot ? ctx.c.series[0] : ctx.str('highlight') === 'max' ? ctx.c.series[1] : hue(ctx, 0), d = i * 0.12, g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)} of ${n}`);
      if (ctx.bool('showGrid')) el(g, 'line', { x1: box.x, x2: X(n - 1) + step / 2, y1: y, y2: y, stroke: ctx.c.rule, 'stroke-width': 1 });
      for (let k = 0; k < n; k++) {
        const on = k < Math.round(r.v), s = (step * ctx.num(on ? 'pickedHeight' : 'blankHeight')) / 200, q = Math.max(0, s * (1 - (ctx.num(on ? 'pickedJitter' : 'blankJitter') / 100) * noise(k + i * 400, 55)));
        // picked beads are taller than wide, like beads pushed together on a wire
        if (q > 0) el(g, 'rect', { x: X(k) - q, y: y - (on ? q * 2.1 : q), width: q * 2, height: on ? q * 4.2 : q * 2, rx: q, fill: on ? fill : ctx.c.rule }, pop(d + wave(k, n, 0.7), 0.3));
      }
      if (names) label(ctx, g, box.x, y - ctx.fs(17), clip(ctx, r.name, box.w, 13), { size: 13, weight: hot ? 600 : 500, fill: ctx.c.ink, v: 'mid' });
      if (ctx.bool('dataLabels')) label(ctx, g, 0, y - (names ? ctx.fs(5) : 0), ctx.fmt(r.v), { size: 28, weight: 600, fill: hot ? ctx.c.accent : ctx.c.ink, v: 'mid', enter: settle(d + 0.3, 8) });
    });
  },
});
