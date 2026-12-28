import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { area, clamp, col, day, dayText, el, flag, isoDay, label, live, menu, monthName, N, noted, num, pop, rise, settle, shade, slots, smooth, trace, wave, floor, type P } from '../shared/kit';

const demo = Array.from({ length: 61 }, (_, i) => Math.round(148 + 96 * Math.sin(i / 9.5 - 0.7) + 34 * Math.sin(i / 2.2) + i * 1.3 + noise(i, 40) * 22));

export default defineChart({
  id: 'E03',
  name: 'Day Fence',
  family: 'essentials',
  kinds: ['lines', 'time'],
  description: 'An area made of upright day-bars, shaded by month under one smooth outline.',
  card: { width: 640, chartHeight: 320 },
  size: { w: 580, h: 320, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 2, maxRows: 200, columns: [col('date', 'Date', 'd', 'date', { required: false }), col('value', 'Value', 'n', 'value')] }] },
  defaultData: { rows: demo.map((value, i) => ({ date: isoDay(2026, 3, 1, i), value })) },
  text: { title: 'Two months at the museum door', subtitle: 'Visitors per day, March and April', source: 'Sample data' },
  fields: [
    flag('fillWidth', 'Spread days across the width', true, { section: 'Days' }),
    num('daySpacing', 'Day spacing', 1, 30, 0.5, 9, { section: 'Days', unit: 'px', when: (s) => s.fillWidth === false }),
    num('peakHeight', 'Height of the peak day', 10, 120, 1, 100, { section: 'Days', unit: '%' }),
    num('hairWidth', 'Bar width', 0.1, 20, 0.1, 4.4, { section: 'Days', unit: 'px' }),
    num('opacityJitter', 'Opacity variation', 0, 0.9, 0.05, 0, { section: 'Days' }),
    menu('shade', 'Shade the days', 'auto:As the palette does|one:One colour|thirds:In three equal parts|month:By calendar month', { section: 'Days' }),
    num('outlineWidth', 'Outline width', 0, 6, 0.1, 1.8, { section: 'Outline', unit: 'px' }),
    num('peakWidth', 'Peak bar width', 0.1, 20, 0.1, 5.4, { section: 'Peak', unit: 'px' }),
    num('peakRadius', 'Peak dot size', 0, 12, 0.1, 5, { section: 'Peak', unit: 'px' }),
    num('peakLabelGap', 'Peak label gap', 0, 30, 1, 10, { section: 'Peak', unit: 'px' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: () => 'One upright bar per day; the outline joins their tops.',
  paletteNeeds: ['highlight', 'sequential'],
  interactions: ['tooltip'],
  animation: 'effects',
  draw(ctx) {
    const note = noted(ctx, 'One upright bar per day; the outline joins their tops.');
    const rows = ctx.rows.map((r) => ({ d: r.date, v: N(r.value), t: day(r.date) }));
    const names = ctx.bool('categoryLabels') ? ctx.fs(11) + 12 : 4;
    const box = area(0, ctx.fs(14) + ctx.num('peakLabelGap') + ctx.num('peakRadius') + 4, ctx.w, note.b - names);
    const S = slots(rows.length, ctx.bool('fillWidth') ? box.w / rows.length : ctx.num('daySpacing'), box.w, ctx.bool('fillWidth'));
    const hi = Math.max(1e-9, ...rows.map((r) => r.v)), lo = Math.min(0, ...rows.map((r) => r.v));
    const Y = (v: number) => box.b - ((v - lo) / (hi - lo)) * box.h * (ctx.num('peakHeight') / 100);
    const top = rows.reduce((m, r, i) => (r.v > rows[m].v ? i : m), 0);
    const months = [...new Set(rows.map((r) => (r.t ? r.t.y * 12 + r.t.m : 0)))];
    const mode = ctx.str('shade') === 'auto' ? (ctx.spot || months.length < 2 ? 'one' : 'month') : ctx.str('shade');
    const tone = (i: number) => (mode === 'month' ? shade(ctx, 2 + (months.indexOf(rows[i].t ? rows[i].t!.y * 12 + rows[i].t!.m : 0) % 3), 6) : mode === 'thirds' ? shade(ctx, 1 + Math.min(2, Math.floor((i / rows.length) * 3)), 6) : shade(ctx, 2, 6));
    rows.forEach((r, i) => {
      const w = Math.min(i === top ? ctx.num('peakWidth') : ctx.num('hairWidth'), ctx.bool('fillWidth') ? S.step * 0.82 : 99), y = Y(r.v);
      const n = el(ctx.root, 'rect', { x: S.at(i) - w / 2, y: Math.min(y, box.b), width: w, height: Math.max(0, box.b - y), rx: Math.min(w / 2, 2), fill: i === top ? ctx.c.accent : tone(i), 'fill-opacity': ctx.num('opacityJitter') ? 1 - ctx.num('opacityJitter') * noise(i, 9) : undefined }, rise(box.b, wave(i, rows.length, 0.7), 0.5));
      live(n, i, `${r.d ? dayText(r.d) : `Day ${i + 1}`}: ${ctx.fmt(r.v)}`);
    });
    const pts = rows.map((r, i): P => [S.at(i), Y(r.v)]);
    if (ctx.num('outlineWidth') > 0) el(ctx.root, 'path', { d: smooth(pts), fill: 'none', stroke: ctx.c.ink, 'stroke-width': ctx.sw(ctx.num('outlineWidth')), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, trace(0.3, 1.2));
    floor(ctx, ctx.root, 0, ctx.w, box.b + 0.5);
    if (ctx.num('peakRadius') > 0) el(ctx.root, 'circle', { cx: pts[top][0], cy: pts[top][1], r: ctx.num('peakRadius'), fill: ctx.c.accent, stroke: ctx.c.card, 'stroke-width': 2 }, pop(1.1));
    if (ctx.bool('dataLabels')) label(ctx, ctx.root, clamp(pts[top][0], 20, ctx.w - 20), pts[top][1] - ctx.num('peakRadius') - ctx.num('peakLabelGap') + 3, ctx.fmt(rows[top].v), { size: 14, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 3, enter: settle(1.2) });
    if (ctx.bool('categoryLabels')) {
      if (rows[0].t && months.length > 1) {
        let last = -99;
        months.forEach((m) => {
          const i = rows.findIndex((r) => r.t && r.t.y * 12 + r.t.m === m), x = S.at(i) - S.step / 2;
          if (x - last < 34) return;
          last = x;
          el(ctx.root, 'line', { x1: x, x2: x, y1: box.b + 1, y2: box.b + 8, stroke: ctx.c.ink, 'stroke-width': ctx.sw(1) });
          label(ctx, ctx.root, x + 5, box.b + 7, monthName(m), { size: 11, v: 'top' });
        });
      } else [0, rows.length - 1].forEach((i) => label(ctx, ctx.root, i ? ctx.w : 0, box.b + 7, rows[i].d ? dayText(rows[i].d) : `Day ${i + 1}`, { size: 11, v: 'top', at: i ? 'end' : 'start' }));
    }
  },
});
