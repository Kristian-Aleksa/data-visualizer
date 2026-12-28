import { defineChart } from '../../core/define';
import type { Settings } from '../../core/types';
import { affix, fitPitch, plateFields, stack } from '../shared/plates';
import { area, col, el, flag, floor, hue, label, legend, live, N, noted, num, peak, settle, slots, sum, words } from '../shared/kit';

const note = (s: Settings) => `Each plate is ${s.unitPrefix}${s.unitValue}${s.unitSuffix}. The number on top is the whole column.`;
const KEYS = ['seg1', 'seg2', 'seg3', 'seg4'];

export default defineChart({
  id: 'E07',
  name: 'Layered Plates',
  family: 'essentials',
  kinds: ['bars', 'part-to-whole'],
  description: 'Columns stacked from plates in up to four coloured layers.',
  card: { width: 640, chartHeight: 340 },
  size: { w: 580, h: 340, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 8, columns: [col('label', 'Label', 't', 'label'), ...KEYS.map((k, i) => col(k, `Segment ${i + 1}`, 'n', 'value', { min: 0, required: i === 0 }))] }] },
  defaultData: { rows: [['Mon', 9, 6, 4], ['Tue', 11, 5, 6], ['Wed', 14, 8, 5], ['Thu', 12, 9, 9], ['Fri', 17, 11, 12]].map(([label, seg1, seg2, seg3]) => ({ label, seg1, seg2, seg3, seg4: null })) },
  text: { title: 'What the bakery van delivers', subtitle: 'Crates per weekday by product', source: 'Sample data' },
  fields: [
    words('seg1Name', 'Segment 1 name', 'Loaves', { section: 'Segments' }),
    words('seg2Name', 'Segment 2 name', 'Rolls', { section: 'Segments' }),
    words('seg3Name', 'Segment 3 name', 'Pastry', { section: 'Segments' }),
    words('seg4Name', 'Segment 4 name', '', { section: 'Segments' }),
    num('segmentGap', 'Gap between segments', 0, 4, 0.1, 0.7, { section: 'Segments', unit: 'plates' }),
    ...plateFields({ value: 1, pitch: 6.5, width: 64, thick: 4 }),
    num('columnSpacing', 'Column spacing', 30, 200, 1, 112, { section: 'Layout', unit: 'px' }),
    num('segLabelGap', 'Segment label gap', 0, 30, 1, 7, { section: 'Layout', unit: 'px' }),
    num('labelGap', 'Total label gap', 0, 30, 1, 9, { section: 'Layout', unit: 'px' }),
    flag('autoFit', 'Shrink to fit tall or many columns', true, { section: 'Layout' }),
    words('unitPrefix', 'Unit prefix', '', { section: 'Wording' }),
    words('unitSuffix', 'Unit suffix', ' crate', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true, legend: true },
  caption: note,
  paletteNeeds: ['categorical'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ name: String(r.label), parts: KEYS.map((k) => N(r[k])) }));
    const used = KEYS.map((_, k) => k).filter((k) => rows.some((r) => r.parts[k] > 0));
    const name = (k: number) => ctx.str(`seg${k + 1}Name`) || `Segment ${k + 1}`;
    const tint = (k: number) => (ctx.spot && k === 0 ? ctx.c.accent : hue(ctx, k));
    let box = legend(ctx, noted(ctx, note(ctx.s)), used.map((k) => ({ text: name(k), fill: tint(k) })), 'top');
    box = area(box.x, box.y + (ctx.bool('dataLabels') ? ctx.fs(15) + ctx.num('labelGap') : 4), box.r, box.b - (ctx.bool('categoryLabels') ? ctx.fs(11.5) + 14 : 6));
    const unit = ctx.num('unitValue'), gap = ctx.num('segmentGap');
    const S = slots(rows.length, ctx.num('columnSpacing'), ctx.w, ctx.bool('autoFit'));
    const pitch = fitPitch(ctx, peak(rows.map((r) => sum(r.parts) / unit + gap * Math.max(0, r.parts.filter(Boolean).length - 1))), box.h);
    const width = ctx.bool('autoFit') ? Math.min(ctx.num('plateLength'), S.step * 0.6) : ctx.num('plateLength');
    floor(ctx, ctx.root, S.at(0) - S.step / 2, S.at(rows.length - 1) + S.step / 2, box.b + 1);
    rows.forEach((r, i) => {
      const x = S.at(i) - (ctx.bool('dataLabels') ? 7 : 0);
      let y = box.b, from = 0;
      for (const k of used) {
        if (!r.parts[k]) continue;
        const g = live(el(ctx.root, 'g'), `s${k}`, `${r.name}, ${name(k)}: ${ctx.str('unitPrefix')}${ctx.fmt(r.parts[k])}`);
        const top = stack(ctx, g, { x, base: y, count: r.parts[k] / unit, pitch, width, thick: ctx.num('plateWidth') * Math.min(1, pitch / ctx.num('plateStep')), uneven: ctx.num('widthJitter'), mottled: ctx.num('opacityJitter'), fill: tint(k), from, delay: i * 0.06 + from * 0.012, seed: i * 5 + k });
        if (ctx.bool('dataLabels') && y - top > ctx.fs(9)) label(ctx, g, x + width / 2 + ctx.num('segLabelGap'), (y + top) / 2, ctx.fmt(r.parts[k]), { size: 10.5, v: 'mid', fill: ctx.c.soft, enter: settle(0.6 + i * 0.06, 0, -6) });
        from += Math.ceil(r.parts[k] / unit);
        y = top - gap * pitch;
      }
      if (ctx.bool('dataLabels')) label(ctx, ctx.root, x, y + gap * pitch - ctx.num('labelGap'), affix(ctx, sum(r.parts)).replace(ctx.str('unitSuffix'), ''), { size: 15, weight: 600, fill: ctx.c.ink, at: 'middle', enter: settle(0.7 + i * 0.06) });
      if (ctx.bool('categoryLabels')) label(ctx, ctx.root, x, box.b + 10, r.name, { size: 11.5, at: 'middle', v: 'top' });
    });
  },
});
