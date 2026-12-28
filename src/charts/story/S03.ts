import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { wrap } from '../../core/text/metrics';
import { area, clamp, col, day, dayText, el, fade, flag, floor, isoDay, label, line, live, menu, monthName, N, num, pop, rise, settle, shade, slots, wave, words } from '../shared/kit';

const demo = Array.from({ length: 92 }, (_, i) => ({ date: isoDay(2026, 6, 1, i), value: Math.round(210 + 70 * Math.sin(i / 11 - 1) + (((i % 7) + 0) >= 5 ? 95 : 0) + noise(i, 150) * 80 + (i === 34 ? 170 : 0) + (i === 61 ? 120 : 0)) }));

export default defineChart({
  id: 'S03',
  name: 'Season of Pins',
  family: 'story',
  kinds: ['lines', 'time'],
  description: 'A long season with one pin per day, months lettered above and a written note below.',
  card: { width: 1100, chartHeight: 370 },
  size: { w: 1040, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 2, maxRows: 400, columns: [col('date', 'Date', 'd', 'date', { required: false }), col('value', 'Peak', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo },
  text: { title: 'One summer at the lake ferry', subtitle: 'Passengers per day, June to August', source: 'Sample data' },
  fields: [
    { key: 'note', label: 'Note', group: 'text', type: 'text', multiline: true, default: 'Each pin is a day and its height is the passenger count. Weekends stand out on their own; the tallest pins are regatta days, when the ferry runs until midnight.' },
    { key: 'legendText', label: 'Legend', group: 'text', type: 'text', multiline: true, default: 'Weekday\nWeekend', help: 'Two lines: the solid pins, then the hollow ones.' },
    flag('fillWidth', 'Spread days across the width', true, { section: 'Pins' }),
    num('daySpacing', 'Day spacing', 1, 40, 0.5, 11, { section: 'Pins', unit: 'px', when: (s) => s.fillWidth === false }),
    num('peakHeight', 'Height of the highest day', 10, 150, 1, 100, { section: 'Pins', unit: '%' }),
    num('stemMin', 'Pin tail below the line', 0, 60, 1, 0, { section: 'Pins', unit: 'px' }),
    num('stemJitter', 'Tail variation', 0, 60, 1, 0, { section: 'Pins', unit: 'px' }),
    num('stemWidth', 'Pin width', 0, 8, 0.1, 1.4, { section: 'Pins', unit: 'px' }),
    num('dotRadius', 'Pinhead size', 0.5, 10, 0.1, 3.2, { section: 'Pinheads', unit: 'px' }),
    num('peakRadius', 'Peak pinhead size', 0.5, 14, 0.1, 6, { section: 'Pinheads', unit: 'px' }),
    menu('hollowDays', 'Hollow pinheads', 'weekends:Weekends (from the dates)|seventh:Days 6 and 7 of every week|none:None', { section: 'Pinheads' }),
    num('peakCount', 'Peaks labelled', 0, 20, 1, 3, { section: 'Peaks' }),
    num('peakGap', 'Days between labelled peaks', 1, 60, 1, 9, { section: 'Peaks', unit: 'days' }),
    num('barcodeWidth', 'Month divider width', 0, 4, 0.1, 1, { section: 'Months', unit: 'px' }),
    words('unit', 'Value unit (tooltips)', 'passengers', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, grid: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ d: r.date, t: day(r.date), v: N(r.value) })), noteLines = ctx.str('note').trim() ? wrap(ctx.str('note').trim(), Math.min(560, ctx.w * 0.6), ctx.fs(12.5), 400) : [], keys = ctx.str('legendText').split('\n').map((s) => s.trim()).filter(Boolean);
    const foot = Math.max(noteLines.length * ctx.fs(12.5) * 1.5, keys.length * ctx.fs(18)) + (noteLines.length || keys.length ? 26 : 4), tail = ctx.num('stemMin') + ctx.num('stemJitter'), names = ctx.bool('categoryLabels'), box = area(0, names ? ctx.fs(22) + 30 : 26, ctx.w, ctx.h - foot - tail);
    const S = slots(rows.length, ctx.bool('fillWidth') ? box.w / rows.length : ctx.num('daySpacing'), box.w, ctx.bool('fillWidth')), hi = Math.max(1e-9, ...rows.map((r) => r.v)), Y = line(0, hi, box.b, box.b - box.h * (ctx.num('peakHeight') / 100));
    const open = (i: number) => (ctx.str('hollowDays') === 'seventh' ? i % 7 >= 5 : ctx.str('hollowDays') === 'weekends' ? (rows[i].t?.wd ?? 0) >= 5 : false);
    let seen = -1;
    rows.forEach((r, i) => {
      const m = r.t ? r.t.y * 12 + r.t.m : 0;
      if (!r.t || m === seen) return;
      seen = m;
      const x = S.at(i) - S.step / 2;
      if (ctx.bool('showGrid') && ctx.num('barcodeWidth') > 0) el(ctx.root, 'line', { x1: x, x2: x, y1: 0, y2: box.b, stroke: ctx.c.rule, 'stroke-width': ctx.num('barcodeWidth') }, fade(0));
      if (names && x < ctx.w - 60) label(ctx, ctx.root, x + 10, ctx.fs(22) * 0.8, monthName(r.t.m), { size: 22, weight: 600, fill: ctx.c.rule, enter: settle(0.1) });
    });
    const peaks: number[] = [];
    for (const i of rows.map((_, k) => k).sort((a, b) => rows[b].v - rows[a].v)) if (peaks.length < ctx.num('peakCount') && peaks.every((p) => Math.abs(p - i) >= ctx.num('peakGap'))) peaks.push(i);
    const wd = ctx.spot ? ctx.c.series[1] : shade(ctx, 3, 6), we = ctx.spot ? ctx.c.series[0] : shade(ctx, 4.4, 6);
    rows.forEach((r, i) => {
      const x = S.at(i), y = Y(r.v), big = peaks.includes(i), hollow = open(i), c = big ? ctx.c.accent : hollow ? we : wd, d = wave(i, rows.length, 0.9), g = live(el(ctx.root, 'g'), i, `${r.d ? dayText(r.d) : `Day ${i + 1}`}: ${ctx.fmt(r.v)} ${ctx.str('unit')}`);
      if (ctx.num('stemWidth') > 0) el(g, 'line', { x1: x, x2: x, y1: box.b + ctx.num('stemMin') + ctx.num('stemJitter') * noise(i, 5), y2: y, stroke: c, 'stroke-width': ctx.sw(ctx.num('stemWidth')) }, rise(box.b, d, 0.5));
      const rad = Math.min(big ? ctx.num('peakRadius') : ctx.num('dotRadius'), Math.max(0.6, S.step * (big ? 1 : 0.46)));
      el(g, 'circle', { cx: x, cy: y, r: rad, fill: hollow && !big ? ctx.c.card : c, stroke: hollow && !big ? c : undefined, 'stroke-width': hollow && !big ? ctx.sw(1.3) : undefined }, pop(d + 0.25, 0.35));
      if (big && ctx.bool('dataLabels')) label(ctx, g, clamp(x, 40, ctx.w - 40), y - rad - 6, `${ctx.fmt(r.v)}${r.d ? `, ${dayText(r.d)}` : ''}`, { size: 12.5, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 4, enter: settle(1.1) });
    });
    floor(ctx, ctx.root, 0, ctx.w, box.b);
    const y0 = box.b + tail + 26;
    noteLines.forEach((t, i) => label(ctx, ctx.root, 0, y0 + ctx.fs(12.5) * (0.6 + i * 1.5), t, { size: 12.5, weight: 400, enter: fade(0.4) }));
    keys.slice(0, 2).forEach((t, i) => {
      const x = ctx.w - 120, y = y0 + ctx.fs(12.5) * 0.4 + i * ctx.fs(18);
      el(ctx.root, 'circle', { cx: x, cy: y, r: 4, fill: i ? ctx.c.card : wd, stroke: i ? we : wd, 'stroke-width': 1.5 }, fade(0.4));
      label(ctx, ctx.root, x + 12, y, t, { size: 12, v: 'mid', enter: fade(0.4) });
    });
  },
});
