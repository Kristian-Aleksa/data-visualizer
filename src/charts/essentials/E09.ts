import { defineChart } from '../../core/define';
import type { Row, Settings } from '../../core/types';
import { affix, fitPitch, plateFields, stack } from '../shared/plates';
import { area, col, el, EMPHASIS, flag, floor, label, live, menu, N, noted, num, settle, slots, trace, wants, words } from '../shared/kit';

const note = (s: Settings) => `Solid plates add, outlined plates take away. Each is ${s.unitPrefix}${s.unitValue}${s.unitSuffix}.`;

interface Step { name: string; v: number; from: number; to: number; kind: 'start' | 'change' | 'total' }
/** Running totals. A row typed "total" (or left without a value) shows the balance so far. */
function walkSteps(rows: Row[]): Step[] {
  let level = 0;
  return rows.map((r, i) => {
    const typed = String(r.type ?? '').trim().toLowerCase(), blank = r.value === null || r.value === undefined || r.value === '';
    if (blank || /^(total|net|sum|end)/.test(typed)) {
      if (!blank && typed) level = N(r.value);
      return { name: String(r.label), v: level, from: 0, to: level, kind: 'total' as const };
    }
    const from = level;
    level += N(r.value);
    return { name: String(r.label), v: N(r.value), from, to: level, kind: i === 0 ? ('start' as const) : ('change' as const) };
  });
}

export default defineChart({
  id: 'E09',
  name: 'Plate Waterfall',
  family: 'essentials',
  kinds: ['bars', 'flow'],
  description: 'A running total in plates: solid ones add, outlined ones take away.',
  card: { width: 640, chartHeight: 330 },
  size: { w: 580, h: 330, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 10, columns: [col('label', 'Label', 't', 'label'), col('value', 'Value', 'n', 'value', { required: false, help: 'Negative numbers take away.' }), col('type', 'Type', 't', 'category', { required: false, help: '“total” shows the balance so far.' })] }] },
  defaultData: { rows: [['Tickets', 46, ''], ['Bar', 14, ''], ['Venue hire', -18, ''], ['Band', -16, ''], ['Posters', -5, ''], ['Left over', null, 'total']].map(([label, value, type]) => ({ label, value, type })) as Row[] },
  text: { title: 'Where the gig money went', subtitle: 'One night at the village hall, in hundreds of euros', source: 'Sample data' },
  fields: [
    ...plateFields({ value: 1, pitch: 5.5, width: 62, thick: 3.4 }),
    num('dash', 'Outline dash', 0, 8, 0.5, 0, { section: 'Plates', unit: 'px', help: 'Breaks up the outline of plates that take away; 0 = unbroken.' }),
    num('stepSpacing', 'Step spacing', 30, 200, 1, 96, { section: 'Layout', unit: 'px' }),
    flag('handoff', 'Hand-off lines', true, { section: 'Layout' }),
    num('labelGap', 'Value label gap', 0, 30, 1, 8, { section: 'Layout', unit: 'px' }),
    flag('autoFit', 'Shrink to fit tall or many steps', true, { section: 'Layout' }),
    menu('highlightNet', 'Accent the total', EMPHASIS, { section: 'Colour' }),
    words('unitPrefix', 'Unit prefix', '€', { section: 'Wording' }),
    words('unitSuffix', 'Unit suffix', '00', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const steps = walkSteps(ctx.rows), unit = ctx.num('unitValue');
    const nb = noted(ctx, note(ctx.s)), lab = ctx.bool('dataLabels') ? ctx.fs(14) + ctx.num('labelGap') : 4;
    const hi = Math.max(1e-6, ...steps.flatMap((s) => [s.from, s.to])), lo = Math.min(0, ...steps.flatMap((s) => [s.from, s.to]));
    const box = area(0, lab, ctx.w, nb.b - (ctx.bool('categoryLabels') ? ctx.fs(11.5) + 14 : 6) - (lo < 0 ? 0 : 0));
    const pitch = fitPitch(ctx, (hi - lo) / unit, box.h), Y = (v: number) => box.b - ((v - lo) / unit) * pitch;
    const S = slots(steps.length, ctx.num('stepSpacing'), ctx.w, ctx.bool('autoFit'));
    const width = ctx.bool('autoFit') ? Math.min(ctx.num('plateLength'), S.step * 0.7) : ctx.num('plateLength');
    const thick = ctx.num('plateWidth') * Math.min(1, pitch / ctx.num('plateStep')), accent = wants(ctx, 'highlightNet', ctx.spot);
    floor(ctx, ctx.root, S.at(0) - S.step / 2, S.at(steps.length - 1) + S.step / 2, Y(0) + 1);
    steps.forEach((s, i) => {
      const down = s.kind === 'change' && s.v < 0, fill = s.kind === 'total' ? (accent ? ctx.c.accent : ctx.c.ink) : down ? ctx.c.soft : ctx.spot ? ctx.c.series[1] : ctx.c.series[0];
      const g = live(el(ctx.root, 'g'), i, `${s.name}: ${s.v < 0 ? '−' : ''}${affix(ctx, Math.abs(s.v))}${s.kind === 'change' ? `\nBalance: ${affix(ctx, s.to)}` : ''}`);
      const a = Math.min(s.from, s.to), b = Math.max(s.from, s.to);
      stack(ctx, g, { x: S.at(i), base: Y(a), count: (b - a) / unit, pitch, width, thick, uneven: ctx.num('widthJitter'), mottled: ctx.num('opacityJitter'), fill, hollow: down ? (ctx.num('dash') ? `${ctx.num('dash')} ${ctx.num('dash')}` : '1000 0') : undefined, delay: i * 0.16, seed: i });
      if (ctx.bool('handoff') && i < steps.length - 1) el(ctx.root, 'line', { x1: S.at(i) + width / 2 + 3, x2: S.at(i + 1) - width / 2 - 3, y1: Y(s.to), y2: Y(s.to), stroke: ctx.c.faint, 'stroke-width': ctx.sw(1), 'stroke-dasharray': '2 3' }, trace(0.25 + i * 0.16, 0.25));
      if (ctx.bool('dataLabels')) label(ctx, g, S.at(i), Y(b) - ctx.num('labelGap'), `${s.kind === 'change' ? (s.v < 0 ? '−' : '+') : s.v < 0 ? '−' : ''}${affix(ctx, Math.abs(s.v))}`, { size: 13.5, weight: 600, fill: s.kind === 'total' ? (accent ? ctx.c.accent : ctx.c.ink) : down ? ctx.c.soft : ctx.c.ink, at: 'middle', halo: 3, enter: settle(0.35 + i * 0.16) });
      if (ctx.bool('categoryLabels')) label(ctx, g, S.at(i), box.b + 10, s.name, { size: 11.5, at: 'middle', v: 'top', fill: s.kind === 'total' ? ctx.c.ink : ctx.c.soft, weight: s.kind === 'total' ? 600 : 500 });
    });
  },
});

