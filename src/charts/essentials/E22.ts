import { mix, parseColor } from '../../core/color';
import { defineChart } from '../../core/define';
import { area, clip, col, el, fade, flag, label, legend, live, N, onFill, pop, reach, settle, slots, sum, words } from '../shared/kit';

const keys = ['v1', 'v2', 'v3', 'v4', 'v5'];
export default defineChart({
  id: 'E22', name: 'Seesaw Survey', family: 'essentials', kinds: ['bars', 'part-to-whole', 'comparison'],
  description: 'Survey answers balanced on a pivot: the side with more people really does tip down.',
  card: { width: 780, chartHeight: 420 }, size: { w: 720, h: 420, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 8, columns: [col('question', 'Question', 't', 'label'), ...['Strongly no', 'No', 'Not sure', 'Yes', 'Strongly yes'].map((t, i) => col(keys[i], t, 'n', 'value', { min: 0 }))] }] },
  defaultData: { rows: [['The new timetable suits me', 6, 11, 13, 41, 29], ['Buses feel clean', 12, 21, 25, 30, 12], ['I can always find a seat', 31, 28, 14, 18, 9], ['The app is easy to use', 9, 16, 34, 27, 14]].map(([question, ...v]) => ({ question, ...Object.fromEntries(keys.map((k, i) => [k, v[i]])) })) },
  text: { title: 'The timetable wins, the seats don’t', subtitle: 'Answers from 800 bus passengers', source: 'Sample data' },
  fields: [words('names', 'Answer names', 'Strongly no, No, Not sure, Yes, Strongly yes', { section: 'Wording' }), flag('tilt', 'Tip towards the heavier side', true, { section: 'Beams' })], supports: { categoryLabels: true, dataLabels: true, legend: true }, paletteNeeds: ['sequential', 'categorical'], interactions: ['tooltip', 'hover-highlight'], animation: 'effects',
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ q: String(r.question), v: keys.map((k) => N(r[k])) })), names = ctx.str('names').split(',').map((s) => s.trim()), no = ctx.spot ? ctx.c.series[1] : ctx.c.series[3], yes = ctx.spot ? ctx.c.accent : ctx.c.series[0], near = [0, 1, 2].every((i) => Math.abs((parseColor(no)?.[i] ?? 0) - (parseColor(yes)?.[i] ?? 0)) < 70), tones = near ? [mix(no, ctx.c.card, 0.82), mix(no, ctx.c.card, 0.95), ctx.c.rule, mix(yes, ctx.c.card, 0.42), yes] : [no, mix(no, ctx.c.card, 0.42), ctx.c.rule, mix(yes, ctx.c.card, 0.42), yes], edge = (q: number) => (near && q < 2 ? (q ? mix(no, ctx.c.card, 0.42) : no) : undefined), box = legend(ctx, area(0, 0, ctx.w, ctx.h), names.map((t, i) => ({ text: t, fill: tones[i] ?? ctx.c.rule, ring: edge(i), key: `mk${i}` })), 'top', 12), S = slots(rows.length, 104, box.h), cx = ctx.w / 2, share = rows.map((r) => r.v.map((v) => v / (sum(r.v) || 1))), half = Math.max(...share.flatMap((s) => [s[0] + s[1] + s[2] / 2, s[4] + s[3] + s[2] / 2]), 0.5), k = (ctx.w / 2 - 50) / half, h = Math.min(26, S.step * 0.3);
    // a palette whose two sides would look alike draws the no side as outlines
    rows.forEach((r, i) => {
      const s = share[i], y = box.y + S.at(i) + 8, net = s[3] + s[4] - s[0] - s[1], turn = ctx.bool('tilt') ? Math.max(-3.2, Math.min(3.2, net * 5.5)) : 0, d = i * 0.12, left = cx - (s[0] + s[1] + s[2] / 2) * k, g = live(el(ctx.root, 'g'), i), beam = el(g, 'g', { transform: `rotate(${turn.toFixed(2)} ${cx} ${y + h / 2})` });
      let x = left;
      s.forEach((v, q) => {
        const w = v * k, n = live(el(beam, 'g', { 'data-cs-rel': `m${i} mk${q}` }), `k${q}`, `${r.q}\n${names[q] ?? ''}: ${Math.round(v * 100)}%`);
        if (w > 0.5) el(n, 'rect', { x: x + 1, y: y - h / 2, width: Math.max(0.5, w - 2), height: h, rx: Math.min(5, w / 3), fill: tones[q], stroke: edge(q), 'stroke-width': edge(q) && ctx.sw(1.6) }, reach(cx, d + Math.abs(q - 2) * 0.12, 0.6));
        if (ctx.bool('dataLabels') && w > 30) label(ctx, n, x + w / 2, y, `${Math.round(v * 100)}`, { size: 12, weight: 600, fill: onFill(ctx, tones[q]), at: 'middle', v: 'mid', enter: fade(d + 0.5) });
        x += w;
      });
      el(beam, 'line', { x1: left - 6, x2: x + 6, y1: y + h / 2 + 3, y2: y + h / 2 + 3, stroke: ctx.c.ink, 'stroke-width': ctx.sw(2), 'stroke-linecap': 'round' }, reach(cx, d, 0.6));
      el(g, 'path', { d: `M${cx} ${y + h / 2 + 5}L${cx + 9} ${y + h / 2 + 20}H${cx - 9}Z`, fill: ctx.c.ink, stroke: ctx.c.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' }, pop(d, 0.4));
      if (ctx.bool('categoryLabels')) label(ctx, g, cx, y - h / 2 - 15 - Math.abs(turn) * 1.2, clip(ctx, r.q, ctx.w - 20, 13.5, 600), { size: 13.5, weight: 600, fill: ctx.c.ink, at: 'middle', enter: settle(d) });
      if (ctx.bool('dataLabels')) {
        const rad = (turn * Math.PI) / 180;
        label(ctx, g, left - 14, y - (cx - left) * Math.sin(rad), `${Math.round((s[0] + s[1]) * 100)}%`, { size: 14, weight: 600, fill: net < 0 ? ctx.c.ink : ctx.c.faint, at: 'end', v: 'mid', enter: settle(d + 0.5) });
        label(ctx, g, x + 14, y + (x - cx) * Math.sin(rad), `${Math.round((s[3] + s[4]) * 100)}%`, { size: 14, weight: 600, fill: net >= 0 ? ctx.c.ink : ctx.c.faint, v: 'mid', enter: settle(d + 0.5) });
      }
    });
  },
});
