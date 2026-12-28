import { defineChart } from '../../core/define';
import { area, col, el, fade, flag, floor, label, line, live, menu, N, noted, num, pop, rise, settle, textWidth, trace, wave, words } from '../shared/kit';

const big = 1e6;
const demo: [string, number, number][] = [['Harbour Loop', 6, 71], ['Old Mill', 9, 64], ['Fern Gully', 11, 88], ['Two Bridges', 14, 76], ['Quarry Rim', 17, 58], ['Lark Hill', 19, 81], ['Saltmarsh', 22, 69], ['Long Meadow', 25, 47], ['Pine Ridge', 28, 83], ['Lighthouse', 31, 92], ['Border Path', 36, 55], ['High Fell', 41, 78]];

export default defineChart({
  id: 'E08',
  name: 'Drop-line Scatter',
  family: 'essentials',
  kinds: ['scatter'],
  description: 'A scatter whose points stand on stems over a ruled floor, with the standouts called out.',
  card: { width: 640, chartHeight: 330 },
  size: { w: 580, h: 330, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 60, columns: [col('label', 'Label', 't', 'label'), col('x', 'X (across)', 'n', 'x'), col('y', 'Y (height)', 'n', 'y')] }] },
  defaultData: { rows: demo.map(([label, x, y]) => ({ label, x, y })) },
  text: { title: 'Longer walks are not better walks', subtitle: 'Twelve trails by length and visitor rating out of 100', source: 'Sample data' },
  fields: [
    num('xMin', 'X from', -big, big, 1, 0, { section: 'Axes' }),
    num('xMax', 'X to', -big, big, 1, 45, { section: 'Axes' }),
    num('yMin', 'Y floor', -big, big, 1, 40, { section: 'Axes' }),
    num('yMax', 'Y top', -big, big, 1, 100, { section: 'Axes' }),
    flag('autoRange', 'Widen the axes to fit the data', true, { section: 'Axes' }),
    words('xLow', 'Left end label', '0 km', { section: 'Axes' }),
    words('xHigh', 'Right end label', '45 km', { section: 'Axes' }),
    words('yWord', 'Up-axis label', 'Better rated', { section: 'Axes' }),
    words('xName', 'X name (tooltips)', 'Length', { section: 'Axes' }),
    words('yName', 'Y name (tooltips)', 'Rating', { section: 'Axes' }),
    num('floorTicks', 'Floor ticks', 0, 100, 1, 45, { section: 'Floor' }),
    num('majorEvery', 'Long tick every', 1, 20, 1, 5, { section: 'Floor', unit: 'ticks' }),
    num('dotRadius', 'Dot size', 0.5, 14, 0.1, 5, { section: 'Points', unit: 'px' }),
    num('heroRadius', 'Named dot size', 0.5, 18, 0.1, 7.5, { section: 'Points', unit: 'px' }),
    num('plumbWidth', 'Stem width', 0.1, 6, 0.1, 1.2, { section: 'Points', unit: 'px' }),
    menu('named', 'Name these points', 'both:Highest and lowest|high:Highest|low:Lowest|none:None', { section: 'Points' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: () => 'Read across along the floor and up along the stem.',
  paletteNeeds: ['highlight'],
  interactions: ['tooltip'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, 'Read across along the floor and up along the stem.');
    const rows = ctx.rows.map((r) => ({ name: String(r.label), x: N(r.x), y: N(r.y) }));
    let [x0, x1, y0, y1] = ['xMin', 'xMax', 'yMin', 'yMax'].map((k) => ctx.num(k));
    if (ctx.bool('autoRange')) {
      x0 = Math.min(x0, ...rows.map((r) => r.x)); x1 = Math.max(x1, ...rows.map((r) => r.x));
      y0 = Math.min(y0, ...rows.map((r) => r.y)); y1 = Math.max(y1, ...rows.map((r) => r.y));
    }
    const names = ctx.bool('categoryLabels');
    const box = area(names ? 24 : 6, ctx.fs(13) + ctx.num('heroRadius') + 10, ctx.w - 6, nb.b - (names ? ctx.fs(11) + 20 : 14));
    const X = line(x0, x1, box.x + 8, box.r - 8), Y = line(y0, y1, box.b, box.y);
    const every = Math.round(ctx.num('majorEvery')), n = Math.round(ctx.num('floorTicks'));
    for (let i = 0; i <= n && n; i++) {
      const x = box.x + 8 + (i / n) * (box.w - 16), long = i % every === 0;
      el(ctx.root, 'line', { x1: x, x2: x, y1: box.b, y2: box.b + (long ? 9 : 5), stroke: long ? ctx.c.ink : ctx.c.rule, 'stroke-width': ctx.sw(1) }, fade(wave(i, n, 0.5)));
    }
    floor(ctx, ctx.root, box.x, box.r, box.b);
    if (names) {
      label(ctx, ctx.root, box.x + 8, box.b + 14, ctx.str('xLow'), { size: 11, v: 'top', fill: ctx.c.faint });
      label(ctx, ctx.root, box.r - 8, box.b + 14, ctx.str('xHigh'), { size: 11, v: 'top', at: 'end', fill: ctx.c.faint });
      el(ctx.root, 'path', { d: `M12 ${box.b}V${box.y + 4}M8 ${box.y + 9}L12 ${box.y + 4}L16 ${box.y + 9}`, fill: 'none', stroke: ctx.c.rule, 'stroke-width': ctx.sw(1) }, trace(0.2, 0.7));
      label(ctx, ctx.root, 3, (box.y + box.b) / 2, ctx.str('yWord'), { size: 11, at: 'middle', turn: -90, fill: ctx.c.faint });
    }
    const hi = rows.reduce((a, b) => (b.y > a.y ? b : a)), lo = rows.reduce((a, b) => (b.y < a.y ? b : a)), mode = ctx.str('named');
    const called = [mode === 'both' || mode === 'high' ? hi : null, mode === 'both' || mode === 'low' ? lo : null].filter((r, i, a) => r && a.indexOf(r) === i);
    [...rows].sort((a, b) => Number(called.includes(a)) - Number(called.includes(b))).forEach((r, i) => {
      const hot = called.includes(r), x = X(r.x), y = Y(r.y), c = hot ? ctx.c.accent : ctx.spot ? ctx.c.series[1] : ctx.c.series[1];
      const g = live(el(ctx.root, 'g'), i, `${r.name}\n${ctx.str('xName')}: ${ctx.fmt(r.x)}\n${ctx.str('yName')}: ${ctx.fmt(r.y)}`);
      el(g, 'line', { x1: x, x2: x, y1: box.b, y2: y, stroke: c, 'stroke-width': ctx.sw(ctx.num('plumbWidth')), 'stroke-opacity': hot ? 0.9 : 0.55 }, rise(box.b, 0.2 + i * 0.05, 0.5));
      el(g, 'circle', { cx: x, cy: y, r: hot ? ctx.num('heroRadius') : ctx.num('dotRadius'), fill: c, stroke: ctx.c.card, 'stroke-width': 1.5 }, pop(0.45 + i * 0.05));
      if (hot && ctx.bool('dataLabels')) {
        const t = `${r.name}, ${ctx.fmt(r.y)}`, w = textWidth(ctx, t, 12.5, 600), at = x + w / 2 > ctx.w - 4 ? 'end' : x - w / 2 < 4 ? 'start' : 'middle';
        label(ctx, g, at === 'end' ? Math.min(ctx.w - 2, x + 10) : at === 'start' ? Math.max(2, x - 10) : x, y - ctx.num('heroRadius') - 8, t, { size: 12.5, weight: 600, fill: ctx.c.ink, at, halo: 3.5, enter: settle(0.8 + i * 0.05) });
      }
    });
  },
});
