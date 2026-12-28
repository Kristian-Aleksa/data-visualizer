import { defineChart } from '../../core/define';
import type { Settings } from '../../core/types';
import { affix, fitLength, fitPitch, plateFields, stack } from '../shared/plates';
import { EMPHASIS, flag, floor, label, live, menu, N, noted, num, ORDER, ordered, peak, settle, shade, slots, col, wants, words, el } from '../shared/kit';

const note = (s: Settings) => `Plates count ${s.measure}, ${s.unitPrefix}${s.unitValue}${s.unitSuffix} per plate.${Number(s.dotEvery) ? ` Long plates mark every ${s.dotEvery}.` : ''}`;

export default defineChart({
  id: 'E01',
  name: 'Plate Columns',
  family: 'essentials',
  kinds: ['bars', 'comparison'],
  description: 'Columns stacked from thin plates, one per unit, with a longer plate every fifth.',
  card: { width: 640, chartHeight: 320 },
  size: { w: 580, h: 320, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 16, columns: [col('label', 'Label', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Espresso', 41], ['Filter', 33], ['Cold brew', 24], ['Decaf', 13], ['Tea', 9], ['Cocoa', 6]].map(([label, value]) => ({ label, value })) },
  text: { title: 'What the café sold before noon', subtitle: 'Each plate is one cup. Long plates mark every fifth.', source: 'Sample data' },
  fields: [
    ...plateFields({ value: 1, pitch: 6.5, width: 58, thick: 3.6 }),
    num('dotEvery', 'Long plate every', 0, 20, 1, 5, { section: 'Plates', unit: 'plates', help: '0 turns the ruler marks off.' }),
    num('barSpacing', 'Column spacing', 16, 200, 1, 96, { section: 'Layout', unit: 'px' }),
    num('labelGap', 'Value label gap', 0, 30, 1, 9, { section: 'Layout', unit: 'px' }),
    flag('autoFit', 'Shrink to fit tall or many columns', true, { section: 'Layout' }),
    menu('sort', 'Order', ORDER, { section: 'Layout' }),
    menu('highlight', 'Highlight', 'auto:As the palette does|max:Largest column|first:First column|none:None', { section: 'Colour' }),
    menu('shadeByRank', 'Shade columns by rank', EMPHASIS, { section: 'Colour' }),
    words('unitPrefix', 'Unit prefix', '', { section: 'Wording' }),
    words('unitSuffix', 'Unit suffix', '', { section: 'Wording' }),
    words('measure', 'What is counted', 'cups', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['highlight', 'sequential'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const box = noted(ctx, note(ctx.s));
    const rows = ordered(ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) })), (r) => r.v, ctx.str('sort'));
    const base = box.b - (ctx.bool('categoryLabels') ? ctx.fs(11.5) + 14 : 6);
    const top = ctx.bool('dataLabels') ? ctx.fs(15) + ctx.num('labelGap') + 2 : 4;
    const most = peak(rows.map((r) => r.v));
    const pitch = fitPitch(ctx, most / ctx.num('unitValue'), base - top);
    const S = slots(rows.length, ctx.num('barSpacing'), ctx.w, ctx.bool('autoFit'));
    const len = fitLength(ctx, S.step);
    const ranks = [...rows].sort((a, b) => b.v - a.v);
    const pick = ctx.str('highlight') === 'first' ? rows[0] : ctx.str('highlight') === 'none' ? null : ranks[0];
    const byRank = wants(ctx, 'shadeByRank', !ctx.spot);
    floor(ctx, ctx.root, S.at(0) - S.step / 2, S.at(rows.length - 1) + S.step / 2, base + 1);
    rows.forEach((r, i) => {
      const hot = r === pick, rank = ranks.indexOf(r);
      const fill = hot && (ctx.spot || ctx.str('highlight') !== 'auto') ? ctx.c.accent : byRank ? shade(ctx, 4 - Math.min(3, rank * 0.8), 5) : ctx.spot ? ctx.c.series[1] : ctx.c.series[0];
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${affix(ctx, r.v)} ${ctx.str('measure')}`);
      const y = stack(ctx, g, { x: S.at(i), base, count: r.v / ctx.num('unitValue'), pitch, width: len, thick: ctx.num('plateWidth') * Math.min(1, pitch / ctx.num('plateStep')), uneven: ctx.num('widthJitter'), mottled: ctx.num('opacityJitter'), ruler: ctx.num('dotEvery'), fill, delay: i * 0.07, seed: i });
      if (ctx.bool('dataLabels')) label(ctx, g, S.at(i), y - ctx.num('labelGap'), affix(ctx, r.v), { size: 15, weight: 600, fill: hot ? (ctx.spot ? ctx.c.accent : ctx.c.ink) : ctx.c.ink, at: 'middle', enter: settle(0.45 + i * 0.07) });
      if (ctx.bool('categoryLabels')) label(ctx, g, S.at(i), base + 10, r.name, { size: 11.5, at: 'middle', v: 'top', fill: hot ? ctx.c.ink : ctx.c.soft });
    });
  },
});
