import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { area, clip, col, el, fade, flag, label, legend, live, N, num, onFill, pop, settle, shade, snug, uniq, words } from '../shared/kit';

const kit = ['Tent', 'Stove', 'Hammock', 'Map', 'Lantern', 'Axe', 'Kettle', 'Radio', 'Rope'];
const demo = kit.flatMap((row, i) => kit.map((column, j) => ({ row, column, i, j }))).filter((p) => p.i < p.j).map(({ row, column, i, j }) => ({ row, column, value: i === 1 && j === 6 ? 71 : Math.round(8 + 46 * Math.exp(-(j - i - 1) / 2.6) * (0.55 + noise(i * 11 + j, 210) * 0.7)) }));

export default defineChart({
  id: 'S16',
  name: 'Pair Pyramid',
  family: 'story',
  kinds: ['heatmap'],
  description: 'Every pair meets once: follow two names up their diagonals to the diamond where they cross.',
  card: { width: 780, chartHeight: 420 },
  size: { w: 720, h: 420, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 900, columns: [col('row', 'Row', 't', 'category'), col('column', 'Column', 't', 'category'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo },
  text: { title: 'Nobody borrows a stove without a kettle', subtitle: 'How often two things leave the gear library together', source: 'Sample data' },
  fields: [
    flag('symmetric', 'Pairs read the same both ways', true, { section: 'Pairs', help: 'Off: the reverse direction is drawn as a second pyramid underneath.' }),
    flag('markDiagonal', 'Dots above the names', true, { section: 'Pairs' }),
    flag('boxStrongest', 'Frame the strongest pair', true, { section: 'Pairs' }),
    num('break1', 'Second shade above', -1e9, 1e9, 1, 12, { section: 'Shades' }),
    num('break2', 'Third shade above', -1e9, 1e9, 1, 22, { section: 'Shades' }),
    num('break3', 'Fourth shade above', -1e9, 1e9, 1, 34, { section: 'Shades' }),
    num('break4', 'Darkest shade above', -1e9, 1e9, 1, 46, { section: 'Shades' }),
    num('cell', 'Diamond size', 4, 120, 1, 80, { section: 'Diamonds', unit: 'px' }),
    num('cellGap', 'Gap between diamonds', 0, 20, 0.5, 3, { section: 'Diamonds', unit: 'px' }),
    num('cellRadius', 'Corner rounding', 0, 30, 1, 6, { section: 'Diamonds', unit: 'px' }),
    flag('autoFit', 'Shrink to fit more names', true, { section: 'Diamonds' }),
    words('legendTitle', 'Legend title', 'Loans together', { section: 'Wording' }),
    words('valueSuffix', 'Value suffix', '%', { section: 'Wording' }),
    words('measure', 'Tooltip ending', 'of loans', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, legend: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ a: String(r.row), b: String(r.column), v: N(r.value) })), K = uniq(rows.flatMap((r) => [r.a, r.b])), n = K.length, both = ctx.bool('symmetric'), B = [1, 2, 3, 4].map((k) => ctx.num(`break${k}`)).sort((a, b) => a - b), step = (v: number) => B.filter((b) => v > b).length, tone = (k: number) => shade(ctx, [0.4, 1.4, 2.6, ctx.spot ? 4 : 3.8, 5][k], 6), u = ctx.str('valueSuffix');
    const f = (v: number) => ctx.fmt(v), names = ['up to ' + f(B[0]), ...[0, 1, 2].map((k) => `${f(B[k])} to ${f(B[k + 1])}`), `over ${f(B[3])}`].map((t, k) => ({ text: k === 0 && ctx.str('legendTitle') ? `${ctx.str('legendTitle')}: ${t}${u}` : `${t}${u}`, fill: tone(k) }));
    const box0 = legend(ctx, area(0, 0, ctx.w, ctx.h), names, 'bottom'), band = ctx.bool('categoryLabels') ? ctx.fs(12) + 16 : 10, half = !both, box = area(box0.x, box0.y, box0.r, box0.b);
    // diamonds: width = distance between two neighbouring names
    const d = ctx.bool('autoFit') ? Math.min(ctx.num('cell'), box.w / n, (box.h - band) / (((n - 1) / 2 + 0.5) * (half ? 2 : 1) || 1)) : ctx.num('cell'), x0 = box.x + (box.w - d * (n - 1)) / 2, tall = ((n - 1) / 2 + 0.5) * d, y0 = half ? box.y + tall + band / 2 : box.y + Math.max(tall, (box.h - band + tall) / 2);
    const upY = y0 - (half ? band / 2 : 0), dnY = y0 + band / 2, at = new Map<string, number>();
    for (const r of rows) {
      const i = K.indexOf(r.a), j = K.indexOf(r.b);
      if (i === j) continue;
      const key = both ? `${Math.min(i, j)}|${Math.max(i, j)}` : `${i}|${j}`;
      at.set(key, Math.max(at.get(key) ?? -Infinity, r.v));
    }
    const best = [...at.entries()].reduce((a, b) => (b[1] > a[1] ? b : a), ['', -Infinity] as [string, number]), side = d / Math.SQRT2 - ctx.num('cellGap');
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (i === j || (both && i > j)) continue;
      const v = at.get(`${i}|${j}`), up = i < j, lo = Math.min(i, j), hi = Math.max(i, j), cx = x0 + ((lo + hi) / 2) * d, cy = up ? upY - ((hi - lo) / 2) * d : dnY + ((hi - lo) / 2) * d, fill = v === undefined ? ctx.c.wash : tone(step(v)), t = (hi - lo) * 0.07 + lo * 0.02;
      if (side <= 0) continue;
      const g = el(ctx.root, 'g', { 'data-cs-rel': `m${i} m${j} mp${i}-${j}` });
      live(g, `p${i}-${j}`, v === undefined ? `${K[i]} and ${K[j]}: no data` : `${K[i]} and ${K[j]}: ${f(v)}${u} ${ctx.str('measure')}`);
      el(g, 'rect', { x: cx - side / 2, y: cy - side / 2, width: side, height: side, rx: Math.min(ctx.num('cellRadius'), side / 2), fill, transform: `rotate(45 ${cx} ${cy})` }, pop(t, 0.4, cx, cy));
      if (v !== undefined && ctx.bool('dataLabels') && d > 24) label(ctx, g, cx, cy, f(v), { size: Math.min(13, d * 0.24), weight: `${i}|${j}` === best[0] ? 700 : 500, fill: onFill(ctx, fill), at: 'middle', v: 'mid', enter: fade(t + 0.2) });
      if (ctx.bool('boxStrongest') && `${i}|${j}` === best[0]) {
        const s = side + ctx.num('cellGap') * 2 + 1;
        el(g, 'rect', { x: cx - s / 2, y: cy - s / 2, width: s, height: s, rx: ctx.num('cellRadius') + 2, fill: 'none', stroke: ctx.c.accent, 'stroke-width': ctx.sw(1.8), transform: `rotate(45 ${cx} ${cy})` }, pop(1, 0.5, cx, cy));
      }
    }
    K.forEach((k, i) => {
      const x = x0 + i * d, y = half ? y0 : upY, g = live(el(ctx.root, 'g'), i, k);
      if (ctx.bool('markDiagonal') && !half) el(g, 'circle', { cx: x, cy: y - 1, r: 2.6, fill: ctx.c.ink }, pop(0.1 + i * 0.03));
      if (ctx.bool('categoryLabels')) label(ctx, g, x, half ? y : y + 10, clip(ctx, k, d - 4, snug(ctx, K, d - 4, 12.5, 600), 600), { size: snug(ctx, K, d - 4, 12.5, 600), weight: 600, fill: ctx.c.ink, at: 'middle', v: half ? 'mid' : 'top', enter: settle(0.1 + i * 0.03, 6) });
    });
  },
});
