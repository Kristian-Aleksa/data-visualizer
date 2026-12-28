import { defineChart } from '../../core/define';
import { pebble } from '../../core/geom';
import { wiggle } from '../../core/rnd';
import { wrap } from '../../core/text/metrics';
import { area, clip, col, el, fade, flag, label, live, N, num, onFill, peak, pop, settle, shade, slots, snug, trace, textWidth, uniq, widest, words } from '../shared/kit';

const birds = ['Curlew', 'Lapwing', 'Redshank', 'Dunlin', 'Oystercatcher', 'Avocet'], years = ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'], grow = [[38, -1.6], [52, -3.4], [24, 0.6], [61, 1.2], [33, 1.8], [2, 5.8]];
const demo = birds.flatMap((area, b) => years.map((year, y) => ({ year, area, value: Math.max(b === 5 && y < 2 ? 0 : 1, Math.round(grow[b][0] + grow[b][1] * y + wiggle(b * 20 + y, 180) * 7)), beta: b === 5 && y < 4 ? 'yes' : null })));

export default defineChart({
  id: 'S09',
  name: 'Field Notebook',
  family: 'story',
  kinds: ['heatmap', 'time'],
  description: 'A notebook spread of pebbles by year and kind, with numbered remarks and a strip of events.',
  card: { width: 1100, chartHeight: 470 },
  size: { w: 1040, h: 470, responsive: true },
  dataSchema: { tables: [
    { key: 'cells', label: 'Pebbles', minRows: 1, maxRows: 600, columns: [col('year', 'Column', 't', 'category'), col('area', 'Row', 't', 'category'), col('value', 'Value', 'n', 'size', { min: 0 }), col('beta', 'Provisional', 't', undefined, { required: false, help: 'Any text draws a dashed ring.' })] },
    { key: 'notes', label: 'Notes', minRows: 0, maxRows: 12, columns: [col('year', 'Column', 't', 'category'), col('area', 'Row', 't', 'category'), col('text', 'Note', 't', 'label'), col('side', 'Side', 't', undefined, { required: false, help: '“above” (as usual) or “below”: where the number sits on its pebble.' })] },
    { key: 'events', label: 'Events', minRows: 0, maxRows: 8, columns: [col('label', 'When', 't', 'label', { help: 'Matches a column name to sit under it.' }), col('text', 'Event', 't', 'label')] },
  ] },
  defaultData: {
    cells: demo,
    notes: [{ year: '2020', area: 'Avocet', text: 'First pair ever seen on the marsh. Two chicks, both fledged.', side: null }, { year: '2023', area: 'Lapwing', text: 'Numbers halve after the dry spring.', side: null }, { year: '2026', area: 'Dunlin', text: 'Best winter since counting began.', side: 'below' }],
    events: [{ label: '2019', text: 'Cattle fenced out' }, { label: '2021', text: 'Sluice repaired' }, { label: '2023', text: 'Drought' }, { label: '2025', text: 'New hide opens' }],
  },
  text: { title: 'Nine winters on the marsh', subtitle: 'Birds counted on the first Sunday of each year. Dashed rings are unconfirmed.', source: 'Sample data' },
  fields: [
    num('rowPitch', 'Row spacing', 8, 100, 1, 64, { section: 'Page', unit: 'px' }),
    num('colPitch', 'Column spacing', 8, 140, 1, 82, { section: 'Page', unit: 'px' }),
    num('ledgerGap', 'Ruled line spacing', 0, 60, 1, 16, { section: 'Page', unit: 'px', help: '0 removes the ruled lines.' }),
    num('noteColumn', 'Notes column width', 0, 320, 1, 210, { section: 'Page', unit: 'px' }),
    num('jitter', 'Pebble wander', 0, 40, 1, 5, { section: 'Pebbles', unit: 'px' }),
    num('bubbleScale', 'Pebble size', 0.1, 3, 0.05, 1, { section: 'Pebbles', unit: '×' }),
    num('coreSize', 'Core size', 0, 1, 0.05, 0.42, { section: 'Pebbles' }),
    flag('wobble', 'Hand-drawn edges', true, { section: 'Pebbles' }),
    num('colourBand', 'Colour shade step', 0, 1e9, 1, 0, { section: 'Pebbles', help: 'One shade darker for every so many. 0 gives each row its own colour.' }),
    num('topLabels', 'Biggest pebbles labelled', 0, 60, 1, 6, { section: 'Labels' }),
    num('labelAngle', 'Column label angle', -90, 90, 1, 0, { section: 'Labels', unit: '°' }),
    words('eventsTitle', 'Events heading', 'Meanwhile', { section: 'Wording' }),
    words('unit', 'Value unit (tooltips)', 'birds', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, grid: true },
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const cells = (ctx.data.cells ?? []).map((r) => ({ c: String(r.year), r: String(r.area), v: N(r.value), open: !!String(r.beta ?? '').trim() })), notes = (ctx.data.notes ?? []).map((r) => ({ c: String(r.year), r: String(r.area), t: String(r.text), low: /^(below|low|under|down)/i.test(String(r.side ?? '').trim()) })), events = (ctx.data.events ?? []).map((r) => ({ c: String(r.label), t: String(r.text) }));
    const C = uniq(cells.map((k) => k.c)), R = uniq(cells.map((k) => k.r)), names = ctx.bool('categoryLabels'), side = names ? widest(ctx, R, 13, 600, ctx.w * 0.2) + 18 : 0, right = notes.length ? Math.min(ctx.num('noteColumn'), ctx.w * 0.3) + 24 : 0, tilt = ctx.num('labelAngle');
    const box = area(side, names ? (tilt ? 44 : ctx.fs(12) + 14) : 4, ctx.w - right, ctx.h - (events.length ? 74 : 4)), SX = slots(C.length, ctx.num('colPitch'), box.w), SY = slots(R.length, ctx.num('rowPitch'), box.h), X = (j: number) => box.x + SX.at(j), Y = (i: number) => box.y + SY.at(i);
    const x0 = X(0) - SX.step / 2, x1 = X(C.length - 1) + SX.step / 2, y0 = Y(0) - SY.step / 2, y1 = Y(R.length - 1) + SY.step / 2;
    const rule = ctx.num('ledgerGap');
    if (ctx.bool('showGrid') && rule > 2) for (let y = y0, k = 0; y <= y1 + 0.5; y += rule, k++) el(ctx.root, 'line', { x1: x0, x2: x1, y1: y, y2: y, stroke: ctx.c.grid, 'stroke-width': 1 }, trace(k * 0.02, 0.6));
    if (names) {
      C.forEach((c, j) => label(ctx, ctx.root, X(j), y0 - 10, clip(ctx, c, tilt ? 90 : SX.step - 4, tilt ? 12 : snug(ctx, C, SX.step - 4, 12, 600), 600), { size: tilt ? 12 : snug(ctx, C, SX.step - 4, 12, 600), weight: 600, fill: ctx.c.ink, at: tilt < 0 ? 'start' : tilt > 0 ? 'end' : 'middle', turn: tilt || undefined }));
      R.forEach((r, i) => label(ctx, ctx.root, x0 - 14, Y(i), clip(ctx, r, side - 14, 13, 600), { size: 13, weight: 600, fill: ctx.c.ink, at: 'end', v: 'mid' }));
    }
    const max = peak(cells.map((k) => k.v), 1e-9), full = Math.min(SX.step, SY.step) * 0.56 * ctx.num('bubbleScale'), top = [...cells].sort((a, b) => b.v - a.v).slice(0, Math.round(ctx.num('topLabels'))), spot = new Map<string, { x: number; y: number; r: number }>();
    cells.forEach((k, n) => {
      const i = R.indexOf(k.r), j = C.indexOf(k.c), rad = Math.max(1.5, full * Math.sqrt(k.v / max)), x = X(j) + ctx.num('jitter') * wiggle(n, 2), y = Y(i) + ctx.num('jitter') * 0.6 * wiggle(n, 3), band = ctx.num('colourBand'), color = band > 0 ? shade(ctx, Math.min(5, 1 + Math.floor(k.v / band)), 6) : ctx.spot ? ctx.c.series[1] : ctx.c.series[i % 6], d = j * 0.07 + i * 0.03;
      spot.set(`${k.c}|${k.r}`, { x, y, r: rad });
      if (k.v <= 0) {
        el(ctx.root, 'path', { d: `M${x - 3} ${y}H${x + 3}`, stroke: ctx.c.rule, 'stroke-width': ctx.sw(1.2) }, fade(d));
        return;
      }
      const g = live(el(ctx.root, 'g'), `r${i}`, `${k.r}, ${k.c}: ${ctx.fmt(k.v)} ${ctx.str('unit')}${k.open ? '\nProvisional' : ''}`), shape = (r: number, s: number) => (ctx.bool('wobble') ? { d: pebble(x, y, r, s) } : { d: `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z` });
      el(g, 'path', { ...shape(rad, n + 1), fill: k.open ? ctx.c.card : color, 'fill-opacity': k.open ? undefined : 0.3, stroke: color, 'stroke-width': ctx.sw(1.1), 'stroke-dasharray': k.open ? '3 3' : undefined }, pop(d, 0.5, x, y));
      if (ctx.num('coreSize') > 0) el(g, 'path', { ...shape(rad * ctx.num('coreSize'), n + 500), fill: ctx.spot && k === top[0] ? ctx.c.accent : color }, pop(d + 0.15, 0.4, x, y));
      if (ctx.bool('dataLabels') && top.includes(k)) label(ctx, g, x, y, ctx.fmt(k.v), { size: Math.min(12, rad * 0.62), weight: 700, fill: ctx.num('coreSize') > 0.3 ? onFill(ctx, ctx.spot && k === top[0] ? ctx.c.accent : color) : ctx.c.ink, at: 'middle', v: 'mid', enter: fade(d + 0.4) });
    });
    // remarks: a numbered flag on the pebble, the text in the margin
    let ny = y0 + 4;
    notes.forEach((n, i) => {
      const p = spot.get(`${n.c}|${n.r}`), flagAt = (x: number, y: number) => {
        el(ctx.root, 'circle', { cx: x, cy: y, r: 8.5, fill: ctx.c.ink, stroke: ctx.c.card, 'stroke-width': 1.5 }, pop(0.9 + i * 0.15));
        label(ctx, ctx.root, x, y, i + 1, { size: 10.5, weight: 700, fill: ctx.c.card, at: 'middle', v: 'mid', enter: fade(1 + i * 0.15) });
      };
      if (p) flagAt(p.x + p.r * 0.72 + 3, p.y + (n.low ? 1 : -1) * (p.r * 0.72 + 3));
      const x = ctx.w - right + 24, lines = wrap(n.t, right - 48, ctx.fs(12.5), 400);
      flagAt(x + 9, ny + 9);
      label(ctx, ctx.root, x + 26, ny + 9, `${n.r}, ${n.c}`, { size: 12, weight: 600, fill: ctx.c.ink, v: 'mid', enter: settle(0.9 + i * 0.15, 0, 10) });
      lines.forEach((t, k) => label(ctx, ctx.root, x + 26, ny + 9 + ctx.fs(12.5) * 1.42 * (k + 1), t, { size: 12.5, weight: 400, v: 'mid', enter: settle(0.95 + i * 0.15, 0, 10) }));
      ny += ctx.fs(12.5) * 1.42 * (lines.length + 1) + 18;
    });
    if (!events.length) return;
    const ey = ctx.h - 40;
    if (names) label(ctx, ctx.root, x0 - 14, ey, clip(ctx, ctx.str('eventsTitle'), side - 14, 12), { size: 12, italic: true, at: 'end', v: 'mid' });
    el(ctx.root, 'line', { x1: x0, x2: x1, y1: ey, y2: ey, stroke: ctx.c.ink, 'stroke-width': ctx.sw(1) }, trace(0.5, 0.8));
    const spots = events.map((e, i) => (C.includes(e.c) ? X(C.indexOf(e.c)) : x0 + ((i + 0.5) / events.length) * (x1 - x0))), words1 = events.map((e) => (C.includes(e.c) ? e.t : `${e.c}: ${e.t}`)), ends = words1.map((t) => textWidth(ctx, t, 11.5) / 2), crowded = spots.some((x, i) => i > 0 && x - spots[i - 1] < ends[i] + ends[i - 1] + 4);
    events.forEach((e, i) => {
      const j = C.indexOf(e.c), x = j >= 0 ? X(j) : x0 + ((i + 0.5) / events.length) * (x1 - x0), up = i % 2 === 1 && crowded;
      el(ctx.root, 'path', { d: `M${x} ${ey - 5}V${ey + 5}`, stroke: ctx.c.ink, 'stroke-width': ctx.sw(1.6), 'stroke-linecap': 'round' }, pop(0.7 + i * 0.08));
      label(ctx, ctx.root, x, up ? ey - 12 : ey + 21, j >= 0 ? e.t : `${e.c}: ${e.t}`, { size: 11.5, at: 'middle', enter: settle(0.75 + i * 0.08, up ? -5 : 5) });
    });
  },
});
