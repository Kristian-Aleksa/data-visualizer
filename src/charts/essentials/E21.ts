import { defineChart } from '../../core/define';
import { area, col, el, fade, label, legend, line, live, N, peak, pop, reach, settle, shade, slots, sum, widest, words } from '../shared/kit';

export default defineChart({
  id: 'E21', name: 'Fir Tree', family: 'essentials', kinds: ['comparison', 'distribution'],
  description: 'Two groups grow out from one trunk, branch by branch, to compare their shape.',
  card: { width: 700, chartHeight: 420 }, size: { w: 640, h: 420, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 24, columns: [col('band', 'Branch', 't', 'category'), col('left', 'Left', 'n', 'value', { min: 0 }), col('right', 'Right', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['80 and up', 4, 9], ['70 to 79', 11, 19], ['60 to 69', 22, 31], ['50 to 59', 27, 38], ['40 to 49', 35, 42], ['30 to 39', 48, 45], ['20 to 29', 61, 52], ['Under 20', 57, 74]].map(([band, left, right]) => ({ band, left, right })) },
  text: { title: 'Weekends bring children and grandparents', subtitle: 'Visitors to the ice rink by age, on weekdays and at weekends', source: 'Sample data' },
  fields: [words('leftName', 'Left side', 'Weekdays', { section: 'Names' }), words('rightName', 'Right side', 'Weekends', { section: 'Names' }), words('unit', 'Unit', 'skaters', { section: 'Names' })], supports: { categoryLabels: true, dataLabels: true, legend: true }, paletteNeeds: ['categorical'], interactions: ['tooltip', 'hover-highlight'], animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ b: String(r.band), l: N(r.left), r: N(r.right) })), cl = ctx.spot ? ctx.c.series[1] : ctx.c.series[0], cr = ctx.spot ? ctx.c.accent : ctx.c.series[2], box = legend(ctx, area(0, 0, ctx.w, ctx.h), [{ text: ctx.str('leftName'), fill: cl, key: 'ml' }, { text: ctx.str('rightName'), fill: cr, key: 'mr' }], 'top', 12), trunk = widest(ctx, rows.map((r) => r.b), 12.5, 500, 130) + 22, cx = ctx.w / 2, S = slots(rows.length, 52, box.h - 34 - 18), max = peak(rows.flatMap((r) => [r.l, r.r]), 1e-9), W = line(0, max, 0, ctx.w / 2 - trunk / 2 - 34), h = S.step * 0.72, y0 = box.y + 18;
    const tl = sum(rows.map((r) => r.l)), tr = sum(rows.map((r) => r.r)), star = (x: number, y: number, R: number) => Array.from({ length: 10 }, (_, k) => { const a = (k * Math.PI) / 5 - Math.PI / 2, q = k % 2 ? R * 0.45 : R; return `${k ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('') + 'Z';
    // a branch: flat at the trunk, drooping to a point
    const branch = (dir: 1 | -1, w: number, y: number) => { const x = cx + (dir * trunk) / 2, t = Math.min(h * 0.6, w * 0.5); return `M${x} ${y - h / 2}H${(x + dir * (w - t)).toFixed(1)}Q${(x + dir * (w - t * 0.25)).toFixed(1)} ${(y - h * 0.32).toFixed(1)} ${(x + dir * w).toFixed(1)} ${(y + h / 2).toFixed(1)}H${x}Z`; };
    rows.forEach((r, i) => {
      const y = y0 + S.at(i), d = (rows.length - 1 - i) * 0.07;
      ([[-1, r.l, cl, 'l', ctx.str('leftName')], [1, r.r, cr, 'r', ctx.str('rightName')]] as const).forEach(([dir, v, c, key, who]) => {
        const g = live(el(ctx.root, 'g'), key, `${r.b}, ${who}\n${ctx.fmt(v)} ${ctx.str('unit')}`), w = W(v), x = cx + (dir * trunk) / 2;
        if (w > 1) el(g, 'path', { d: branch(dir, w, y), fill: c, stroke: c, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, reach(x, d, 0.6));
        if (ctx.bool('dataLabels')) label(ctx, g, x + dir * (w + 8), y + h * 0.12, ctx.fmt(v), { size: 12.5, weight: 600, fill: ctx.c.ink, at: dir > 0 ? 'start' : 'end', v: 'mid', enter: settle(d + 0.35) });
      });
      if (ctx.bool('categoryLabels')) label(ctx, ctx.root, cx, y, r.b, { size: 12.5, at: 'middle', v: 'mid', enter: fade(d) });
    });
    const foot = y0 + S.at(rows.length - 1) + S.step / 2;
    el(ctx.root, 'rect', { x: cx - 13, y: foot + 2, width: 26, height: Math.max(6, box.b - foot - 4), rx: 3, fill: shade(ctx, 1.6, 6) }, fade(0));
    el(ctx.root, 'path', { d: star(cx, box.y + 6, 10), fill: ctx.spot ? ctx.c.ink : ctx.c.series[1], stroke: ctx.c.card, 'stroke-width': 1 }, pop(rows.length * 0.07 + 0.3, 0.6));
    if (ctx.bool('dataLabels')) {
      label(ctx, ctx.root, cx - 24, box.b - 8, `${ctx.fmt(tl)} in all`, { size: 12, at: 'end' });
      label(ctx, ctx.root, cx + 24, box.b - 8, `${ctx.fmt(tr)} in all`, { size: 12 });
    }
  },
});
