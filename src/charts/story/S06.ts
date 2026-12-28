import { defineChart } from '../../core/define';
import { onDial } from '../../core/geom';
import { noise } from '../../core/rnd';
import { col, el, fade, label, live, N, num, pop, settle, shade, trace, words } from '../shared/kit';

const demo: [string, number, number | null, number | null][] = [['Main island', 120, 44, 54], ['North skerry', 34, 15, 28], ['The Holm', 26, 74, 22], ['Little Holm', 12, 88, 40], ['Seal rock', 18, 71, 80], ['Lighthouse', 7, 12, 78], ['Far reef', 21, 92, 76]];

export default defineChart({
  id: 'S06',
  name: 'Archipelago',
  family: 'story',
  kinds: ['network'],
  description: 'Groups as islands of dots inside shorelines, with ferry routes back to the biggest one.',
  card: { width: 1000, chartHeight: 400 },
  size: { w: 940, h: 400, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 40, columns: [col('name', 'Island', 't', 'label'), col('members', 'Members', 'n', 'value', { min: 0 }), col('x', 'X', 'n', 'x', { required: false, help: '0 to 100 across the card. Empty = placed for you.' }), col('y', 'Y', 'n', 'y', { required: false, help: '0 to 100 down the card.' })] }] },
  defaultData: { rows: demo.map(([name, members, x, y]) => ({ name, members, x, y })) },
  text: { title: 'Where the islanders live', subtitle: 'One dot per household; dotted lines are ferry routes', source: 'Sample data' },
  fields: [
    num('memberDot', 'Dot size', 0.3, 10, 0.1, 3, { section: 'Dots', unit: 'px' }),
    num('memberDotJitter', 'Dot size variation', 0, 8, 0.1, 0, { section: 'Dots', unit: 'px' }),
    num('spokeMin', 'Dot spacing', 1, 20, 0.1, 5, { section: 'Dots', unit: 'px' }),
    num('spokeJitter', 'Dot wander', 0, 20, 0.5, 2, { section: 'Dots', unit: 'px' }),
    num('coreDot', 'Harbour size', 0, 20, 0.5, 6, { section: 'Dots', unit: 'px' }),
    num('coreOpacity', 'Dot opacity', 0, 1, 0.05, 1, { section: 'Dots' }),
    num('islandMin', 'Shore distance', 0, 40, 1, 9, { section: 'Shorelines', unit: 'px' }),
    num('islandJitter', 'Shore lines', 0, 6, 1, 3, { section: 'Shorelines' }),
    num('coreLabelGap', 'Main label nudge', -200, 200, 1, 0, { section: 'Labels', unit: 'px' }),
    num('islandLabelGap', 'Other labels nudge', -100, 100, 1, 0, { section: 'Labels', unit: 'px' }),
    num('pathBow', 'Route bend', -150, 150, 1, 34, { section: 'Routes', unit: 'px' }),
    words('memberWord', 'One dot is a…', 'household', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, grid: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r, i) => ({ name: String(r.name), n: Math.round(N(r.members)), x: r.x === null || r.x === '' || r.x === undefined ? null : N(r.x), y: r.y === null || r.y === '' || r.y === undefined ? null : N(r.y), i })), main = rows.reduce((a, b) => (b.n > a.n ? b : a)), lines = Math.round(ctx.num('islandJitter'));
    const free = rows.filter((r) => r !== main && (r.x === null || r.y === null));
    const at = (r: (typeof rows)[number]) => {
      if (r.x !== null && r.y !== null) return { x: (r.x / 100) * ctx.w, y: (r.y / 100) * ctx.h };
      if (r === main) return { x: ctx.w * 0.46, y: ctx.h * 0.5 };
      const a = (free.indexOf(r) / free.length) * 360 + 50, p = onDial(0, 0, 1, a);
      return { x: ctx.w * 0.46 + p.x * ctx.w * 0.38, y: ctx.h * 0.5 + p.y * ctx.h * 0.36 };
    };
    // the largest island may not outgrow the card
    const want = ctx.num('spokeMin') * 1.02, room = ctx.h * 0.36, gap = Math.min(want, room / Math.sqrt(Math.max(1, main.n))), radius = (n: number) => gap * Math.sqrt(Math.max(1, Math.min(n, 1500)));
    const shore = (cx: number, cy: number, r: number, seed: number) => {
      const pts = Array.from({ length: 14 }, (_, k) => onDial(cx, cy, r * (1 + 0.1 * Math.sin((k / 14) * Math.PI * 4 + seed) + 0.07 * (noise(k + seed * 17, 21) - 0.5)), (k / 14) * 360)), mid = (k: number) => ({ x: (pts[k % 14].x + pts[(k + 1) % 14].x) / 2, y: (pts[k % 14].y + pts[(k + 1) % 14].y) / 2 });
      return pts.reduce((d, p, k) => `${d}Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${mid(k).x.toFixed(1)} ${mid(k).y.toFixed(1)}`, `M${mid(13).x.toFixed(1)} ${mid(13).y.toFixed(1)}`) + 'Z';
    };
    const home = at(main);
    if (ctx.bool('showGrid')) rows.filter((r) => r !== main).forEach((r, k) => {
      const p = at(r), dx = p.x - home.x, dy = p.y - home.y, len = Math.hypot(dx, dy) || 1, b = ctx.num('pathBow') * (k % 2 ? -1 : 1), qx = (p.x + home.x) / 2 - (dy / len) * b, qy = (p.y + home.y) / 2 + (dx / len) * b;
      el(ctx.root, 'path', { d: `M${home.x} ${home.y}Q${qx} ${qy} ${p.x} ${p.y}`, fill: 'none', stroke: ctx.c.faint, 'stroke-width': ctx.sw(1.1), 'stroke-dasharray': '1 6', 'stroke-linecap': 'round', 'data-cs-rel': `m${main.i} m${r.i}` }, trace(0.5 + k * 0.08, 0.9));
    });
    rows.forEach((r, k) => {
      const p = at(r), rad = radius(r.n), isMain = r === main, color = isMain ? (ctx.spot ? ctx.c.accent : shade(ctx, 4.6, 6)) : shade(ctx, ctx.spot ? 3 : 3.2, 6), d = isMain ? 0 : 0.3 + k * 0.08, g = live(el(ctx.root, 'g'), r.i, `${r.name}: ${ctx.fmt(r.n)} ${r.n === 1 ? ctx.str('memberWord') : `${ctx.str('memberWord')}s`}`);
      for (let l = lines; l >= 1; l--) el(g, 'path', { d: shore(p.x, p.y, rad + ctx.num('islandMin') * l * (0.8 + l * 0.12), r.i + 1), fill: l === 1 ? ctx.c.card : 'none', stroke: shade(ctx, 2.2 - l * 0.45, 6), 'stroke-width': ctx.sw(1) }, pop(d + l * 0.07, 0.6, p.x, p.y));
      const count = Math.min(r.n, 1500);
      for (let j = 0; j < count; j++) {
        // sunflower packing keeps every dot the same distance from its neighbours
        const q = onDial(p.x, p.y, gap * Math.sqrt(j + 0.5), j * 137.508), w = ctx.num('spokeJitter') * 0.5;
        el(g, 'circle', { cx: q.x + (noise(j + r.i * 700, 22) - 0.5) * w, cy: q.y + (noise(j + r.i * 700, 23) - 0.5) * w, r: Math.max(0.3, Math.min(ctx.num('memberDot'), gap * 0.72) + ctx.num('memberDotJitter') * (noise(j, 24) - 0.5)), fill: color, 'fill-opacity': ctx.num('coreOpacity') }, pop(d + 0.1 + (j / count) * 0.6, 0.3));
      }
      if (ctx.num('coreDot') > 0) el(g, 'circle', { cx: p.x, cy: p.y, r: ctx.num('coreDot') * (isMain ? 1.2 : 0.8), fill: ctx.c.card, stroke: color, 'stroke-width': ctx.sw(1.8) }, pop(d + 0.5));
      if (!ctx.bool('categoryLabels')) return;
      const out = rad + ctx.num('islandMin') * lines * (0.8 + lines * 0.12) + 8, below = p.y + out + ctx.fs(30) < ctx.h, y = (below ? p.y + out + ctx.fs(9) : p.y - out - (ctx.bool('dataLabels') ? ctx.fs(16) : 0)) + (isMain ? ctx.num('coreLabelGap') : ctx.num('islandLabelGap'));
      label(ctx, g, p.x, y, r.name, { size: isMain ? 14 : 12, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 3, enter: settle(d + 0.5) });
      if (ctx.bool('dataLabels')) label(ctx, g, p.x, y + ctx.fs(isMain ? 16 : 14.5), ctx.fmt(r.n), { size: 12, at: 'middle', halo: 3, enter: fade(d + 0.6) });
    });
  },
});
