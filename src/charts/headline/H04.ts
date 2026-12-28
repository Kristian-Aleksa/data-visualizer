import { defineChart } from '../../core/define';
import { onDial, ringSlice } from '../../core/geom';
import { clip, col, el, hue, label, live, num, progress, sum, words } from '../shared/kit';
import { readRing } from '../shared/ring';

const teams: [string, number][] = [['Kitchen', 38], ['Floor', 31], ['Bar', 24], ['Bakery', 19], ['Garden', 14], ['Events', 27], ['Office', 11], ['Deliveries', 16], ['Shop', 21]];
const shared: [string, string, number][] = [['Kitchen', 'Floor', 9], ['Kitchen', 'Garden', 6], ['Kitchen', 'Bakery', 7], ['Floor', 'Bar', 8], ['Floor', 'Events', 5], ['Bar', 'Events', 6], ['Bakery', 'Shop', 6], ['Bakery', 'Deliveries', 3], ['Garden', 'Shop', 2], ['Events', 'Office', 4], ['Events', 'Kitchen', 5], ['Office', 'Shop', 2], ['Office', 'Floor', 2], ['Deliveries', 'Shop', 5], ['Deliveries', 'Kitchen', 3], ['Bar', 'Shop', 1]];

export default defineChart({
  id: 'H04',
  name: 'Segment Ring',
  family: 'headline',
  kinds: ['network'],
  description: 'Groups as arcs of a ring, as long as they are big, with their ties sweeping through the middle.',
  card: { width: 700, chartHeight: 380, dark: true },
  size: { w: 640, h: 380, responsive: true },
  dataSchema: { tables: [
    { key: 'nodes', label: 'Nodes', minRows: 2, maxRows: 80, columns: [col('id', 'Name', 't', 'id'), col('value', 'Value', 'n', 'size', { min: 0 })] },
    { key: 'links', label: 'Links', minRows: 0, maxRows: 1000, columns: [col('source', 'From', 't', 'source'), col('target', 'To', 't', 'target'), col('weight', 'Weight', 'n', 'weight', { min: 0 })] },
  ] },
  defaultData: { nodes: teams.map(([id, value]) => ({ id, value })), links: shared.map(([source, target, weight]) => ({ source, target, weight })) },
  text: { title: 'Who borrows whom at the restaurant', subtitle: 'Shifts covered between teams in a month; longer arcs are bigger teams', source: 'Sample data' },
  fields: [
    num('nodeScale', 'Arc thickness', 1, 40, 0.5, 11, { section: 'Ring', unit: 'px' }),
    num('arcGap', 'Gap between arcs', 0, 20, 0.5, 3, { section: 'Ring', unit: '°' }),
    num('tier1', 'Brightest arcs: first', 0, 80, 1, 3, { section: 'Ring', unit: 'arcs', help: 'Ranked by value. The rest step down.' }),
    num('tier2', 'Middle arcs: next', 0, 80, 1, 3, { section: 'Ring', unit: 'arcs' }),
    num('margin', 'Ring margin', 0, 150, 1, 30, { section: 'Ring', unit: 'px' }),
    num('labelDistance', 'Label distance', 0, 40, 1, 10, { section: 'Labels', unit: 'px' }),
    num('linkScale', 'Line width per unit', 0.05, 5, 0.05, 1, { section: 'Links', unit: 'px' }),
    num('linkOpacity', 'Line opacity', 0.05, 1, 0.05, 0.55, { section: 'Links' }),
    num('curve', 'Curve toward the centre', 0, 1, 0.05, 0.85, { section: 'Links' }),
    words('unit', 'Link unit (tooltips)', 'shifts', { section: 'Wording' }),
  ],
  supports: { dataLabels: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: () => 1.7,
  validate: (d) => readRing(d).issues,
  draw(ctx) {
    const { nodes, links } = readRing(ctx.data), all = sum(nodes.map((n) => n.value)) || 1, n = nodes.length;
    const named = ctx.bool('dataLabels'), R = Math.max(20, Math.min(ctx.h / 2 - ctx.num('margin'), ctx.w / 2 - (named ? 110 : 20))), cx = ctx.w / 2, cy = ctx.h / 2, inner = R - ctx.num('nodeScale');
    const gap = Math.min(ctx.num('arcGap'), 180 / n), turn = 360 - gap * n, floorShare = 0.25 / n;
    const share = nodes.map((x) => Math.max(floorShare, x.value / all)), total = sum(share);
    let a = 0;
    const arcs = share.map((s) => {
      const from = a, to = a + (s / total) * turn;
      a = to + gap;
      return { from, to, mid: (from + to) / 2 };
    });
    const order = nodes.map((_, i) => i).sort((p, q) => nodes[q].value - nodes[p].value), t1 = ctx.num('tier1'), t2 = t1 + ctx.num('tier2');
    const tone = (i: number) => {
      const k = order.indexOf(i);
      return ctx.spot && k === 0 ? ctx.c.accent : k < t1 ? hue(ctx, 0) : k < t2 ? hue(ctx, 1) : hue(ctx, 2);
    };
    const grow = progress(ctx, 0, 1), weave = progress(ctx, 0.45, 1.2);
    // each link gets its own landing spot along both arcs, so lines don't pile onto one point
    const ends = nodes.map((_, i) => links.map((l, k) => ({ k, other: l.s === i ? l.t : l.t === i ? l.s : -1 })).filter((e) => e.other >= 0).sort((p, q) => ((arcs[q.other].mid - arcs[i].mid + 360) % 360) - ((arcs[p.other].mid - arcs[i].mid + 360) % 360)).map((e) => e.k));
    const spot = (i: number, k: number) => arcs[i].from + ((ends[i].indexOf(k) + 0.5) / ends[i].length) * (arcs[i].to - arcs[i].from);
    const web = el(ctx.root, 'g');
    links.map((l, k) => ({ ...l, k })).sort((p, q) => p.w - q.w).forEach((l) => {
      const p = onDial(cx, cy, inner - 4, spot(l.s, l.k)), q = onDial(cx, cy, inner - 4, spot(l.t, l.k)), c = 1 - ctx.num('curve');
      const node = el(web, 'path', { d: `M${p.x} ${p.y}C${cx + (p.x - cx) * c} ${cy + (p.y - cy) * c} ${cx + (q.x - cx) * c} ${cy + (q.y - cy) * c} ${q.x} ${q.y}`, fill: 'none', stroke: tone(nodes[l.s].value >= nodes[l.t].value ? l.s : l.t), 'stroke-width': Math.max(0.5, l.w * ctx.num('linkScale')), 'stroke-linecap': 'round', 'stroke-opacity': ctx.num('linkOpacity') * weave, 'data-cs-rel': `m${l.s} m${l.t}`, style: '--cs-dim:.06' });
      node.tip = `${nodes[l.s].id} and ${nodes[l.t].id}: ${ctx.fmt(l.w)} ${ctx.str('unit')}`;
    });
    nodes.forEach((x, i) => {
      const { from, to, mid } = arcs[i], near = [i, ...links.filter((l) => l.s === i || l.t === i).map((l) => (l.s === i ? l.t : l.s))];
      const g = live(el(ctx.root, 'g', { 'data-cs-rel': near.map((k) => `m${k}`).join(' ') }), i, `${x.id}: ${ctx.fmt(x.value)}\n${near.length - 1} ${near.length === 2 ? 'tie' : 'ties'}`);
      el(g, 'path', { d: ringSlice(cx, cy, inner, R, from, from + (to - from) * grow), fill: tone(i) });
      if (!named) return;
      const p = onDial(cx, cy, R + ctx.num('labelDistance'), mid), s = Math.sin((mid * Math.PI) / 180), at = s > 0.25 ? 'start' : s < -0.25 ? 'end' : 'middle', size = n > 24 ? 9.5 : 12;
      const room = at === 'middle' ? 160 : at === 'start' ? ctx.w - p.x : p.x, t = clip(ctx, x.id, Math.max(20, room), size);
      label(ctx, g, p.x, at === 'middle' ? p.y + (Math.cos((mid * Math.PI) / 180) > 0 ? 0 : 6) : p.y, t, { size, fill: order.indexOf(i) < t1 ? ctx.c.ink : ctx.c.soft, at, v: 'mid', attrs: { opacity: weave } });
    });
  },
});
