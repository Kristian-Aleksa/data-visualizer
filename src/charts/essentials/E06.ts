import { defineChart } from '../../core/define';
import type { Settings } from '../../core/types';
import { affix, fitPitch, plateFields, stack } from '../shared/plates';
import { area, col, el, flag, floor, hush, label, legend, live, N, noted, num, peak, settle, slots, words } from '../shared/kit';

const note = (s: Settings) => `Left stack: ${s.seriesBefore}. Right stack: ${s.seriesAfter}. Each plate is ${s.unitPrefix}${s.unitValue}${s.unitSuffix}.`;

export default defineChart({
  id: 'E06',
  name: 'Twin Plates',
  family: 'essentials',
  kinds: ['bars', 'comparison'],
  description: 'Two plate stacks per category, last period quiet and this one strong, with the change on top.',
  card: { width: 640, chartHeight: 330 },
  size: { w: 580, h: 330, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 10, columns: [col('label', 'Label', 't', 'label'), col('before', 'Before', 'n', 'value', { min: 0 }), col('after', 'After', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Tomatoes', 26, 38], ['Beans', 21, 30], ['Squash', 24, 19], ['Peppers', 12, 22], ['Herbs', 9, 14]].map(([label, before, after]) => ({ label, before, after })) },
  text: { title: 'The allotment after a year of compost', subtitle: 'Kilos harvested per crop, last season and this one', source: 'Sample data' },
  fields: [
    words('seriesBefore', 'Earlier series name', 'last season', { section: 'Series' }),
    words('seriesAfter', 'Later series name', 'this season', { section: 'Series' }),
    ...plateFields({ value: 1, pitch: 6.5, width: 34, thick: 3.8, max: 80 }),
    num('dotEvery', 'Long plate every', 0, 20, 1, 0, { section: 'Plates', unit: 'plates' }),
    num('pairOffset', 'Stack offset', 4, 90, 1, 40, { section: 'Layout', unit: 'px', help: 'Distance between the two stacks of a pair.' }),
    num('groupSpacing', 'Group spacing', 30, 200, 1, 116, { section: 'Layout', unit: 'px' }),
    num('labelGap', 'Value label gap', 0, 30, 1, 8, { section: 'Layout', unit: 'px' }),
    flag('autoFit', 'Shrink to fit tall or many groups', true, { section: 'Layout' }),
    words('unitPrefix', 'Unit prefix', '', { section: 'Wording' }),
    words('unitSuffix', 'Unit suffix', ' kg', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true, legend: true },
  caption: note,
  paletteNeeds: ['highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const strong = ctx.spot ? ctx.c.accent : ctx.c.series[0], quiet = ctx.spot ? ctx.c.series[3] : hush(ctx, ctx.c.series[0], 0.62);
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    let box = noted(ctx, note(ctx.s));
    box = legend(ctx, box, [{ text: cap(ctx.str('seriesBefore')), fill: quiet }, { text: cap(ctx.str('seriesAfter')), fill: strong }], 'top');
    const rows = ctx.rows.map((r) => ({ name: String(r.label), a: N(r.before), b: N(r.after) }));
    box = area(box.x, box.y + (ctx.bool('dataLabels') ? ctx.fs(14) + ctx.num('labelGap') : 4), box.r, box.b - (ctx.bool('categoryLabels') ? ctx.fs(11.5) + 14 : 6));
    const S = slots(rows.length, ctx.num('groupSpacing'), ctx.w, ctx.bool('autoFit'));
    const pitch = fitPitch(ctx, peak(rows.flatMap((r) => [r.a, r.b])) / ctx.num('unitValue'), box.h);
    const off = ctx.bool('autoFit') ? Math.min(ctx.num('pairOffset'), S.step * 0.42) : ctx.num('pairOffset');
    const width = ctx.bool('autoFit') ? Math.min(ctx.num('plateLength'), off * 0.88) : ctx.num('plateLength');
    floor(ctx, ctx.root, S.at(0) - S.step / 2, S.at(rows.length - 1) + S.step / 2, box.b + 1);
    rows.forEach((r, i) => {
      const x = S.at(i), g = live(el(ctx.root, 'g'), i, `${r.name}\n${ctx.str('seriesBefore')}: ${affix(ctx, r.a)}\n${ctx.str('seriesAfter')}: ${affix(ctx, r.b)}`);
      [{ v: r.a, x: x - off / 2, fill: quiet, d: 0 }, { v: r.b, x: x + off / 2, fill: strong, d: 0.25 }].forEach((p, k) => {
        const y = stack(ctx, g, { x: p.x, base: box.b, count: p.v / ctx.num('unitValue'), pitch, width, thick: ctx.num('plateWidth') * Math.min(1, pitch / ctx.num('plateStep')), uneven: ctx.num('widthJitter'), mottled: ctx.num('opacityJitter'), ruler: ctx.num('dotEvery'), fill: p.fill, delay: i * 0.07 + p.d, seed: i * 2 + k });
        if (ctx.bool('dataLabels')) label(ctx, g, p.x, y - ctx.num('labelGap'), ctx.fmt(p.v), { size: k ? 13.5 : 11.5, weight: k ? 600 : 500, fill: k ? ctx.c.ink : ctx.c.faint, at: 'middle', enter: settle(0.5 + i * 0.07 + p.d) });
      });
      if (ctx.bool('categoryLabels')) label(ctx, g, x, box.b + 10, r.name, { size: 11.5, at: 'middle', v: 'top' });
    });
  },
});
