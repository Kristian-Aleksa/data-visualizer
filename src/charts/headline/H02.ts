import { defineChart } from '../../core/define';
import { apportion, clip, col, el, hue, label, live, menu, N, num, pop, settle, snug, sum, wave } from '../shared/kit';

export default defineChart({
  id: 'H02',
  name: 'Waffle Block',
  family: 'headline',
  kinds: ['part-to-whole'],
  description: 'A slab of a hundred squares split by share, with big percentages beneath.',
  card: { width: 700, chartHeight: 300 },
  size: { w: 640, h: 300, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 8, columns: [col('label', 'Label', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Paper & card', 37], ['Food waste', 28], ['Glass', 17], ['Plastic', 12], ['The rest', 6]].map(([label, value]) => ({ label, value })) },
  text: { title: 'What a street throws away', subtitle: 'Every square is one kilo in a hundred', source: 'Sample data' },
  fields: [
    num('dots', 'Squares in all', 10, 400, 1, 100, { section: 'Slab' }),
    num('columns', 'Columns', 1, 50, 1, 20, { section: 'Slab' }),
    num('cell', 'Square spacing', 4, 60, 1, 40, { section: 'Slab', unit: 'px', help: 'Shrinks to fit the card.' }),
    num('dotRadius', 'Square size', 10, 100, 1, 86, { section: 'Slab', unit: '% of spacing' }),
    num('rounding', 'Square rounding', 0, 50, 1, 18, { section: 'Slab', unit: '%' }),
    menu('legendPlace', 'Legend position', 'below:Below the slab|right:Beside the slab|none:Hidden', { section: 'Legend' }),
    num('legendX', 'Legend distance', 0, 100, 1, 26, { section: 'Legend', unit: 'px' }),
    num('legendGap', 'Legend spacing', 16, 200, 1, 130, { section: 'Legend', unit: 'px' }),
    num('strongRows', 'Bold percentages for the top', 0, 8, 1, 2, { section: 'Legend', unit: 'rows' }),
  ],
  supports: { dataLabels: true, tooltip: true },
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) })), all = sum(rows.map((r) => r.v)) || 1, total = Math.round(ctx.num('dots')), counts = apportion(rows.map((r) => r.v), total);
    const cols = Math.min(total, Math.round(ctx.num('columns'))), lines = Math.ceil(total / cols), place = ctx.str('legendPlace');
    const below = place === 'below' ? ctx.fs(48) + ctx.num('legendX') : 0, beside = place === 'right' ? 170 : 0;
    const pitch = Math.min(ctx.num('cell'), (ctx.w - beside) / cols, (ctx.h - below) / lines), a = pitch * (ctx.num('dotRadius') / 100), top = Math.max(0, (ctx.h - below - pitch * lines) / 2);
    const tint = (i: number) => (ctx.spot && i === counts.indexOf(Math.max(...counts)) ? ctx.c.accent : hue(ctx, i));
    let at = 0;
    rows.forEach((r, i) => {
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${Math.round((r.v / all) * 1000) / 10}%`);
      for (let k = 0; k < counts[i]; k++, at++) {
        const x = (at % cols) * pitch, y = top + Math.floor(at / cols) * pitch;
        el(g, 'rect', { x, y, width: a, height: a, rx: (a * ctx.num('rounding')) / 100, fill: tint(i) }, pop(wave((at % cols) + Math.floor(at / cols) * 2, cols + lines * 2, 0.9), 0.4));
      }
      if (place === 'none') return;
      const gap = place === 'below' ? Math.min(ctx.num('legendGap'), ctx.w / rows.length) : Math.min(ctx.num('legendGap'), 58, ctx.h / rows.length);
      const x = place === 'below' ? i * gap : cols * pitch + ctx.num('legendX'), y = place === 'below' ? top + lines * pitch + ctx.num('legendX') : top + 4 + i * gap;
      el(g, 'rect', { x, y: y - 6, width: place === 'below' ? gap - 14 : 3, height: place === 'below' ? 3 : gap - 12, fill: tint(i), rx: 1.5 }, pop(0.4 + i * 0.07, 0.4, x));
      const dx = place === 'below' ? 0 : 12, strong = i < ctx.num('strongRows');
      if (ctx.bool('dataLabels')) label(ctx, g, x + dx, y + ctx.fs(24), `${Math.round((r.v / all) * 100)}%`, { size: 24, weight: strong ? 700 : 400, fill: strong ? ctx.c.ink : ctx.c.soft, enter: settle(0.5 + i * 0.07, 8) });
      label(ctx, g, x + dx, y + ctx.fs(ctx.bool('dataLabels') ? 41 : 14), clip(ctx, r.name, place === 'below' ? gap - 8 : ctx.w - x - dx, place === 'below' ? snug(ctx, rows.map((q) => q.name), gap - 8, 12) : 12), { size: place === 'below' ? snug(ctx, rows.map((q) => q.name), gap - 8, 12) : 12, enter: settle(0.55 + i * 0.07, 8) });
    });
  },
});
