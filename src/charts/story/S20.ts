import { mix } from '../../core/color';
import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { area, clip, col, el, fade, label, line, live, menu, N, num, peak, rise, shade, slots, smooth, settle, uniq, widest, type P } from '../shared/kit';

const ports: [string, number, number, number][] = [['Brest', 0, 1.35, 0.1], ['Ostend', 1.1, 0.9, 0], ['Bergen', 2.4, 0.62, -0.1], ['Cork', 0.5, 0.95, 0.05], ['Porto', 4.1, 0.8, 0], ['Hull', 3.2, 1.15, 0.08], ['Split', 5.2, 0.26, 0.02]];
export default defineChart({
  id: 'S20', name: 'Tide Table', family: 'story', kinds: ['lines', 'time', 'heatmap'],
  description: 'Many long lines folded into thin strips: the deeper the colour, the further from normal.',
  card: { width: 820, chartHeight: 380 }, size: { w: 760, h: 380, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 2, maxRows: 4000, columns: [col('name', 'Strip', 't', 'series'), col('x', 'Hour', 'n', 'x'), col('value', 'Value', 'n', 'value')] }] },
  defaultData: { rows: ports.flatMap(([name, ph, amp, base], k) => Array.from({ length: 73 }, (_, x) => ({ name, x, value: Math.round((base + amp * Math.sin((x / 12.42) * 2 * Math.PI + ph) * (1 + 0.35 * Math.sin(x / 26 + k)) + (noise(k * 90 + x, 81) - 0.5) * 0.12) * 100) / 100 }))) },
  text: { title: 'Three days of tides in seven harbours', subtitle: 'Metres above and below the usual level', source: 'Sample data' },
  fields: [num('bands', 'Folds', 1, 5, 1, 3, { section: 'Strips' }), menu('below', 'Below zero', 'flip:Mirrored upwards|hang:Hangs from the top', { section: 'Strips' })], supports: { categoryLabels: true, dataLabels: true, axes: true }, paletteNeeds: ['sequential', 'categorical'], interactions: ['tooltip', 'hover-highlight'], animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ n: String(r.name), x: N(r.x), v: N(r.value) })), names = uniq(rows.map((r) => r.n)), side = widest(ctx, names, 13, 600, ctx.w * 0.2) + 16, box = area(side, 0, ctx.w - 52, ctx.h - 48), S = slots(names.length, 54, box.h), xs = rows.map((r) => r.x), lo = Math.min(...xs), hi = Math.max(...xs), X = line(lo, hi, box.x, box.r), max = peak(rows.map((r) => Math.abs(r.v)), 1e-9), B = Math.round(ctx.num('bands')), unit = max / B, h = S.step - 5;
    const warm = ctx.spot ? ctx.c.accent : ctx.c.series[3], up = (k: number) => (ctx.spot ? shade(ctx, 1.2 + (k * 2.8) / Math.max(1, B - 1), 6) : shade(ctx, 1.4 + (k * 3.4) / Math.max(1, B - 1), 6)), down = (k: number) => mix(warm, ctx.c.card, B === 1 ? 0 : 0.62 - (k * 0.62) / (B - 1));
    names.forEach((n, i) => {
      const pts = rows.filter((r) => r.n === n).sort((a, b) => a.x - b.x), base = box.y + S.at(i) + h / 2, g = live(el(ctx.root, 'g'), i, `${n}\nHighest ${ctx.fmt(peak(pts.map((p) => p.v), -Infinity))}, lowest ${ctx.fmt(Math.min(...pts.map((p) => p.v)))}`), d = i * 0.08, hang = ctx.str('below') === 'hang';
      el(g, 'rect', { x: box.x, y: base - h, width: box.w, height: h, fill: ctx.c.wash, 'fill-opacity': 0.6 });
      // one line, cut into slices that are laid on top of each other
      for (const sign of [1, -1]) for (let k = 0; k < B; k++) {
        const flipped = sign < 0 && hang, fold = pts.map((p): P => { const v = Math.max(0, Math.min(1, (p.v * sign - k * unit) / unit)) * h; return [X(p.x), flipped ? base - h + v : base - v]; });
        if (!pts.some((p) => p.v * sign > k * unit)) continue;
        const y = flipped ? base - h : base;
        el(g, 'path', { d: `${smooth(fold)}L${X(pts[pts.length - 1].x)} ${y}L${X(pts[0].x)} ${y}Z`, fill: sign > 0 ? up(k) : down(k) }, rise(y, d + k * 0.18, 0.6));
      }
      if (ctx.bool('categoryLabels')) label(ctx, g, 0, base - h / 2, clip(ctx, n, side - 8, 13, 600), { size: 13, weight: 600, fill: ctx.c.ink, v: 'mid' });
      const last = pts[pts.length - 1];
      if (ctx.bool('dataLabels') && last) label(ctx, g, box.r + 10, base - h / 2, `${last.v > 0 ? '+' : ''}${ctx.fmt(last.v)}`, { size: 12.5, weight: 600, fill: ctx.c.soft, v: 'mid', enter: settle(d + 0.5) });
    });
    if (ctx.bool('showAxes')) for (let x = lo; x <= hi; x += 12) label(ctx, ctx.root, X(x), box.b + 10, x === lo ? 'Now' : `${x - lo} h`, { size: 11, fill: ctx.c.faint, at: x === lo ? 'start' : x + 12 > hi ? 'end' : 'middle', v: 'top' });
    // the key is the scale itself: colour steps with their limits
    const cell = Math.min(46, box.w / (2 * B + 2)), kx = box.x, ky = ctx.h - 11;
    for (let k = -B; k < B; k++) el(ctx.root, 'rect', { x: kx + (k + B) * cell, y: ky, width: cell - 2, height: 8, rx: 2, fill: k < 0 ? down(-k - 1) : up(k) }, fade(0.6 + (k + B) * 0.03));
    label(ctx, ctx.root, kx + 2 * B * cell + 8, ky + 4, `${ctx.fmt(-Math.round(max * 10) / 10)} to +${ctx.fmt(Math.round(max * 10) / 10)}`, { size: 11, v: 'mid', enter: fade(0.8) });
  },
});
