import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import type { Theme } from '../../core/theme';
import type { Settings } from '../../core/types';
import { area, col, day, dayText, el, fade, flag, gridY, isoDay, label, line, live, menu, N, noted, num, rise, settle, slots, tab, ticks, wave } from '../shared/kit';

const demo = (() => {
  let p = 212;
  return Array.from({ length: 34 }, (_, i) => {
    const open = p, close = Math.round((open + (noise(i, 60) - 0.44 + 0.34 * Math.sin(i / 4.4)) * 15) * 10) / 10;
    p = close;
    return { label: isoDay(2026, 5, 4, i + Math.floor(i / 5) * 2), open, close, high: Math.round((Math.max(open, close) + 1 + noise(i, 61) * 6) * 10) / 10, low: Math.round((Math.min(open, close) - 1 - noise(i, 62) * 6) * 10) / 10 };
  });
})();
const upStyle = (s: Settings, t: Theme) => (s.upStyle === 'auto' ? (t.boldLines && !t.spotlight ? 'tint' : 'hollow') : String(s.upStyle));
const note = (s: Settings, t: Theme) => `Bars run from open to close, lines show the full range. ${upStyle(s, t) === 'hollow' ? 'Hollow bars closed higher, solid ones lower.' : 'The second colour marks a higher close.'}`;

export default defineChart({
  id: 'E17',
  name: 'Wick Sticks',
  family: 'essentials',
  kinds: ['time'],
  description: 'Open, high, low and close per period, told apart by fill instead of red and green.',
  card: { width: 760, chartHeight: 340 },
  size: { w: 700, h: 340, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 2, maxRows: 120, columns: [col('label', 'Date or label', 't', 'date', { required: false }), ...['Open', 'High', 'Low', 'Close'].map((l) => col(l.toLowerCase(), l, 'n', 'value'))] }] },
  defaultData: { rows: demo },
  text: { title: 'Green coffee, seven weeks of trading', subtitle: 'Daily auction price per sack, in euros', source: 'Sample data' },
  fields: [
    flag('fillWidth', 'Spread candles across the width', true, { section: 'Candles' }),
    num('pitch', 'Candle spacing', 2, 60, 0.5, 20, { section: 'Candles', unit: 'px', when: (s) => s.fillWidth === false }),
    num('bodyWidth', 'Body width', 1, 40, 0.5, 11, { section: 'Candles', unit: 'px' }),
    num('bodyRadius', 'Body corner radius', 0, 15, 0.5, 2, { section: 'Candles', unit: 'px' }),
    num('minBody', 'Smallest body height', 0, 10, 0.5, 2, { section: 'Candles', unit: 'px' }),
    num('wickWidth', 'Wick width', 0.1, 6, 0.1, 1.4, { section: 'Candles', unit: 'px' }),
    menu('upStyle', 'Closed-up candles', 'auto:As the palette does|hollow:Hollow|tint:Tinted', { section: 'Candles' }),
    num('gridLines', 'Price grid lines', 0, 12, 1, 5, { section: 'Axes' }),
    flag('labelExtremes', 'Label the highest and lowest', true, { section: 'Axes' }),
    num('tickEvery', 'Date label every', 1, 30, 1, 5, { section: 'Axes', unit: 'candles' }),
  ],
  defaults: { numPrefix: '€' },
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s, ctx.theme)), rows = ctx.rows.map((r) => ({ t: String(r.label ?? ''), o: N(r.open), c: N(r.close), h: Math.max(N(r.high), N(r.open), N(r.close)), l: Math.min(N(r.low), N(r.open), N(r.close)) }));
    const names = ctx.bool('categoryLabels'), axis = ctx.num('gridLines') > 0, hi = Math.max(...rows.map((r) => r.h)), lo = Math.min(...rows.map((r) => r.l)), pad = (hi - lo || 1) * 0.1;
    const box = area(axis ? 42 : 4, 4, ctx.w, nb.b - (names ? ctx.fs(10.5) + 14 : 4)), Y = line(lo - pad, hi + pad, box.b, box.y);
    if (axis) for (const t of ticks(lo - pad, hi + pad, ctx.num('gridLines'))) gridY(ctx, ctx.root, box, Y(t), ctx.fmt(t));
    const S = slots(rows.length, ctx.bool('fillWidth') ? box.w / rows.length : ctx.num('pitch'), box.w, ctx.bool('fillWidth')), w = Math.min(ctx.num('bodyWidth'), ctx.bool('fillWidth') ? S.step * 0.78 : 99);
    const up = upStyle(ctx.s, ctx.theme);
    const down = ctx.c.series[0], rose = up === 'tint' ? ctx.c.series[1] : down;
    const top = rows.reduce((m, r, i) => (r.h > rows[m].h ? i : m), 0), bottom = rows.reduce((m, r, i) => (r.l < rows[m].l ? i : m), 0);
    rows.forEach((r, i) => {
      const x = box.x + S.at(i), gain = r.c >= r.o, ink = gain ? rose : down, a = Y(Math.max(r.o, r.c)), h = Math.max(ctx.num('minBody'), Math.abs(Y(r.o) - Y(r.c))), d = wave(i, rows.length, 0.9);
      const g = live(el(ctx.root, 'g'), i, `${day(r.t) ? dayText(r.t) : r.t || `#${i + 1}`}\nOpen ${ctx.fmt(r.o)}  Close ${ctx.fmt(r.c)}\nHigh ${ctx.fmt(r.h)}  Low ${ctx.fmt(r.l)}`), mid = (Y(r.o) + Y(r.c)) / 2;
      el(g, 'line', { x1: x, x2: x, y1: Y(r.h), y2: Y(r.l), stroke: ink, 'stroke-width': ctx.sw(ctx.num('wickWidth')), 'stroke-linecap': 'round' }, rise(mid, d, 0.4));
      const rx = Math.min(ctx.num('bodyRadius'), w / 2, h / 2);
      el(g, 'rect', { x: x - w / 2, y: a, width: w, height: h, rx, fill: gain && up === 'hollow' ? ctx.c.card : ink, stroke: gain && up === 'hollow' ? ink : undefined, 'stroke-width': gain && up === 'hollow' ? ctx.sw(1.4) : undefined }, rise(mid, d + 0.08, 0.4));
      if (names && i % Math.round(ctx.num('tickEvery')) === 0) label(ctx, g, x, box.b + 8, day(r.t) ? dayText(r.t) : r.t, { size: 10.5, v: 'top', at: 'middle', fill: ctx.c.faint });
    });
    if (ctx.bool('labelExtremes') && ctx.bool('dataLabels')) for (const [i, v, dir] of [[top, rows[top].h, -1], [bottom, rows[bottom].l, 1]] as const) {
      const x = box.x + S.at(i), y = Y(v) + dir * 5, half = 22;
      el(ctx.root, 'path', { d: tab(Math.min(Math.max(x - half, 0), ctx.w - half * 2), dir < 0 ? y - 21 : y, half * 2, 20, 5, dir < 0 ? 'up' : 'down'), fill: ctx.c.accent }, fade(1.1));
      label(ctx, ctx.root, Math.min(Math.max(x, half), ctx.w - half), y + dir * 10.5, ctx.fmt(v), { size: 11.5, weight: 600, fill: ctx.c.card, at: 'middle', v: 'mid', enter: settle(1.1, dir * -6) });
    }
  },
});
