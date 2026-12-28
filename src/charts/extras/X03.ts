import { mix } from '../../core/color';
import { defineChart } from '../../core/define';
import type { Settings } from '../../core/types';
import { wrap } from '../../core/text/metrics';
import { apportion, area, col, el, fade, flag, label, legend, live, N, noted, num, onFill, pop, settle, shade, sum, trace, words } from '../shared/kit';

const note = (_: Settings) => 'A hundred faces for everyone who answered; the smile is the answer.';

export default defineChart({
  id: 'X03',
  name: 'Class Photo',
  family: 'extras',
  kinds: ['part-to-whole'],
  description: 'A hundred little portraits whose mouths and colours show how people feel.',
  card: { width: 860, chartHeight: 310 },
  size: { w: 800, h: 310, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 10, columns: [col('answer', 'Answer', 't', 'label'), col('people', 'People', 'n', 'value', { min: 0 }), col('mouth', 'Mouth curve', 'n', 'value', { required: false, help: '−1 is a deep frown, 0 is flat, 1 is a big smile. Empty: spread from smile to frown.' })] }] },
  defaultData: { rows: [['Delighted', 23, 1], ['Happy', 34, 0.55], ['Fine', 21, 0.05], ['Tired', 14, -0.4], ['Not for me', 8, -0.9]].map(([answer, people, mouth]) => ({ answer, people, mouth })) },
  text: { title: 'How was the first week of the choir?', subtitle: 'Asked on the way out of the hall', source: 'Sample data' },
  fields: [
    num('columns', 'Faces per row', 0, 60, 1, 0, { section: 'Faces', help: '0 picks the number that fills the card best.' }),
    num('cell', 'Face spacing', 8, 60, 1, 36, { section: 'Faces', unit: 'px' }),
    num('faceRadius', 'Face size', 2, 30, 0.5, 15, { section: 'Faces', unit: 'px' }),
    flag('eyebrows', 'Eyebrows on the last answer', true, { section: 'Faces' }),
    flag('showBracket', 'Bracket', true, { section: 'Bracket', help: 'Sums up the answers with a smile.' }),
    words('bracketText', 'Bracket words', 'went home smiling', { section: 'Bracket' }),
    words('legendSuffix', 'After the legend numbers', '%', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, legend: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), n = ctx.rows.length, rows = ctx.rows.map((r, i) => ({ name: String(r.answer), v: N(r.people), m: r.mouth === null || r.mouth === undefined || r.mouth === '' ? (n > 1 ? 1 - (2 * i) / (n - 1) : 0.6) : Math.max(-1, Math.min(1, N(r.mouth))) })), all = sum(rows.map((r) => r.v)) || 1, parts = apportion(rows.map((r) => r.v), 100);
    const tone = (i: number) => (ctx.spot && i === 0 ? ctx.c.accent : shade(ctx, 4.6 - (i / Math.max(1, n - 1)) * 3.9, 6)), box = legend(ctx, area(nb.x, nb.y, nb.r, nb.b), rows.map((r, i) => ({ text: ctx.bool('dataLabels') ? `${r.name} ${ctx.fmt(r.v)}${ctx.str('legendSuffix')}` : r.name, fill: tone(i), key: `m${i}` })), 'top', 12);
    const asked = Math.round(ctx.num('columns')), fit = (n: number) => Math.min((box.w - 118) / n, box.h / Math.ceil(100 / n)), per = asked >= 2 ? Math.min(100, asked) : [20, 25, 10, 5, 50].reduce((a, b) => (fit(b) > fit(a) * 1.05 ? b : a)), lines = Math.ceil(100 / per), smiling = rows.filter((r) => r.m > 0.2), cheer = sum(smiling.map((r) => r.v)) / all, bracket = ctx.bool('showBracket') && cheer > 0 && smiling.length < n, side = bracket ? 118 : 0, cell = Math.min(ctx.num('cell'), (box.w - side) / per, box.h / lines), rad = Math.min(ctx.num('faceRadius'), cell * 0.49), x0 = box.x + (box.w - side - cell * per) / 2, y0 = box.y + (box.h - cell * lines) / 2;
    let k = 0;
    rows.forEach((r, i) => {
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)}${ctx.str('legendSuffix')}`), fill = tone(i), pen = onFill(ctx, fill), thick = Math.max(0.8, rad * 0.13);
      for (let j = 0; j < parts[i]; j++, k++) {
        const x = x0 + ((k % per) + 0.5) * cell, y = y0 + (Math.floor(k / per) + 0.5) * cell, f = el(g, 'g', {}, pop((k % per) * 0.02 + Math.floor(k / per) * 0.08, 0.45, x, y)), wide = rad * 0.42, sag = r.m * rad * 0.42, my = y + rad * 0.36 - sag * 0.35;
        el(f, 'rect', { x: x - rad, y: y - rad, width: rad * 2, height: rad * 2, rx: rad * 0.72, fill });
        // eyes narrow a little the wider the smile
        for (const s of [-1, 1]) {
          el(f, 'ellipse', { cx: x + s * rad * 0.36, cy: y - rad * 0.2, rx: rad * 0.1, ry: rad * (0.16 - Math.max(0, r.m) * 0.05), fill: pen });
          if (ctx.bool('eyebrows') && i === n - 1 && n > 1) el(f, 'path', { d: `M${x + s * rad * 0.56} ${y - rad * 0.58}L${x + s * rad * 0.18} ${y - rad * 0.44}`, stroke: pen, 'stroke-width': thick, 'stroke-linecap': 'round' });
        }
        el(f, 'path', { d: `M${x - wide} ${my}Q${x} ${my + sag * 2} ${x + wide} ${my}`, fill: r.m > 0.8 ? pen : 'none', stroke: pen, 'stroke-width': thick, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      }
    });
    if (!bracket) return;
    const last = rows.reduce((m, r, i) => (r.m > 0.2 ? i : m), 0), until = Math.max(1, Math.ceil(sum(parts.slice(0, last + 1)) / per)), bx = x0 + per * cell + 10, top = y0 + 3, end = y0 + until * cell - 3, mid = (top + end) / 2, text = wrap(ctx.str('bracketText'), side - 26, ctx.fs(12), 500);
    el(ctx.root, 'path', { d: `M${bx} ${top}q7 0 7 7V${mid - 7}q0 7 7 7q-7 0 -7 7V${end - 7}q0 7 -7 7`, fill: 'none', stroke: mix(ctx.c.ink, ctx.c.card, 0.3), 'stroke-width': ctx.sw(1.4), 'stroke-linecap': 'round' }, trace(0.7, 0.6));
    label(ctx, ctx.root, bx + 20, mid - (text.length * ctx.fs(12) * 1.3) / 2 + 2, `${Math.round(cheer * 100)}%`, { size: 22, weight: 600, fill: ctx.c.ink, v: 'mid', enter: settle(0.9, 0, -8) });
    text.forEach((t, j) => label(ctx, ctx.root, bx + 20, mid - (text.length * ctx.fs(12) * 1.3) / 2 + ctx.fs(20) + j * ctx.fs(12) * 1.3, t, { size: 12, v: 'mid', enter: fade(1) }));
  },
});
