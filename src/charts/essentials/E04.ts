import { onDial } from '../../core/geom';
import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { apportion, clip, col, el, fade, hue, label, line, live, N, noted, num, pop, settle, sum, textWidth, wave, widest, words } from '../shared/kit';

export default defineChart({
  id: 'E04',
  name: 'Petal Ring',
  family: 'essentials',
  kinds: ['part-to-whole'],
  description: 'A ring of a hundred capsules shared out by category; bigger shares reach further out.',
  card: { width: 640, chartHeight: 340 },
  size: { w: 580, h: 340, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 12, columns: [col('label', 'Label', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: [['Walking', 39], ['Tram', 26], ['Bicycle', 22], ['Car', 13]].map(([label, value]) => ({ label, value })) },
  text: { title: 'How the choir gets to rehearsal', subtitle: 'Share of singers by the way they travel', source: 'Sample data' },
  fields: [
    num('ticks', 'Capsules round the ring', 12, 360, 1, 100, { section: 'Ring' }),
    num('innerRadius', 'Inner radius', 10, 140, 1, 84, { section: 'Ring', unit: 'px' }),
    num('startAngle', 'Start angle', -180, 180, 1, 0, { section: 'Ring', unit: '°' }),
    num('tickLength', 'Capsule length', 1, 60, 1, 30, { section: 'Ring', unit: 'px' }),
    num('tickJitter', 'Length variation', 0, 20, 0.5, 0, { section: 'Ring', unit: 'px' }),
    num('tickWidth', 'Capsule width', 0.2, 8, 0.1, 3.6, { section: 'Ring', unit: 'px' }),
    num('dotEvery', 'Marker every', 0, 50, 1, 25, { section: 'Ring', unit: 'capsules', help: 'Small marks inside the ring; 0 hides them.' }),
    num('labelDistance', 'Label distance', 10, 90, 1, 26, { section: 'Labels', unit: 'px' }),
    num('leaderStart', 'Leader line start', 0, 60, 1, 6, { section: 'Labels', unit: 'px' }),
    words('centreText', 'Centre number', '', { section: 'Centre', placeholder: 'Largest share' }),
    words('centreCaption', 'Centre caption', '', { section: 'Centre', placeholder: 'Its label' }),
    words('measure', 'What the shares are of', 'singers', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, caption: true },
  caption: (s) => `${s.ticks} capsules in all; each is ${Math.round(10000 / Number(s.ticks)) / 100}% of ${s.measure}.`,
  paletteNeeds: ['categorical'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const total = Math.round(ctx.num('ticks'));
    const box = noted(ctx, `${total} capsules in all; each is ${Math.round(10000 / total) / 100}% of ${ctx.str('measure')}.`);
    const rows = ctx.rows.map((r) => ({ name: String(r.label), v: N(r.value) })), all = sum(rows.map((r) => r.v)) || 1;
    const counts = apportion(rows.map((r) => r.v), total), most = Math.max(...counts, 1);
    const cx = ctx.w / 2, cy = box.h / 2, beside = ctx.bool('dataLabels') ? widest(ctx, rows.map((r) => r.name), 12, 600, ctx.w * 0.24) + ctx.num('labelDistance') * 1.25 + 14 : 6, inner = Math.max(24, Math.min(ctx.num('innerRadius'), ctx.w / 2 - beside - ctx.num('tickLength') * 1.35));
    const len = line(0, most, ctx.num('tickLength') * 0.55, ctx.num('tickLength') * 1.35), rim = inner + ctx.num('tickLength') * 1.35;
    let at = 0;
    const tint = (i: number) => (ctx.spot && i === counts.indexOf(most) ? ctx.c.accent : hue(ctx, i));
    rows.forEach((r, i) => {
      const from = at, g = live(el(ctx.root, 'g'), i, `${r.name}: ${ctx.fmt(r.v)} (${Math.round((r.v / all) * 1000) / 10}% of ${ctx.str('measure')})`);
      for (let k = 0; k < counts[i]; k++, at++) {
        const a = ctx.num('startAngle') + ((at + 0.5) / total) * 360, l = Math.max(1, len(counts[i]) - ctx.num('tickJitter') * noise(at, 4));
        const p = onDial(cx, cy, inner, a), q = onDial(cx, cy, inner + l, a);
        el(g, 'line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: tint(i), 'stroke-width': ctx.num('tickWidth'), 'stroke-linecap': 'round' }, pop(wave(at, total, 0.8), 0.4, p.x, p.y));
      }
      if (!counts[i] || !ctx.bool('dataLabels')) return;
      const mid = ctx.num('startAngle') + ((from + counts[i] / 2) / total) * 360, side = Math.sin((mid * Math.PI) / 180) >= -1e-6 ? 1 : -1;
      const a = onDial(cx, cy, inner + len(counts[i]) + ctx.num('leaderStart'), mid), b = onDial(cx, cy, rim + ctx.num('labelDistance') * 0.55, mid), x2 = b.x + side * ctx.num('labelDistance') * 0.7;
      el(g, 'path', { d: `M${a.x} ${a.y}L${b.x} ${b.y}H${x2}`, fill: 'none', stroke: ctx.c.rule, 'stroke-width': ctx.sw(1) }, fade(0.7 + i * 0.08));
      const room = Math.max(24, side > 0 ? ctx.w - x2 - 6 : x2 - 6);
      label(ctx, g, x2 + side * 6, b.y - 2, clip(ctx, r.name, room, 12, 600), { size: 12, weight: 600, fill: ctx.c.ink, at: side > 0 ? 'start' : 'end', enter: settle(0.75 + i * 0.08) });
      label(ctx, g, x2 + side * 6, b.y + ctx.fs(12), `${ctx.fmt(r.v)}${all === 100 ? '%' : ''}`, { size: 11.5, fill: ctx.c.soft, at: side > 0 ? 'start' : 'end', enter: settle(0.8 + i * 0.08) });
    });
    const every = Math.round(ctx.num('dotEvery'));
    if (every) for (let k = 0; k < total; k += every) {
      const p = onDial(cx, cy, inner - 8, ctx.num('startAngle') + (k / total) * 360);
      el(ctx.root, 'circle', { cx: p.x, cy: p.y, r: 1.6, fill: ctx.c.faint }, fade(0.9));
    }
    const lead = counts.indexOf(most), big = ctx.str('centreText') || `${Math.round((rows[lead].v / all) * 100)}%`, small = ctx.str('centreCaption') || rows[lead].name;
    const size = Math.min(34, (inner * 1.35 * 34) / Math.max(1, textWidth(ctx, big, 34, 600)));
    label(ctx, ctx.root, cx, cy + ctx.fs(size) * 0.2, big, { size, weight: 600, fill: ctx.c.ink, at: 'middle', enter: settle(0.5, 8) });
    label(ctx, ctx.root, cx, cy + ctx.fs(size) * 0.2 + ctx.fs(16), clip(ctx, small, inner * 1.5, 11.5), { size: 11.5, at: 'middle', enter: settle(0.6, 8) });
  },
});
