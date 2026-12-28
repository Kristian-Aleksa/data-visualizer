import { defineChart } from '../../core/define';
import { area, clip, col, el, fade, label, line, live, menu, N, num, pop, reach, settle, shade, slots, ticks, trace, uniq, widest } from '../shared/kit';

const demo: [string, number, string, string][] = [
  ['Town crier', 1998, 'start', 'yes'], ['Town crier', 2004, 'change', ''], ['Town crier', 2019, 'change', ''], ['Duck race', 1999, 'start', 'yes'], ['Duck race', 2012, 'change', ''], ['Duck race', 2023, 'change', ''], ['Beer tent', 2001, 'start', 'yes'], ['Beer tent', 2009, 'change', ''], ['Beer tent', 2018, 'change', ''], ['Raft regatta', 2002, 'start', ''], ['Raft regatta', 2008, 'change', ''],
  ['Lantern walk', 2005, 'start', 'yes'], ['Lantern walk', 2017, 'change', ''], ['Dog show', 2007, 'start', 'yes'], ['Dog show', 2014, 'change', ''], ['Dog show', 2020, 'change', ''], ['Pie contest', 2010, 'start', ''], ['Pie contest', 2015, 'change', ''], ['Silent disco', 2016, 'start', 'yes'], ['Silent disco', 2021, 'change', ''], ['Drone show', 2022, 'start', 'yes'],
];

