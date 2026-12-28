import { defineChart } from '../../core/define';
import { clip, col, el, flag, label, live, menu, N, num, peak, progress, shade, slots, words } from '../shared/kit';

/** Icons drawn for this app on a 24 × 24 grid. */
const ICONS: Record<string, string> = {
  house: 'M12 2.5 22.5 11.2V21a1.5 1.5 0 0 1-1.5 1.5h-5.5V15a1 1 0 0 0-1-1h-5a1 1 0 0 0-1 1v7.5H3A1.5 1.5 0 0 1 1.5 21v-9.8Z',
  tree: 'M12 1.5a7.2 7.2 0 0 1 6.9 9.2A5.6 5.6 0 0 1 16.7 18.5H13.3V22.5H10.7V18.5H7.3A5.6 5.6 0 0 1 5.1 10.7 7.2 7.2 0 0 1 12 1.5Z',
  person: 'M12 1.5a4.3 4.3 0 1 1 0 8.6 4.3 4.3 0 0 1 0-8.6ZM12 11.5c4.9 0 8 3.2 8 8v1.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 21v-1.5c0-4.8 3.1-8 8-8Z',
  circle: 'M12 1.5a10.5 10.5 0 1 1 0 21 10.5 10.5 0 0 1 0-21Z',
  square: 'M4.5 1.5h15a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3h-15a3 3 0 0 1-3-3v-15a3 3 0 0 1 3-3Z',
};

export default defineChart({
  id: 'H03',
  name: 'Icon Count',
  family: 'headline',
  kinds: ['bars', 'time'],
  description: 'Rows of repeated icons beside a big number; the last icon is cut to the amount left over.',
  card: { width: 700, chartHeight: 330 },
  size: { w: 640, h: 330, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 12, columns: [col('label', 'Label', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['2022', 34], ['2023', 52], ['2024', 71], ['2025', 96], ['2026', 128]].map(([label, value]) => ({ label, value })) },
  text: { title: 'The co-op keeps building', subtitle: 'Homes finished per year; one house stands for ten', source: 'Sample data' },
  fields: [
    menu('icon', 'Icon', 'house:House|tree:Tree|person:Person|circle:Circle|square:Square', { section: 'Icons' }),
    num('unitValue', 'Value per icon', 0.1, 1e6, 0.1, 10, { section: 'Icons' }),
    num('iconWidth', 'Icon width', 2, 80, 1, 34, { section: 'Icons', unit: 'px' }),
    num('iconHeight', 'Icon height', 2, 80, 1, 34, { section: 'Icons', unit: 'px' }),
    num('iconGap', 'Gap between icons', 0, 30, 1, 5, { section: 'Icons', unit: 'px' }),
    num('trackIcons', 'Track length', 0, 200, 1, 0, { section: 'Track', unit: 'icons', help: '0 = as long as the longest row.' }),
    flag('showTrack', 'Show the pale track', false, { section: 'Track' }),
    num('rowDelay', 'Delay between rows', 0, 1000, 10, 160, { section: 'Timing', unit: 'ms' }),
    words('measure', 'What is counted', 'homes', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true },
  paletteNeeds: ['sequential'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: (ctx) => 1 + ((ctx.rows.length - 1) * ctx.num('rowDelay') * ctx.stagger) / 1000,
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) })), unit = ctx.num('unitValue'), most = peak(rows.map((r) => r.v), 1e-9);
    const left = (ctx.bool('dataLabels') ? 74 : 0) + (ctx.bool('categoryLabels') ? 54 : 0), S = slots(rows.length, 80, ctx.h), room = ctx.w - left;
    const long = Math.min(300, Math.max(1, Math.ceil(most / unit), Math.round(ctx.num('trackIcons')))), pitch = Math.min(ctx.num('iconWidth') + ctx.num('iconGap'), room / long), k = pitch / Math.max(1, ctx.num('iconWidth') + ctx.num('iconGap'));
    const iw = ctx.num('iconWidth') * k, ih = Math.min(ctx.num('iconHeight') * k, S.step * 0.9), art = ICONS[ctx.str('icon')], defs = el(ctx.root, 'defs');
    rows.forEach((r, i) => {
      const y = S.at(i), p = progress(ctx, (i * ctx.num('rowDelay')) / 1000, 1), n = (r.v / unit) * p, hot = r.v === most, fill = hot && ctx.spot ? ctx.c.accent : shade(ctx, 1.4 + (i / Math.max(1, rows.length - 1)) * (ctx.spot ? 2.5 : 3.6), 6);
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)} ${ctx.str('measure')}`);
      if (ctx.bool('categoryLabels')) label(ctx, g, 0, y, clip(ctx, r.name, 48, 12), { size: 12, v: 'mid' });
      if (ctx.bool('dataLabels')) label(ctx, g, left - 16, y, ctx.fmt(Number.isInteger(r.v) ? Math.round(r.v * p) : r.v * p), { size: 22, weight: 600, fill: hot ? (ctx.spot ? ctx.c.accent : ctx.c.ink) : ctx.c.ink, at: 'end', v: 'mid' });
      const put = (j: number, color: string, clipId?: string) => el(g, 'path', { d: art, fill: color, transform: `translate(${left + j * pitch} ${y - ih / 2}) scale(${iw / 24} ${ih / 24})`, 'clip-path': clipId ? `url(#${clipId})` : undefined });
      if (ctx.bool('showTrack')) for (let j = 0; j < long; j++) put(j, ctx.c.wash);
      const whole = Math.floor(n + 1e-6);
      for (let j = 0; j < Math.min(whole, 300); j++) put(j, fill);
      const rest = n - whole;
      if (rest > 0.02 && whole < 300) {
        const c = el(defs, 'clipPath', { id: `cut${i}` });
        el(c, 'rect', { x: 0, y: 0, width: 24 * rest, height: 24 });
        put(whole, fill, `cut${i}`);
      }
    });
  },
});
