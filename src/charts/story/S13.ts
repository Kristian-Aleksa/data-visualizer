import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { area, clip, col, el, fade, label, link, live, menu, N, num, peak, reach, settle, shade, trace, words } from '../shared/kit';

export default defineChart({
  id: 'S13',
  name: 'Strand Funnel',
  family: 'story',
  kinds: ['flow', 'part-to-whole'],
  description: 'Stages stand side by side as stacks of strokes, with strands carrying on whoever stays.',
  card: { width: 800, chartHeight: 370 },
  size: { w: 740, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 12, columns: [col('stage', 'Stage', 't', 'label'), col('value', 'People', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Picked up a leaflet', 2600], ['Came to a taster', 1240], ['Joined a course', 610], ['Finished it', 430], ['Teach it now', 95]].map(([stage, value]) => ({ stage, value })) },
  text: { title: 'From leaflet to teacher', subtitle: 'How people move through the evening pottery school', source: 'Sample data' },
  fields: [
    num('perTick', 'People per stroke', 1, 1e6, 1, 40, { section: 'Stages' }),
    num('maxWidth', 'Tallest stack', 20, 100, 1, 100, { section: 'Stages', unit: '% of height' }),
    num('stagePitch', 'Stack width', 4, 120, 1, 44, { section: 'Stages', unit: 'px' }),
    num('tickWidth', 'Stroke thickness', 0.1, 8, 0.1, 2.6, { section: 'Stages', unit: 'px' }),
    num('tickJitter', 'Uneven ends', 0, 20, 0.5, 0, { section: 'Stages', unit: 'px' }),
    num('threads', 'Strands per gap', 0, 200, 1, 46, { section: 'Strands', help: 'At the first gap; later gaps thin out with the numbers.' }),
    num('threadOpacity', 'Strand opacity', 0, 1, 0.05, 0.5, { section: 'Strands' }),
    words('convertWord', 'Conversion caption', 'carry on', { section: 'Wording' }),
    menu('highlight', 'Highlight', 'auto:As the palette does|leak:The leakiest step|none:None', { section: 'Colour' }),
    words('unit', 'People are', 'people', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ name: String(r.stage), v: N(r.value) })), n = rows.length, max = peak(rows.map((r) => r.v), 1e-9), names = ctx.bool('categoryLabels'), nums = ctx.bool('dataLabels');
    const box = area(0, 6, ctx.w, ctx.h - (names ? ctx.fs(12) * 2.5 + 10 : 0) - (nums ? ctx.fs(20) + 8 : 0)), w = Math.min(ctx.num('stagePitch'), (ctx.w / n) * 0.7), gap = n > 1 ? (ctx.w - w * n) / (n - 1) : 0, X = (i: number) => (n > 1 ? i * (w + gap) : (ctx.w - w) / 2), mid = (box.y + box.b) / 2, H = (v: number) => (v / max) * box.h * (ctx.num('maxWidth') / 100);
    const kept = rows.map((r, i) => (i ? r.v / Math.max(1e-9, rows[i - 1].v) : 1)), worst = kept.reduce((m, k, i) => (i && k < kept[m] ? i : m), Math.min(1, n - 1)), mark = n > 1 && (ctx.str('highlight') === 'leak' || (ctx.str('highlight') === 'auto' && (ctx.spot || ctx.theme.boldLines))) ? worst : -1, tone = (i: number) => shade(ctx, (ctx.spot ? 1.4 : 1.8) + (i / Math.max(1, n - 1)) * (ctx.spot ? 2.4 : 2.8), 6);
    // strands: the lucky ones reach the next stack, the rest curl away and fade
    for (let i = 0; i + 1 < n; i++) {
      const count = Math.round(ctx.num('threads') * Math.max(0.12, rows[i].v / max)), go = kept[i + 1], h0 = H(rows[i].v), h1 = H(rows[i + 1].v), x0 = X(i) + w, x1 = X(i + 1);
      for (let k = 0; k < count; k++) {
        const share = (k + 0.5) / count, edge = Math.abs(share - 0.5) * 2, stays = edge <= go, y0 = mid + (share - 0.5) * h0, d = 0.35 + i * 0.25 + noise(k + i * 90, 41) * 0.3;
        if (stays) el(ctx.root, 'path', { d: link(x0 + 2, y0, x1 - 2, mid + ((share - 0.5) / Math.max(1e-6, go)) * h1, 0.5), fill: 'none', stroke: tone(i), 'stroke-width': ctx.sw(1), 'stroke-opacity': ctx.num('threadOpacity'), 'data-cs-rel': `m${i} m${i + 1}` }, trace(d, 0.6));
        else {
          const out = share < 0.5 ? -1 : 1, len = gap * (0.18 + 0.3 * noise(k + i * 90, 42));
          el(ctx.root, 'path', { d: `M${x0 + 2} ${y0}q${len * 0.6} 0 ${len} ${out * len * 0.45}`, fill: 'none', stroke: tone(i), 'stroke-width': ctx.sw(1), 'stroke-opacity': ctx.num('threadOpacity') * 0.55, 'stroke-linecap': 'round', 'data-cs-rel': `m${i}` }, trace(d, 0.4));
        }
      }
      if (nums) {
        const cx = (x0 + x1) / 2, hot = i + 1 === mark, t = `${Math.round(go * 100)}%`;
        label(ctx, ctx.root, cx, box.y + ctx.fs(15), t, { size: 15, weight: 600, fill: hot ? ctx.c.accent : ctx.c.ink, at: 'middle', halo: 4, enter: settle(0.6 + i * 0.25) });
        label(ctx, ctx.root, cx, box.y + ctx.fs(29), clip(ctx, ctx.str('convertWord'), gap - 4, 11), { size: 11, fill: hot ? ctx.c.accent : ctx.c.faint, at: 'middle', halo: 4, enter: fade(0.65 + i * 0.25) });
      }
    }
    rows.forEach((r, i) => {
      const g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)} ${ctx.str('unit')}${i ? `\n${Math.round(kept[i] * 1000) / 10}% of the step before` : ''}`), h = H(r.v), lines = Math.max(r.v > 0 ? 1 : 0, Math.min(500, Math.round(r.v / ctx.num('perTick')))), pitch = h / Math.max(1, lines), t = Math.min(ctx.num('tickWidth'), pitch * 0.8);
      for (let k = 0; k < lines; k++) {
        const cut = ctx.num('tickJitter') * noise(k + i * 60, 43);
        el(g, 'rect', { x: X(i) + cut / 2, y: mid - h / 2 + pitch * (k + 0.5) - t / 2, width: Math.max(1, w - cut), height: Math.max(0.2, t), rx: t / 2, fill: i === mark ? ctx.c.accent : tone(i) }, reach(X(i), i * 0.25 + k * 0.006, 0.4));
      }
      const anchor = i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle', x = anchor === 'start' ? X(i) : anchor === 'end' ? X(i) + w : X(i) + w / 2, room = Math.min(w + gap - 10, 170);
      if (nums) label(ctx, g, x, box.b + ctx.fs(20) + 2, ctx.fmt(r.v), { size: 19, weight: 600, fill: ctx.c.ink, at: anchor, enter: settle(0.3 + i * 0.25, 6) });
      if (names) label(ctx, g, x, box.b + (nums ? ctx.fs(20) + 8 : 0) + ctx.fs(14), clip(ctx, r.name, room, 12), { size: 12, at: anchor, enter: settle(0.35 + i * 0.25, 6) });
    });
  },
});
