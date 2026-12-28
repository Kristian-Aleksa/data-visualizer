import { mix } from '../../core/color';
import { defineChart } from '../../core/define';
import { area, clip, col, el, fade, hue, label, legend, live, N, onFill, rise, settle, shade, sum, uniq } from '../shared/kit';

const demo: [string, number[]][] = [['North plot', [46, 22, 18, 9]], ['Riverside', [18, 34, 12, 6]], ['Old wall', [21, 9, 26, 14]], ['Hilltop', [8, 12, 7, 16]]], kinds = ['Potatoes', 'Beans', 'Berries', 'Flowers'];
export default defineChart({
  id: 'E19', name: 'Garden Beds', family: 'essentials', kinds: ['part-to-whole', 'comparison'],
  description: 'A plan seen from above: wide beds are big groups, planted strips show their mix.',
  card: { width: 740, chartHeight: 370 }, size: { w: 680, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 120, columns: [col('group', 'Bed', 't', 'group'), col('part', 'Part', 't', 'category'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo.flatMap(([group, v]) => v.map((value, i) => ({ group, part: kinds[i], value }))) },
  text: { title: 'The biggest plot is mostly potatoes', subtitle: 'Square metres by plot and crop. Wider beds are bigger plots.', source: 'Sample data' },
  fields: [], supports: { categoryLabels: true, dataLabels: true, legend: true }, paletteNeeds: ['categorical'], interactions: ['tooltip', 'hover-highlight'], animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ g: String(r.group), p: String(r.part), v: N(r.value) })), G = uniq(rows.map((r) => r.g)), P = uniq(rows.map((r) => r.p)), tone = (i: number) => (ctx.spot ? (i === 0 ? ctx.c.accent : shade(ctx, 4 - i * 1.05, 6)) : hue(ctx, i)), box0 = legend(ctx, area(0, 0, ctx.w, ctx.h), P.map((t, i) => ({ text: t, fill: tone(i), key: `mp${i}` })), 'top', 12), box = area(box0.x, box0.y, box0.r, box0.b - 38), total = sum(rows.map((r) => r.v)) || 1, gap = 10, room = box.w - gap * (G.length - 1);
    let x = box.x;
    G.forEach((g, i) => {
      const own = rows.filter((r) => r.g === g), all = sum(own.map((r) => r.v)) || 1, w = (all / total) * room, tall = box.h - 3 * (own.length - 1);
      let y = box.b;
      own.forEach((r, k) => {
        const h = (r.v / all) * tall, c = tone(P.indexOf(r.p)), n = live(el(ctx.root, 'g', { 'data-cs-rel': `mp${P.indexOf(r.p)}` }), `p${P.indexOf(r.p)}`, `${g}, ${r.p}\n${ctx.fmt(r.v)} (${Math.round((r.v / all) * 100)}%)`), d = i * 0.1 + k * 0.08, light = mix(c, onFill(ctx, c), 0.24), top = y - h, kind = P.indexOf(r.p) % 4, e = rise(box.b, d, 0.7);
        if (h <= 0 || w <= 0) return;
        const bed = el(n, 'g', {}, e);
        el(bed, 'rect', { x, y: top, width: w, height: h, rx: Math.min(6, h / 2, w / 2), fill: c });
        // each crop is planted its own way: rows, furrows, tufts or bare
        if (kind === 0) for (let q = top + 9; q < y - 5; q += 9) el(bed, 'line', { x1: x + 8, x2: x + w - 8, y1: q, y2: q, stroke: light, 'stroke-width': 1.4, 'stroke-linecap': 'round', 'stroke-dasharray': '1 6' });
        if (kind === 1) for (let q = x + 9; q < x + w - 5; q += 9) el(bed, 'line', { x1: q, x2: q, y1: top + 6, y2: Math.max(top + 6, y - 6), stroke: light, 'stroke-width': 1.1, 'stroke-linecap': 'round' });
        if (kind === 2) for (let q = top + 10, z = 0; q < y - 6; q += 12, z++) for (let u = x + 10 + (z % 2) * 7; u < x + w - 6; u += 14) el(bed, 'circle', { cx: u, cy: q, r: 1.9, fill: light });
        const tx = `${Math.round((r.v / all) * 100)}%`;
        if (ctx.bool('dataLabels') && h > 30 && w > 44) {
          el(n, 'rect', { x: x + 8, y: top + 7, width: ctx.fs(13) * tx.length * 0.62 + 10, height: ctx.fs(13) + 7, rx: 4, fill: c }, fade(d + 0.5));
          label(ctx, n, x + 13, top + 11, tx, { size: 13, weight: 600, fill: onFill(ctx, c), v: 'top', enter: fade(d + 0.5) });
        }
        y = top - 3;
      });
      if (ctx.bool('categoryLabels')) label(ctx, ctx.root, x, box.b + 18, clip(ctx, g, w + gap - 4, 13, 600), { size: 13, weight: 600, fill: ctx.c.ink, enter: settle(i * 0.1) });
      if (ctx.bool('dataLabels')) label(ctx, ctx.root, x, box.b + 34, ctx.fmt(all), { size: 12, enter: settle(i * 0.1) });
      x += w + gap;
    });
  },
});
