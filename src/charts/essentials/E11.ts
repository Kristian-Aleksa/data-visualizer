import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { onDial, ringSlice } from '../../core/geom';
import type { Settings } from '../../core/types';
import { col, el, EMPHASIS, fade, label, live, menu, N, noted, num, pop, settle, shade, textWidth, wants, wave, words } from '../shared/kit';

const note = (s: Settings) => `${s.ticks} strokes make the full ${s.measure}; the filled ones are already there.`;

export default defineChart({
  id: 'E11',
  name: 'Stroke Gauge',
  family: 'essentials',
  kinds: ['part-to-whole'],
  description: 'Progress to a target on an open dial, with a rail underneath and quarter marks.',
  card: { width: 640, chartHeight: 320 },
  size: { w: 580, h: 320, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 1, columns: [col('label', 'Label', 't', 'label', { required: false }), col('value', 'Value', 'n', 'value', { min: 0 }), col('target', 'Target', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [{ label: 'New roof fund', value: 31, target: 48 }] },
  text: { title: 'A roof over the bandstand', subtitle: 'Raised so far against the target, in thousands of euros', source: 'Sample data' },
  fields: [
    num('ticks', 'Strokes on the dial', 10, 300, 1, 72, { section: 'Dial' }),
    num('radius', 'Radius', 30, 200, 1, 150, { section: 'Dial', unit: 'px' }),
    num('sweep', 'Sweep', 60, 360, 1, 236, { section: 'Dial', unit: '°' }),
    num('startAngle', 'Start angle', -360, 0, 1, -118, { section: 'Dial', unit: '°', help: '0° is twelve o’clock.' }),
    num('inkedLength', 'Filled stroke length', 2, 60, 1, 34, { section: 'Strokes', unit: 'px' }),
    num('inkedJitter', 'Filled length variation', 0, 20, 0.5, 0, { section: 'Strokes', unit: 'px' }),
    num('inkedWidth', 'Stroke width', 0.2, 12, 0.1, 4.4, { section: 'Strokes', unit: 'px' }),
    num('blankLength', 'Remaining stroke length', 1, 60, 1, 18, { section: 'Strokes', unit: 'px' }),
    num('blankJitter', 'Remaining length variation', 0, 15, 0.5, 0, { section: 'Strokes', unit: 'px' }),
    menu('shadeQuarters', 'Shade filled strokes by quarter', EMPHASIS, { section: 'Strokes' }),
    num('milestoneEvery', 'Milestone every', 0, 100, 1, 25, { section: 'Marks', unit: '%' }),
    num('beadSize', 'Tip bead size', 0, 10, 0.5, 4.5, { section: 'Marks', unit: 'px' }),
    words('centreCaption', 'Line under the number', '', { section: 'Wording', placeholder: 'Value of target' }),
    words('measure', 'What the target is', 'fund', { section: 'Wording' }),
  ],
  defaults: { numPrefix: '€', numSuffix: 'k' },
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['highlight', 'sequential'],
  interactions: ['tooltip'],
  animation: 'effects',
  draw(ctx) {
    const box = noted(ctx, note(ctx.s)), row = ctx.rows[0], v = N(row.value), goal = N(row.target) || 1, share = v / goal;
    const total = Math.round(ctx.num('ticks')), sweep = ctx.num('sweep'), start = ctx.num('startAngle');
    // the dial sits as high as its lowest point allows
    const marks = ctx.bool('categoryLabels') ? ctx.fs(11) + 14 : 10, ends = [start, start + sweep].map((a) => -Math.cos((a * Math.PI) / 180)), low = sweep >= 300 || (start <= -180 && start + sweep >= -180) || start + sweep >= 180 ? 1 : Math.max(0.25, ...ends);
    const R = Math.min(ctx.num('radius'), (box.h - marks * 1.3) / (1 + low), ctx.w / 2 - 40), cx = ctx.w / 2, cy = marks + R + Math.max(0, (box.h - marks * 1.3 - R * (1 + low)) / 2);
    const inner = R - Math.max(ctx.num('inkedLength'), ctx.num('blankLength'));
    el(ctx.root, 'path', { d: ringSlice(cx, cy, Math.max(1, inner - 8), Math.max(2, inner - 5), start, start + sweep), fill: ctx.c.wash }, fade(0));
    const quarters = wants(ctx, 'shadeQuarters', !ctx.spot), done = Math.min(total, Math.round(share * total));
    const face = live(el(ctx.root, 'g'), 'dial', `${String(row.label || 'Progress')}: ${ctx.fmt(v)} of ${ctx.fmt(goal)} (${Math.round(share * 100)}%)`);
    for (let k = 0; k < total; k++) {
      const a = start + ((k + 0.5) / total) * sweep, on = k < done;
      const l = Math.max(1, (on ? ctx.num('inkedLength') : ctx.num('blankLength')) - ctx.num(on ? 'inkedJitter' : 'blankJitter') * noise(k, 8));
      const p = onDial(cx, cy, inner, a), q = onDial(cx, cy, inner + l, a);
      el(face, 'line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, 'stroke-width': ctx.num('inkedWidth'), 'stroke-linecap': 'round', stroke: !on ? ctx.c.wash : quarters ? shade(ctx, 2 + Math.min(3, Math.floor((k / total) * 4)), 6) : ctx.spot ? ctx.c.accent : ctx.c.series[0] }, on ? pop(wave(k, total, 1, 0.1), 0.35, p.x, p.y) : fade(0));
    }
    if (ctx.num('beadSize') > 0 && done > 0) {
      const p = onDial(cx, cy, inner - 6.5, start + Math.min(1, share) * sweep);
      el(ctx.root, 'circle', { cx: p.x, cy: p.y, r: ctx.num('beadSize'), fill: ctx.c.accent, stroke: ctx.c.card, 'stroke-width': 2 }, pop(1.1));
    }
    const every = ctx.num('milestoneEvery');
    if (ctx.bool('categoryLabels') && every > 0) for (let m = 0; m <= 100.01 && !(m >= 100 && sweep >= 359); m += every) {
      const p = onDial(cx, cy, R + 12, start + (m / 100) * sweep), s = Math.sin(((start + (m / 100) * sweep) * Math.PI) / 180);
      label(ctx, ctx.root, p.x, p.y, ctx.fmt((goal * m) / 100), { size: 11, fill: ctx.c.faint, v: 'mid', at: s > 0.3 ? 'start' : s < -0.3 ? 'end' : 'middle', enter: fade(0.4) });
    }
    if (ctx.bool('dataLabels')) {
      const t = `${Math.round(share * 100)}%`, size = Math.min(52, (52 * inner * 1.3) / textWidth(ctx, t, 52, 600));
      label(ctx, ctx.root, cx, cy + ctx.fs(size) * 0.12, t, { size, weight: 600, fill: ctx.c.ink, at: 'middle', enter: settle(0.5, 10) });
      label(ctx, ctx.root, cx, cy + ctx.fs(size) * 0.12 + ctx.fs(21), ctx.str('centreCaption') || `${ctx.fmt(v)} of ${ctx.fmt(goal)}`, { size: 13, at: 'middle', enter: settle(0.65, 10) });
    }
  },
});
