import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import type { Settings } from '../../core/types';
import { col, day, dayText, el, fade, isoDay, label, live, menu, monthName, N, noted, num, peak, pop, settle, shade, textWidth, words } from '../shared/kit';

const note = (s: Settings) => `One square per day, weeks run top to bottom from Monday. Fuller, darker squares mean more ${s.unit}.`;
const demo = Array.from({ length: 365 }, (_, i) => {
  const base = 7 + 6 * Math.cos(((i - 15) / 365) * 2 * Math.PI) + ((i + 3) % 7 === 2 ? 7 : 0), v = Math.round(Math.max(0, base * noise(i, 220) * 1.7 - 1.5));
  return { date: isoDay(2026, 1, 1, i), value: i === 318 ? 38 : v };
});

export default defineChart({
  id: 'S17',
  name: 'Pocket Calendars',
  family: 'story',
  kinds: ['calendar', 'heatmap'],
  description: 'A year as twelve small calendars, each day a square that fills up with its count.',
  card: { width: 1100, chartHeight: 420 },
  size: { w: 1040, h: 420, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 800, columns: [col('date', 'Date', 'd', 'date', { required: false }), col('value', 'Count', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo },
  text: { title: 'A year of soup', subtitle: 'Bowls handed out per day at the community kitchen, 2026', source: 'Sample data' },
  fields: [
    num('pitch', 'Day spacing', 4, 40, 0.5, 26, { section: 'Days', unit: 'px' }),
    num('dotBase', 'Emptiest day size', 0, 100, 1, 34, { section: 'Days', unit: '% of cell' }),
    num('dotScale', 'Fullest day size', 10, 110, 1, 92, { section: 'Days', unit: '% of cell' }),
    num('rounding', 'Corner rounding', 0, 50, 1, 24, { section: 'Days', unit: '%' }),
    num('midShare', 'Middle shade above', 0, 1, 0.01, 0.25, { section: 'Shades', unit: 'of max' }),
    num('topShare', 'Darkest shade above', 0, 1, 0.01, 0.5, { section: 'Shades', unit: 'of max' }),
    num('monthsAcross', 'Months per row', 0, 12, 1, 0, { section: 'Months', help: '0 picks the number that fills the card best.' }),
    menu('monthLabels', 'Month labels', 'name:Month names|year:Month and year|none:None', { section: 'Months' }),
    words('peakNote', 'Note on the busiest day', 'first frost, {v} bowls', { section: 'Wording', help: '{v} becomes the count.' }),
    words('unit', 'Count unit', 'bowls', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, dataLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s));
    // rows without dates are laid out as if they started on 1 January
    const rows = ctx.rows.map((r, i) => ({ t: day(r.date) ?? day(isoDay(2026, 1, 1, i))!, v: N(r.value) })), max = peak(rows.map((r) => r.v), 1e-9), M = [...new Set(rows.map((r) => r.t.y * 12 + r.t.m))].sort((a, b) => a - b), head = ctx.str('monthLabels') === 'none' || !ctx.bool('categoryLabels') ? 0 : ctx.fs(14) + 10;
    const cellOf = (n: number, d = Math.ceil(M.length / n)) => Math.min(ctx.w / (n * 7 + (n - 1) * 1.1), (nb.h - 14 - head * d) / (d * 6 + (d - 1) * 0.5));
    let across = Math.min(M.length, Math.round(ctx.num('monthsAcross')));
    if (across < 1) {
      across = 1;
      for (let n = 2; n <= Math.min(12, M.length); n++) if (cellOf(n) > cellOf(across)) across = n;
    }
    const u = Math.max(0.5, Math.min(ctx.num('pitch'), cellOf(across))), down = Math.ceil(M.length / across), gapX = across > 1 ? Math.min(u * 2, (ctx.w - across * 7 * u) / (across - 1)) : 0, wide = across * 7 * u + (across - 1) * gapX, left = (ctx.w - wide) / 2, blockH = head + 6 * u + u * 0.5, start = Math.max(0, (nb.h - 14 - blockH * down) / 2), top = rows.reduce((a, b) => (b.v > a.v ? b : a));
    M.forEach((m, k) => {
      const x0 = left + (k % across) * (7 * u + gapX), y0 = start + Math.floor(k / across) * blockH, y = Math.floor(m / 12), mo = m % 12, lead = day(`${y}-${mo + 1}-1`)!.wd, g = live(el(ctx.root, 'g'), k), total = rows.filter((r) => r.t.y * 12 + r.t.m === m).reduce((s, r) => s + r.v, 0);
      if (head) {
        label(ctx, g, x0, y0 + ctx.fs(14) * 0.8, `${monthName(mo)}${ctx.str('monthLabels') === 'year' ? ` ${y}` : ''}`, { size: 14, weight: 600, fill: ctx.c.ink, enter: settle(k * 0.06) });
        if (ctx.bool('dataLabels')) label(ctx, g, x0 + 7 * u - u * 0.05, y0 + ctx.fs(14) * 0.8, ctx.fmt(total), { size: 12, at: 'end', fill: ctx.c.faint, enter: settle(k * 0.06) });
      }
      rows.filter((r) => r.t.y * 12 + r.t.m === m).forEach((r) => {
        const slot = lead + r.t.d - 1, cx = x0 + ((slot % 7) + 0.5) * u, cy = y0 + head + (Math.floor(slot / 7) + 0.5) * u, share = r.v / max, step = share > ctx.num('topShare') ? 2 : share > ctx.num('midShare') ? 1 : 0, hot = r === top && r.v > 0, a = Math.max(0.5, (u * (r.v > 0 ? ctx.num('dotBase') + (Math.max(ctx.num('dotScale'), ctx.num('dotBase')) - ctx.num('dotBase')) * Math.sqrt(share) : ctx.num('dotBase') * 0.5)) / 100);
        const s = el(g, 'rect', { x: cx - a / 2, y: cy - a / 2, width: a, height: a, rx: (a * ctx.num('rounding')) / 100, fill: r.v <= 0 ? ctx.c.rule : hot ? ctx.c.accent : shade(ctx, [1.3, 2.8, ctx.spot ? 4 : 4.6][step], 6) }, pop(k * 0.06 + slot * 0.008, 0.3));
        s.tip = `${dayText(`${r.t.y}-${r.t.m + 1}-${r.t.d}`)}: ${ctx.fmt(r.v)} ${ctx.str('unit')}`;
        if (hot && ctx.str('peakNote') && ctx.bool('dataLabels')) {
          const t = `${dayText(`${r.t.y}-${r.t.m + 1}-${r.t.d}`)}: ${ctx.str('peakNote').replace('{v}', ctx.fmt(r.v))}`, w = textWidth(ctx, t, 12, 600) + 18, by = y0 + blockH - u * 0.4 + 6, bx = Math.max(0, Math.min(ctx.w - w, cx - w / 2));
          const last = by + 22 > nb.b ? cy - u * 1.4 - 11 : by + 11, below = last > cy;
          el(ctx.root, 'path', { d: below ? `M${cx} ${cy + a / 2 + 1}V${last - 11}` : `M${cx} ${cy - a / 2 - 1}V${last + 11}`, stroke: ctx.c.accent, 'stroke-width': ctx.sw(1.2) }, fade(1.1));
          el(ctx.root, 'rect', { x: bx, y: last - 11, width: w, height: 22, rx: 5, fill: ctx.c.accent }, pop(1.15, 0.4, cx, last));
          label(ctx, ctx.root, bx + w / 2, last, t, { size: 12, weight: 600, fill: ctx.c.card, at: 'middle', v: 'mid', enter: fade(1.3) });
        }
      });
    });
  },
});