export default defineChart({
  id: 'S11',
  name: 'Life Lines',
  family: 'story',
  kinds: ['time'],
  description: 'A lane per item across the years: when it began, changed, went quiet, and whether it lives on.',
  card: { width: 820, chartHeight: 370 },
  size: { w: 760, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 400, columns: [col('feature', 'Item', 't', 'label'), col('year', 'Year', 'n', 'date'), col('event', 'Event', 't', 'category', { help: '“start” for a beginning, anything else for a change.' }), col('alive', 'Alive today', 't', undefined, { required: false, help: '“yes” on any row of the item.' })] }] },
  defaultData: { rows: demo.map(([feature, year, event, alive]) => ({ feature, year, event, alive: alive || null })) },
  text: { title: 'What survives at the summer fair', subtitle: 'Solid dots mark a beginning, open dots a comeback. Arrows are still going.', source: 'Sample data' },
  fields: [
    num('today', 'Today (year)', 1900, 2200, 1, 2026, { section: 'Time' }),
    num('pxPerYear', 'Year spacing', 2, 80, 0.5, 80, { section: 'Time', unit: 'px', help: 'Shrinks to fit the card.' }),
    num('dormantAfter', 'Dashed after a gap of', 0, 50, 1, 9, { section: 'Time', unit: 'years' }),
    num('colPitch', 'Lane spacing', 6, 80, 1, 38, { section: 'Lanes', unit: 'px' }),
    num('laneWidth', 'Line width', 0.5, 20, 0.5, 7, { section: 'Lanes', unit: 'px' }),
    num('nodeRadius', 'Event dot size', 1, 14, 0.5, 7, { section: 'Lanes', unit: 'px' }),
    num('nameSize', 'Name size', 6, 24, 0.5, 13, { section: 'Lanes', unit: 'px' }),
    num('labelAngle', 'Year label angle', -90, 90, 1, 0, { section: 'Time', unit: '°' }),
    menu('highlight', 'Highlight', 'auto:As the palette does|recent:The most recently active|none:None', { section: 'Lanes' }),
  ],
  supports: { categoryLabels: true, grid: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ f: String(r.feature), y: N(r.year), start: /^(start|ship|launch|began|begin|new|f)/i.test(String(r.event)), alive: /^(y|t|1|alive)/i.test(String(r.alive ?? '')) })), F = uniq(rows.map((r) => r.f)), size = ctx.num('nameSize'), tilt = ctx.num('labelAngle'), names = ctx.bool('categoryLabels');
    const side = names ? widest(ctx, F, size, 600, ctx.w * 0.28) + 22 : 10, today = Math.max(ctx.num('today'), ...rows.map((r) => r.y)), first = Math.min(...rows.map((r) => r.y), today - 1), box = area(side, 0, ctx.w - 40, ctx.h - 26 - Math.abs(Math.sin((tilt * Math.PI) / 180)) * 18), k = Math.min(ctx.num('pxPerYear'), box.w / (today - first)), X = line(first, today, box.x, box.x + k * (today - first)), S = slots(F.length, ctx.num('colPitch'), box.h);
    if (ctx.bool('showGrid')) for (const y of ticks(first, today, Math.min(8, today - first))) if (Number.isInteger(y)) {
      el(ctx.root, 'line', { x1: X(y), x2: X(y), y1: box.y, y2: box.b, stroke: ctx.c.rule, 'stroke-width': 0.9, 'stroke-dasharray': '1 4', 'stroke-linecap': 'round' }, fade(0));
      label(ctx, ctx.root, X(y), box.b + 8, y, { size: 10.5, at: tilt < 0 ? 'end' : tilt > 0 ? 'start' : 'middle', v: 'top', fill: ctx.c.faint, turn: tilt || undefined });
    }
    const recent = F.reduce((m, f) => (Math.max(...rows.filter((r) => r.f === f).map((r) => r.y)) > Math.max(...rows.filter((r) => r.f === m).map((r) => r.y)) ? f : m), F[0]), hot = ctx.str('highlight') === 'recent' || (ctx.str('highlight') === 'auto' && ctx.spot) ? recent : null, w = Math.min(ctx.num('laneWidth'), S.step * 0.6), rad = Math.min(ctx.num('nodeRadius'), S.step * 0.42);
    F.forEach((f, i) => {
      const ev = rows.filter((r) => r.f === f).sort((a, b) => a.y - b.y), alive = ev.some((e) => e.alive), y = box.y + S.at(i), color = f === hot ? ctx.c.accent : alive ? (ctx.spot ? ctx.c.series[0] : shade(ctx, 4.2, 6)) : shade(ctx, 2, 6), d = i * 0.09, gap = ctx.num('dormantAfter');
      const g = live(el(ctx.root, 'g'), i, `${f}\n${ev.map((e) => `${e.y} ${e.start ? 'began' : 'changed'}`).join('\n')}\n${alive ? 'Still going' : `Last seen ${ev[ev.length - 1].y}`}`);
      const stops = [...ev.map((e) => e.y), ...(alive ? [today] : [])];
      for (let j = 0; j + 1 < stops.length; j++) {
        const quiet = gap > 0 && stops[j + 1] - stops[j] > gap, a = X(stops[j]), b = X(stops[j + 1]) - (alive && j === stops.length - 2 ? 2 : 0);
        if (quiet) el(g, 'line', { x1: a, x2: b, y1: y, y2: y, stroke: color, 'stroke-width': Math.max(1, w * 0.36), 'stroke-dasharray': `${w * 0.36} ${w * 1.1}`, 'stroke-linecap': 'round' }, trace(d + j * 0.25, 0.5));
        else el(g, 'line', { x1: a, x2: b, y1: y, y2: y, stroke: color, 'stroke-width': w, 'stroke-opacity': 0.42 }, reach(a, d + j * 0.25, 0.5));
      }
      if (alive) el(g, 'path', { d: `M${X(today) - 1} ${y - rad}L${X(today) + rad * 1.5} ${y}L${X(today) - 1} ${y + rad}Z`, fill: color, stroke: color, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, settle(d + 0.6, 0, -10));
      else el(g, 'line', { x1: X(ev[ev.length - 1].y) + rad + 6, x2: X(ev[ev.length - 1].y) + rad + 6, y1: y - rad * 0.8, y2: y + rad * 0.8, stroke: color, 'stroke-width': ctx.sw(2), 'stroke-linecap': 'round' }, pop(d + 0.6));
      ev.forEach((e, j) => el(g, 'circle', { cx: X(e.y), cy: y, r: e.start ? rad : rad * 0.82, fill: e.start ? color : ctx.c.card, stroke: e.start ? ctx.c.card : color, 'stroke-width': e.start ? 1.5 : ctx.sw(1.8) }, pop(d + j * 0.25)));
      if (names) label(ctx, g, 0, y, clip(ctx, f, side - 18, size, alive ? 600 : 400), { size, weight: alive ? 600 : 400, fill: alive ? ctx.c.ink : ctx.c.faint, v: 'mid' });
    });
  },
});
