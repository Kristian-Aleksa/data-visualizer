import { defineChart } from '../../core/define';
import { onDial } from '../../core/geom';
import { noise } from '../../core/rnd';
import { clip, col, el, fade, flag, label, live, N, num, peak, pop, settle, shade, trace, words } from '../shared/kit';

const demo: [string, number, number][] = [['Tomatoes', 2, 88], ['Leeks', 5, 41], ['Beans', 9, 63], ['Chillies', 12, 35], ['Squash', 16, 70], ['Kale', 21, 52], ['Beetroot', 25, 29], ['Fennel', 31, 18], ['Garlic', 38, 24], ['Peas', 43, 12]];

export default defineChart({
  id: 'S01',
  name: 'Rainbow Timeline',
  family: 'story',
  kinds: ['time', 'comparison'],
  description: 'Each item is an arc in a rainbow: it starts when the item began and runs to today.',
  card: { width: 760, chartHeight: 400 },
  size: { w: 700, h: 400, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 40, columns: [col('feature', 'Item', 't', 'label'), col('launch', 'Start week', 'n', 'x', { min: 0 }), col('mau', 'Size today', 'n', 'size', { min: 0 })] }] },
  defaultData: { rows: demo.map(([feature, launch, mau]) => ({ feature, launch, mau })) },
  text: { title: 'A year in the walled garden', subtitle: 'Arcs begin the week a bed was planted; bigger dots gave a bigger crop', source: 'Sample data' },
  fields: [
    flag('sortByLaunch', 'Earliest on the outside', true, { section: 'Time' }),
    num('weeks', 'Weeks shown', 1, 104, 1, 52, { section: 'Time', unit: 'weeks' }),
    num('guideEvery', 'Week guide every', 0, 52, 1, 13, { section: 'Time', unit: 'weeks' }),
    num('angleStart', 'Rainbow starts at', -180, 0, 1, -90, { section: 'Shape', unit: '°', help: '0° points straight up; −90° is flat on the left.' }),
    num('angleEnd', 'Rainbow ends at', 0, 180, 1, 90, { section: 'Shape', unit: '°' }),
    num('originX', 'Centre, across', 0, 100, 1, 50, { section: 'Shape', unit: '%' }),
    num('originY', 'Centre, down', 0, 120, 1, 86, { section: 'Shape', unit: '%' }),
    num('baseRadius', 'Innermost radius', 0, 300, 1, 74, { section: 'Shape', unit: 'px' }),
    num('radiusPerWeek', 'Distance between arcs', 2, 60, 1, 27, { section: 'Shape', unit: 'px' }),
    num('arcWidth', 'Arc width', 0, 12, 0.1, 2, { section: 'Shape', unit: 'px' }),
    num('dotScale', 'Start dot size per √value', 0, 5, 0.1, 1.15, { section: 'Dots', unit: 'px' }),
    num('weekDot', 'Week dot size', 0, 6, 0.1, 1.7, { section: 'Dots', unit: 'px' }),
    num('weekDotJitter', 'Week dot size variation', 0, 6, 0.1, 0, { section: 'Dots', unit: 'px' }),
    num('weekDotOpacity', 'Week dot opacity', 0, 1, 0.05, 0.9, { section: 'Dots' }),
    num('nameSize', 'Name size', 3, 20, 0.5, 11.5, { section: 'Names', unit: 'px' }),
    num('labelGap', 'Name distance', 0, 40, 1, 7, { section: 'Names', unit: 'px' }),
    words('unit', 'Size unit (tooltips)', 'kg', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, axes: true, grid: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    let rows = ctx.rows.map((r) => ({ name: String(r.feature), at: N(r.launch), v: N(r.mau) }));
    if (ctx.bool('sortByLaunch')) rows = [...rows].sort((a, b) => a.at - b.at);
    const weeks = ctx.num('weeks'), a0 = ctx.num('angleStart'), a1 = ctx.num('angleEnd'), A = (w: number) => a0 + (Math.min(w, weeks) / weeks) * (a1 - a0), cx = (ctx.w * ctx.num('originX')) / 100, low = (ctx.h * ctx.num('originY')) / 100, wide = Math.max(20, Math.min(cx, ctx.w - cx) - 56), cy = Math.max(low - Math.max(0, low - 16 - wide) / 2, 0);
    // arcs share the room between the innermost radius and the nearest edge
    const reach = Math.max(20, Math.min(cy - 16, wide)), base = Math.min(ctx.num('baseRadius'), reach * 0.8), gap = Math.min(ctx.num('radiusPerWeek'), (reach - base) / Math.max(1, rows.length - 1)), R = (i: number) => base + gap * (rows.length - 1 - i), rim = R(0) + 14;
    const every = ctx.num('guideEvery');
    if (every > 0 && (ctx.bool('showGrid') || ctx.bool('showAxes'))) for (let w = 0; w <= weeks; w += every) {
      const p = onDial(cx, cy, Math.max(0, base - 16), A(w)), q = onDial(cx, cy, rim, A(w)), t = onDial(cx, cy, rim + 6, A(w)), s = Math.sin((A(w) * Math.PI) / 180);
      if (ctx.bool('showGrid')) el(ctx.root, 'line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: ctx.c.rule, 'stroke-width': 0.9, 'stroke-dasharray': '1 4', 'stroke-linecap': 'round' }, fade(0));
      if (ctx.bool('showAxes')) label(ctx, ctx.root, t.x, t.y, w === 0 ? 'Week 0' : w === weeks ? 'Today' : w, { size: 10, fill: ctx.c.faint, at: s > 0.4 ? 'start' : s < -0.4 ? 'end' : 'middle', v: Math.abs(s) > 0.95 ? 'mid' : 'base' });
    }
    const most = peak(rows.map((r) => r.v), 1e-9);
    rows.forEach((r, i) => {
      const rad = R(i), from = A(r.at), to = a1, d = i * 0.07, hot = r.v === most, fill = hot ? ctx.c.accent : shade(ctx, 1.6 + (1 - i / Math.max(1, rows.length - 1)) * (ctx.spot ? 2.4 : 3.2), 6), age = Math.max(0, Math.round(weeks - r.at));
      const g = live(el(ctx.root, 'g'), i, `${r.name}\nStarted in week ${ctx.fmt(r.at)}, ${age} weeks ago\n${ctx.fmt(r.v)} ${ctx.str('unit')}`), p = onDial(cx, cy, rad, from), q = onDial(cx, cy, rad, to);
      if (r.at > weeks) return;
      if (to - from > 0.1) el(g, 'path', { d: `M${p.x} ${p.y}A${rad} ${rad} 0 ${to - from > 180 ? 1 : 0} 1 ${q.x} ${q.y}`, fill: 'none', stroke: fill, 'stroke-width': ctx.num('arcWidth') ? ctx.sw(ctx.num('arcWidth')) : 0, 'stroke-opacity': 0.45, 'stroke-linecap': 'round' }, trace(d, 0.9));
      if (ctx.num('weekDot') > 0) for (let w = Math.ceil(r.at + 1); w <= weeks; w++) {
        const k = onDial(cx, cy, rad, A(w));
        el(g, 'circle', { cx: k.x, cy: k.y, r: Math.max(0.2, Math.min(ctx.num('weekDot'), gap * 0.4) + ctx.num('weekDotJitter') * (noise(w + i * 200, 3) - 0.5)), fill, 'fill-opacity': ctx.num('weekDotOpacity') }, pop(d + 0.1 + ((w - r.at) / weeks) * 0.8, 0.25));
      }
      const big = Math.max(1.5, Math.min(gap * 0.62, Math.sqrt(r.v) * ctx.num('dotScale')));
      el(g, 'circle', { cx: p.x, cy: p.y, r: big, fill, stroke: ctx.c.card, 'stroke-width': 1.6 }, pop(d));
      if (ctx.bool('categoryLabels')) {
        // names sit just before the arc begins, following its tangent
        const size = Math.min(ctx.num('nameSize'), gap * 0.62), turn = from <= 0 ? from + 0 : from, off = big + ctx.num('labelGap');
        label(ctx, g, p.x - Math.cos((turn * Math.PI) / 180) * off, p.y - Math.sin((turn * Math.PI) / 180) * off, clip(ctx, r.name, 150, size, hot ? 600 : 500), { size, weight: hot ? 600 : 500, fill: hot ? ctx.c.ink : ctx.c.soft, at: 'end', v: 'mid', turn: Math.round(turn), halo: 3, enter: settle(d + 0.15, 6) });
      }
    });
  },
});
