import { mix } from '../../core/color';
import { defineChart } from '../../core/define';
import { onDial, ringSlice } from '../../core/geom';
import { clip, col, el, fade, hue, label, live, N, onFill, peak, pop, settle, shade, sum, uniq, words } from '../shared/kit';

const demo: Record<string, [string, number][]> = { Forest: [['Oak', 21], ['Beech', 14], ['Birch', 9]], Meadow: [['Clover', 12], ['Orchids', 5], ['Grasses', 16]], Water: [['Ponds', 8], ['Stream', 11]], Paths: [['Gravel', 6], ['Boardwalk', 4]] };
export default defineChart({
  id: 'E20', name: 'Tree Rings', family: 'essentials', kinds: ['hierarchy', 'part-to-whole'],
  description: 'Groups on the inside, their parts around them, thicker where the numbers are bigger.',
  card: { width: 700, chartHeight: 430 }, size: { w: 640, h: 430, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 80, columns: [col('group', 'Group', 't', 'group'), col('name', 'Part', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: Object.entries(demo).flatMap(([group, l]) => l.map(([name, value]) => ({ group, name, value }))) },
  text: { title: 'Forest covers two fifths of the reserve', subtitle: 'Hectares by habitat, then by what grows or flows there', source: 'Sample data' },
  fields: [words('unit', 'Unit', 'hectares', { section: 'Wording' })], supports: { categoryLabels: true, dataLabels: true }, paletteNeeds: ['categorical'], interactions: ['tooltip', 'hover-highlight'], animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ g: String(r.group), n: String(r.name), v: N(r.value) })), G = uniq(rows.map((r) => r.g)), total = sum(rows.map((r) => r.v)) || 1, big = peak(rows.map((r) => r.v), 1e-9), cx = ctx.w / 2, cy = ctx.h / 2, R = Math.min(ctx.h / 2 - 24, ctx.w / 2 - 96), core = R * 0.3, mid = R * 0.6, best = G.reduce((m, g) => (sum(rows.filter((r) => r.g === g).map((r) => r.v)) > sum(rows.filter((r) => r.g === m).map((r) => r.v)) ? g : m), G[0]);
    const outer = (v: number) => mid + (R - mid) * (0.3 + 0.7 * (v / big)), flat = G.flatMap((g) => rows.filter((r) => r.g === g));
    let a = 0;
    G.forEach((g, i) => {
      const own = rows.filter((r) => r.g === g), all = sum(own.map((r) => r.v)), c = ctx.spot ? (g === best ? ctx.c.accent : shade(ctx, 4 - i * 0.9, 6)) : hue(ctx, i), from = a, to = a + (all / total) * 360, node = live(el(ctx.root, 'g'), i, `${g}\n${ctx.fmt(all)} ${ctx.str('unit')}`), pad = 1.1;
      el(node, 'path', { d: ringSlice(cx, cy, core, mid - 4, from + pad, to - pad), fill: c, stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round' }, pop(i * 0.12, 0.6, cx, cy));
      const m = onDial(cx, cy, (core + mid) / 2, (from + to) / 2), arc = ((to - from) * Math.PI * (core + mid)) / 360;
      if (ctx.bool('categoryLabels') && arc > 40) {
        label(ctx, node, m.x, m.y - (ctx.bool('dataLabels') ? ctx.fs(5) : 0), clip(ctx, g, mid - core + 8, 12.5, 600), { size: 12.5, weight: 600, fill: onFill(ctx, c), at: 'middle', v: 'mid', enter: fade(0.5 + i * 0.1) });
        if (ctx.bool('dataLabels')) label(ctx, node, m.x, m.y + ctx.fs(9), `${Math.round((all / total) * 100)}%`, { size: 11.5, fill: onFill(ctx, c), at: 'middle', v: 'mid', enter: fade(0.5 + i * 0.1) });
      }
      own.forEach((r, k) => {
        const f = a, t = a + (r.v / total) * 360, out = outer(r.v), z = flat.indexOf(r), far = t - f > 28 ? out : Math.max(out, outer(flat[(z + 1) % flat.length].v), outer(flat[(z + flat.length - 1) % flat.length].v)), tone = mix(c, ctx.c.card, 0.18 + k * 0.17), d = 0.35 + i * 0.12 + k * 0.06, h = onDial(cx, cy, mid, (f + t) / 2), leaf = live(el(ctx.root, 'g', { 'data-cs-rel': `m${i} mx${i}-${k}` }), `x${i}-${k}`, `${g}: ${r.n}\n${ctx.fmt(r.v)} ${ctx.str('unit')}`), th = (out - mid) / 4;
        // growth rings: four thin bands, not one block
        for (let q = 0; q < 4; q++) el(leaf, 'path', { d: ringSlice(cx, cy, mid + q * th, mid + (q + 1) * th - 2, f + pad * 0.7, t - pad * 0.7), fill: tone, stroke: tone, 'stroke-width': 0.8, 'stroke-linejoin': 'round' }, pop(d + q * 0.07, 0.45, h.x, h.y));
        const p = onDial(cx, cy, far + 9, (f + t) / 2), right = Math.sin(((f + t) * Math.PI) / 360) >= 0;
        if (ctx.bool('categoryLabels') && far > out + 6) { const u = onDial(cx, cy, out + 4, (f + t) / 2), w = onDial(cx, cy, far + 5, (f + t) / 2); el(leaf, 'line', { x1: u.x, y1: u.y, x2: w.x, y2: w.y, stroke: ctx.c.rule, 'stroke-width': 1 }, fade(d + 0.3)); }
        if (ctx.bool('categoryLabels')) label(ctx, leaf, p.x, p.y, `${r.n} ${ctx.bool('dataLabels') ? ctx.fmt(r.v) : ''}`.trim(), { size: 12, fill: ctx.c.soft, at: Math.abs(Math.sin(((f + t) * Math.PI) / 360)) < 0.1 && far === out ? 'middle' : right ? 'start' : 'end', v: 'mid', enter: fade(d + 0.3) });
        a = t;
      });
    });
    label(ctx, ctx.root, cx, cy - 4, ctx.fmt(total), { size: 26, weight: 600, fill: ctx.c.ink, at: 'middle', v: 'mid', enter: settle(0.4) });
    label(ctx, ctx.root, cx, cy + ctx.fs(16), ctx.str('unit'), { size: 11.5, at: 'middle', v: 'mid', enter: settle(0.45) });
  },
});
