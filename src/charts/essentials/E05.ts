import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { area, clip, col, el, EMPHASIS, fade, flag, label, live, menu, N, noted, num, ORDER, ordered, peak, pop, settle, shade, slots, wants, words } from '../shared/kit';

export default defineChart({
  id: 'E05',
  name: 'Tally Rows',
  family: 'essentials',
  kinds: ['bars'],
  description: 'Rows of counting strokes bundled in fives over an empty track.',
  card: { width: 640, chartHeight: 310 },
  size: { w: 580, h: 310, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 14, columns: [col('label', 'Label', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Fiction', 47], ['Travel', 38], ['Cookery', 29], ['History', 21], ['Poetry', 14], ['Atlases', 7]].map(([label, value]) => ({ label, value })) },
  text: { title: 'A Saturday at the lending desk', subtitle: 'Books borrowed by shelf, counted in bundles of five', source: 'Sample data' },
  fields: [
    num('unitValue', 'Value per stroke', 0.1, 1000, 0.1, 1, { section: 'Strokes' }),
    num('tickPitch', 'Stroke spacing', 2, 20, 0.5, 7, { section: 'Strokes', unit: 'px' }),
    num('tickHeight', 'Stroke height', 2, 40, 1, 20, { section: 'Strokes', unit: 'px' }),
    num('tickJitter', 'Height variation', 0, 15, 0.5, 0, { section: 'Strokes', unit: 'px' }),
    num('tickWidth', 'Stroke width', 0.2, 10, 0.1, 3.4, { section: 'Strokes', unit: 'px' }),
    num('opacityJitter', 'Opacity variation', 0, 0.9, 0.05, 0, { section: 'Strokes' }),
    num('dotEvery', 'Bundle every', 0, 20, 1, 5, { section: 'Strokes', unit: 'strokes', help: 'Leaves a small gap after each bundle; 0 for none.' }),
    num('rowSpacing', 'Row spacing', 14, 80, 1, 46, { section: 'Layout', unit: 'px' }),
    num('labelColumn', 'Label column width', 30, 220, 1, 70, { section: 'Layout', unit: 'px' }),
    num('trackUnits', 'Track length', 0, 500, 1, 50, { section: 'Layout', unit: 'strokes', help: 'Pale strokes up to this count; 0 hides the track.' }),
    num('valueGap', 'Value label gap', 0, 40, 1, 12, { section: 'Layout', unit: 'px' }),
    flag('autoFit', 'Shrink to fit long or many rows', true, { section: 'Layout' }),
    menu('sort', 'Order', ORDER, { section: 'Layout' }),
    menu('highlight', 'Highlight', 'auto:As the palette does|max:Largest row|first:First row|none:None', { section: 'Colour' }),
    menu('shadeByRank', 'Shade rows by rank', EMPHASIS, { section: 'Colour' }),
    words('unitName', 'One unit is a…', 'book', { section: 'Wording' }),
    words('measure', 'What is counted', 'books', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: (s) => `One stroke is ${Number(s.unitValue) === 1 ? `one ${s.unitName}` : `${s.unitValue} ${s.measure}`}.`,
  paletteNeeds: ['highlight', 'sequential'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const unit = ctx.num('unitValue');
    const note = noted(ctx, `One stroke is ${unit === 1 ? `one ${ctx.str('unitName')}` : `${unit} ${ctx.str('measure')}`}.`);
    const rows = ordered(ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) })), (r) => r.v, ctx.str('sort'));
    const ranks = [...rows].sort((a, b) => b.v - a.v), most = peak(rows.map((r) => r.v / unit));
    const side = ctx.bool('categoryLabels') ? ctx.num('labelColumn') : 0, tail = ctx.bool('dataLabels') ? ctx.fs(30) + ctx.num('valueGap') : 4;
    const box = area(side, 0, ctx.w - tail, note.b), group = Math.round(ctx.num('dotEvery'));
    const longest = Math.min(500, Math.ceil(Math.max(most, ctx.num('trackUnits')))), gaps = group ? Math.floor((longest - 1) / group) : 0;
    const pitch = ctx.bool('autoFit') ? Math.min(ctx.num('tickPitch'), box.w / (longest + gaps * 0.9)) : ctx.num('tickPitch');
    const X = (k: number) => box.x + k * pitch + (group ? Math.floor(k / group) * pitch * 0.9 : 0);
    const S = slots(rows.length, ctx.num('rowSpacing'), box.h, ctx.bool('autoFit'));
    const tall = Math.min(ctx.num('tickHeight'), ctx.bool('autoFit') ? S.step * 0.74 : 99), thick = Math.min(ctx.num('tickWidth'), pitch * 0.72);
    const pick = ctx.str('highlight') === 'first' ? rows[0] : ctx.str('highlight') === 'none' ? null : ranks[0];
    const byRank = wants(ctx, 'shadeByRank', !ctx.spot);
    rows.forEach((r, i) => {
      const y = S.at(i), n = Math.min(500, r.v / unit), hot = r === pick;
      const fill = hot && (ctx.spot || ctx.str('highlight') !== 'auto') ? ctx.c.accent : byRank ? shade(ctx, 4 - Math.min(3, ranks.indexOf(r) * 0.8), 5) : ctx.spot ? ctx.c.series[1] : ctx.c.series[0];
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)} ${ctx.str('measure')}`);
      for (let k = Math.ceil(n); k < ctx.num('trackUnits') && k < 500; k++) el(g, 'rect', { x: X(k) + (pitch - thick) / 2, y: y - tall / 2, width: thick, height: tall, rx: thick / 2, fill: ctx.c.wash }, fade(0.05));
      for (let k = 0; k < n; k++) {
        const h = Math.max(1, (tall - ctx.num('tickJitter') * noise(k + i * 71, 5)) * Math.min(1, n - k));
        el(g, 'rect', { x: X(k) + (pitch - thick) / 2, y: y + tall / 2 - h, width: thick, height: h, rx: Math.min(thick, h) / 2, fill, 'fill-opacity': ctx.num('opacityJitter') ? 1 - ctx.num('opacityJitter') * noise(k + i * 71, 6) : undefined }, pop(i * 0.05 + k * 0.014, 0.3, X(k) + pitch / 2, y + tall / 2));
      }
      if (ctx.bool('categoryLabels')) label(ctx, g, 0, y, clip(ctx, r.name, side - 10, 12), { size: 12, v: 'mid', fill: hot ? ctx.c.ink : ctx.c.soft, weight: hot ? 600 : 500 });
      if (ctx.bool('dataLabels')) label(ctx, g, X(Math.max(0, Math.ceil(Math.max(n, ctx.num('trackUnits'))) - 1)) + pitch + ctx.num('valueGap'), y, ctx.fmt(r.v), { size: 14, weight: 600, fill: hot && ctx.spot ? ctx.c.accent : ctx.c.ink, v: 'mid', enter: settle(0.5 + i * 0.05, 0, -8) });
    });
  },
});
