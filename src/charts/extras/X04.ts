import { defineChart } from '../../core/define';
import { onDial } from '../../core/geom';
import { noise } from '../../core/rnd';
import type { Settings } from '../../core/types';
import { clip, col, el, hue, label, live, N, noted, num, pop, settle, words } from '../shared/kit';

const note = (s: Settings) => `Every sun has ${s.ticks} rays, one for each person asked; long rays said yes.`;

export default defineChart({
  id: 'X04',
  name: 'Little Suns',
  family: 'extras',
  kinds: ['part-to-whole', 'comparison'],
  description: 'Up to four suns side by side whose long rays count the people who said yes.',
  card: { width: 800, chartHeight: 310 },
  size: { w: 740, h: 310, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 4, columns: [col('label', 'Dial', 't', 'label'), col('value', 'Share', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Would come again', 91], ['Learned something', 64], ['Made a friend', 37]].map(([label, value]) => ({ label, value })) },
  text: { title: 'Three questions after the repair café', subtitle: 'Answers from a hundred people with a mended toaster under their arm', source: 'Sample data' },
  fields: [
    num('ticks', 'Rays per sun', 10, 360, 1, 100, { section: 'Rays' }),
    num('inkedLength', 'Long ray length', 1, 40, 0.5, 24, { section: 'Rays', unit: 'px' }),
    num('inkedJitter', 'Long ray variation', 0, 20, 0.5, 8, { section: 'Rays', unit: 'px' }),
    num('blankLength', 'Short ray length', 0, 20, 0.5, 2.5, { section: 'Rays', unit: 'px' }),
    num('blankJitter', 'Short ray variation', 0, 10, 0.5, 0, { section: 'Rays', unit: 'px' }),
    num('dotEvery', 'Dot every', 0, 50, 1, 25, { section: 'Rays', unit: 'rays' }),
    num('radius', 'Sun radius', 10, 120, 1, 66, { section: 'Suns', unit: 'px' }),
    num('spacing', 'Sun spacing', 50, 600, 1, 246, { section: 'Suns', unit: 'px' }),
    words('ofText', 'Under the number', 'in 100', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), rows = ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) })), n = Math.round(ctx.num('ticks')), names = ctx.bool('categoryLabels'), reachOut = ctx.num('inkedLength') + 10, under = names ? 34 : 0, room = (c: number) => Math.min(ctx.num('radius'), ctx.w / c / 2 - reachOut, nb.h / Math.ceil(rows.length / c) / 2 - under / 2 - reachOut), cols = Array.from({ length: rows.length }, (_, i) => rows.length - i).reduce((a, b) => (room(b) > room(a) * 1.2 ? b : a)), lines = Math.ceil(rows.length / cols), gap = Math.min(ctx.num('spacing'), ctx.w / cols), tall = Math.min(nb.h / lines, ctx.num('spacing') + under), R = Math.max(8, room(cols)), best = rows.reduce((m, r, i) => (r.v > rows[m].v ? i : m), 0), every = Math.round(ctx.num('dotEvery'));
    rows.forEach((r, i) => {
      const inRow = Math.min(cols, rows.length - Math.floor(i / cols) * cols), cx = ctx.w / 2 + ((i % cols) - (inRow - 1) / 2) * gap, cy = nb.h / 2 + (Math.floor(i / cols) - (lines - 1) / 2) * tall - under / 2, fill = ctx.spot ? (i === best ? ctx.c.accent : ctx.c.series[0]) : hue(ctx, i), g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)} ${ctx.str('ofText')}`), yes = Math.round(Math.max(0, Math.min(1, r.v / 100)) * n), half = (Math.PI * R) / n;
      for (let k = 0; k < n; k++) {
        const on = k < yes, a = ((k + 0.5) / n) * 360, long = Math.max(0, on ? ctx.num('inkedLength') - ctx.num('inkedJitter') * noise(k + i * 400, 71) : ctx.num('blankLength') - ctx.num('blankJitter') * noise(k + i * 400, 72)), d = i * 0.2 + (k / n) * 0.8;
        if (long <= 0) continue;
        const p = onDial(cx, cy, R, a), q = onDial(cx, cy, R + long, a), s = ((a - 90) * Math.PI) / 180, w = half * (on ? 0.72 : 0.5), sx = -Math.sin(s) * w, sy = Math.cos(s) * w, f = (v: number) => v.toFixed(2);
        // a ray: broad at the sun, pointed at the end
        if (on) el(g, 'path', { d: `M${f(p.x + sx)} ${f(p.y + sy)}L${f(q.x)} ${f(q.y)}L${f(p.x - sx)} ${f(p.y - sy)}Z`, fill, stroke: fill, 'stroke-width': 0.6, 'stroke-linejoin': 'round' }, pop(d, 0.4, p.x, p.y));
        else el(g, 'circle', { cx: (p.x + q.x) / 2, cy: (p.y + q.y) / 2, r: Math.max(0.4, long / 2), fill: ctx.c.rule }, pop(d, 0.3));
        if (every > 0 && (k + 1) % every === 0) {
          const o = onDial(cx, cy, R - 7, ((k + 1) / n) * 360);
          el(g, 'circle', { cx: o.x, cy: o.y, r: 1.8, fill: k + 1 <= yes ? fill : ctx.c.rule }, pop(d, 0.3));
        }
      }
      if (ctx.bool('dataLabels')) {
        label(ctx, g, cx, cy - (ctx.str('ofText') ? R * 0.1 : 0), ctx.fmt(r.v), { size: Math.min(40, R * 0.6), weight: 600, fill: ctx.c.ink, at: 'middle', v: 'mid', enter: settle(i * 0.2 + 0.4) });
        label(ctx, g, cx, cy + R * 0.4, ctx.str('ofText'), { size: Math.min(12.5, R * 0.2), at: 'middle', v: 'mid', enter: settle(i * 0.2 + 0.45) });
      }
      if (names) label(ctx, g, cx, Math.min(nb.b - 6, cy + R + reachOut + 14), clip(ctx, r.name, gap - 10, 14, 600), { size: 14, weight: 600, fill: ctx.c.ink, at: 'middle', enter: settle(i * 0.2 + 0.5, 6) });
    });
  },
});
