import { defineChart } from '../../core/define';
import { area, clamp, col, day, dayText, el, fade, flag, isoDay, label, line, live, N, noted, num, poly, pop, settle, slots, trace, wave, words, type P } from '../shared/kit';

const demo = [52, 58, 61, 57, 74, 96, 91, 49, 55, 63, 66, 79, 112, 104, 58, 60, 71, 69, 83, 121, 117, 62, 68, 77, 81, 94, 138, 126, 73, 80];

export default defineChart({
  id: 'E02',
  name: 'Daily Line',
  family: 'essentials',
  kinds: ['lines', 'time'],
  description: 'A line with a point for every day, weekends banded behind it and a calendar strip below.',
  card: { width: 640, chartHeight: 320 },
  size: { w: 580, h: 320, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 2, maxRows: 120, columns: [col('date', 'Date', 'd', 'date', { required: false }), col('value', 'Value', 'n', 'value')] }] },
  defaultData: { rows: demo.map((value, i) => ({ date: isoDay(2026, 9, 7, i), value })) },
  text: { title: 'Weekends carry the bike-share', subtitle: 'Rides started per day at the riverside dock', source: 'Sample data' },
  fields: [
    flag('fillWidth', 'Spread days across the width', true, { section: 'Line' }),
    num('daySpacing', 'Day spacing', 2, 40, 0.5, 18, { section: 'Line', unit: 'px', when: (s) => s.fillWidth === false }),
    num('peakHeight', 'Height of the busiest day', 10, 120, 1, 100, { section: 'Line', unit: '%' }),
    num('lineWidth', 'Line width', 0, 6, 0.1, 1.8, { section: 'Line', unit: 'px' }),
    num('dotRadius', 'Dot size', 0, 8, 0.1, 2.6, { section: 'Dots', unit: 'px' }),
    flag('hollowWeekends', 'Hollow weekends', true, { section: 'Dots' }),
    num('peakCount', 'Labelled peaks', 0, 10, 1, 3, { section: 'Peaks' }),
    num('peakGap', 'Peaks at least … apart', 1, 30, 1, 5, { section: 'Peaks', unit: 'days' }),
    num('peakRadius', 'Peak dot size', 0, 12, 0.1, 5, { section: 'Peaks', unit: 'px' }),
    num('peakLabelGap', 'Peak label gap', 0, 30, 1, 11, { section: 'Peaks', unit: 'px' }),
    flag('showFloor', 'Calendar strip', true, { section: 'Calendar' }),
    num('floorHeight', 'Strip height', 1, 30, 1, 7, { section: 'Calendar', unit: 'px' }),
    words('measure', 'What is counted', 'rides', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: (s) => `One point per day.${s.hollowWeekends ? ' Hollow points and shaded columns are weekends.' : ''}`,
  paletteNeeds: ['highlight'],
  interactions: ['tooltip'],
  animation: 'effects',
  draw(ctx) {
    const note = noted(ctx, `One point per day.${ctx.bool('hollowWeekends') ? ' Hollow points and shaded columns are weekends.' : ''}`);
    const rows = ctx.rows.map((r) => ({ d: r.date, v: N(r.value), wd: day(r.date)?.wd ?? -1 }));
    const strip = ctx.bool('showFloor') ? ctx.num('floorHeight') + 8 : 4, names = ctx.bool('categoryLabels') ? ctx.fs(10.5) + 8 : 0;
    const box = area(6, ctx.fs(13) + ctx.num('peakLabelGap') + ctx.num('peakRadius') + 4, ctx.w - 6, note.b - strip - names);
    const S = slots(rows.length, ctx.bool('fillWidth') ? box.w / rows.length : ctx.num('daySpacing'), box.w, ctx.bool('fillWidth'));
    const X = (i: number) => box.x + S.at(i);
    const vs = rows.map((r) => r.v), hi = Math.max(...vs), lo = Math.min(...vs, hi - 1);
    const Y = line(lo, hi, box.b - 12, box.b - 12 - (box.h - 12) * (ctx.num('peakHeight') / 100));
    const weekend = (i: number) => rows[i].wd >= 5;
    const back = el(ctx.root, 'g');
    rows.forEach((_, i) => {
      if (weekend(i) && ctx.bool('hollowWeekends')) el(back, 'rect', { x: X(i) - S.step / 2, y: box.y - 6, width: S.step, height: box.b - box.y + 6, fill: ctx.c.wash }, fade(wave(i, rows.length, 0.5)));
      if (ctx.bool('showFloor')) el(back, 'rect', { x: X(i) - S.step * 0.38, y: box.b + 5, width: S.step * 0.76, height: ctx.num('floorHeight'), rx: Math.min(2, ctx.num('floorHeight') / 2), fill: weekend(i) ? ctx.c.seq[1] : ctx.c.seq[2] }, pop(wave(i, rows.length, 0.6), 0.3));
    });
    const pts = rows.map((r, i): P => [X(i), Y(r.v)]);
    el(ctx.root, 'path', { d: poly(pts), fill: 'none', stroke: ctx.spot ? ctx.c.series[1] : ctx.c.series[0], 'stroke-width': ctx.sw(ctx.num('lineWidth')), 'stroke-linejoin': 'round' }, trace(0.1, 1.2));
    const peaks: number[] = [];
    for (const i of rows.map((_, k) => k).sort((a, b) => rows[b].v - rows[a].v)) if (peaks.length < ctx.num('peakCount') && peaks.every((p) => Math.abs(p - i) >= ctx.num('peakGap'))) peaks.push(i);
    rows.forEach((r, i) => {
      const big = peaks.includes(i), open = weekend(i) && ctx.bool('hollowWeekends') && !big;
      const color = big ? ctx.c.accent : ctx.spot ? ctx.c.series[0] : ctx.c.series[0];
      const rad = big ? ctx.num('peakRadius') : Math.min(ctx.num('dotRadius'), Math.max(0.6, S.step * 0.42));
      const n = el(ctx.root, 'circle', { cx: X(i), cy: Y(r.v), r: rad, fill: open ? ctx.c.card : color, stroke: open ? color : big ? ctx.c.card : undefined, 'stroke-width': open ? ctx.sw(1.1) : big ? 2 : undefined }, pop(wave(i, rows.length, 1, 0.15), 0.35));
      live(n, i, `${r.d ? dayText(r.d) : `Day ${i + 1}`}: ${ctx.fmt(r.v)} ${ctx.str('measure')}`);
      if (big && ctx.bool('dataLabels')) label(ctx, ctx.root, clamp(X(i), 14, ctx.w - 14), Y(r.v) - ctx.num('peakRadius') - ctx.num('peakLabelGap') + 4, ctx.fmt(r.v), { size: 13, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 3, enter: settle(1.1) });
    });
    if (ctx.bool('categoryLabels')) {
      const y = box.b + strip + 3, last = rows.length - 1, stops = last > 13 ? [0, Math.round(last / 3), Math.round((2 * last) / 3), last] : [0, last];
      stops.forEach((i, k) => label(ctx, ctx.root, k === 0 ? X(0) - S.step * 0.38 : k === stops.length - 1 ? X(i) + S.step * 0.38 : X(i), y, rows[i].d ? dayText(rows[i].d) : `Day ${i + 1}`, { size: 10.5, v: 'top', at: k === 0 ? 'start' : k === stops.length - 1 ? 'end' : 'middle', fill: ctx.c.faint }));
    }
  },
});
