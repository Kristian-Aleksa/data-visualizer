import { mix } from '../../core/color';
import { defineChart } from '../../core/define';
import { onDial, ringSlice } from '../../core/geom';
import { noise } from '../../core/rnd';
import type { ChartData, Row } from '../../core/types';
import { col, el, fade, hue, label, live, num, peak, pop, shade, trace, words } from '../shared/kit';
import { buildGraph } from '../shared/forcegraph';

const pantry: Record<string, string[]> = {
  Vegetables: ['Onion', 'Carrot', 'Celery', 'Aubergine', 'Leek', 'Spinach', 'Fennel', 'Tomato', 'Pepper', 'Courgette', 'Potato'], Herbs: ['Basil', 'Thyme', 'Parsley', 'Mint', 'Coriander', 'Dill', 'Rosemary', 'Sage'],
  Spices: ['Cumin', 'Paprika', 'Turmeric', 'Cinnamon', 'Cardamom', 'Chilli', 'Nutmeg', 'Clove'], Dairy: ['Butter', 'Yoghurt', 'Feta', 'Cream', 'Parmesan', 'Ricotta'],
  Pulses: ['Chickpea', 'Lentil', 'Butter bean', 'Pea', 'Black bean', 'Broad bean'], Grains: ['Rice', 'Barley', 'Couscous', 'Oats', 'Pasta', 'Flour', 'Polenta'], Fruit: ['Lemon', 'Apple', 'Apricot', 'Fig', 'Orange', 'Pear', 'Plum', 'Quince'],
};
function recipes(): ChartData {
  const all = Object.entries(pantry).flatMap(([group, l]) => l.map((id, i) => ({ id, group, value: Math.round(6 + (1 - i / l.length) ** 2 * 60 + noise(i * 9 + l.length, 240) * 14) }))), links: Row[] = [];
  all.forEach((a, i) => all.forEach((b, j) => {
    if (j <= i) return;
    const same = a.group === b.group, pull = (Math.sqrt(a.value * b.value) / 80) * (same ? 0.55 : 0.46);
    if (noise(i * 61 + j, 241) < pull) links.push({ source: a.id, target: b.id, weight: Math.max(1, Math.round(noise(i * 61 + j, 242) ** 2 * pull * 30)) });
  }));
  return { nodes: all.map(({ id, group, value }) => ({ id, group, value })), links };
}

export default defineChart({
  id: 'N02',
  name: 'Round Table',
  family: 'networks',
  kinds: ['network'],
  description: 'Everything sits around one ring, bars show how big each one is, threads cross the middle.',
  card: { width: 1000, chartHeight: 660, dark: true },
  size: { w: 940, h: 660, responsive: true },
  dataSchema: { tables: [
    { key: 'nodes', label: 'Nodes', minRows: 2, maxRows: 300, columns: [col('id', 'ID', 't', 'id'), col('group', 'Group', 't', 'group', { required: false, help: 'Neighbours in the same group share a stretch of the ring.' }), col('value', 'Value', 'n', 'size', { min: 0 })] },
    { key: 'links', label: 'Links', minRows: 0, maxRows: 3000, columns: [col('source', 'From (ID)', 't', 'source'), col('target', 'To (ID)', 't', 'target'), col('weight', 'Weight', 'n', 'weight', { required: false, min: 0 })] },
  ] },
  defaultData: recipes(),
  text: { title: 'What ends up in the same pot', subtitle: 'Ingredients of 300 family recipes. A thread joins two that are cooked together; hover one to see its company.', source: 'Sample data' },
  fields: [
    num('margin', 'Ring margin', 0, 200, 1, 112, { section: 'Ring', unit: 'px' }),
    num('nodeBase', 'Bar base length', 0, 30, 0.5, 4, { section: 'Bars', unit: 'px' }),
    num('nodeScale', 'Bar growth per √value', 0, 6, 0.1, 3.2, { section: 'Bars', unit: 'px' }),
    num('labelFrom', 'Name the nodes from value', 0, 1e9, 1, 0, { section: 'Names' }),
    num('nameSize', 'Name size', 4, 20, 0.5, 12, { section: 'Names', unit: 'px' }),
    num('linkBase', 'Thread base width', 0, 4, 0.1, 0.6, { section: 'Threads', unit: 'px' }),
    num('linkScale', 'Thread width per weight', 0, 2, 0.05, 0.25, { section: 'Threads', unit: 'px' }),
    num('curve', 'Curve toward the centre', 0, 0.33, 0.01, 0.3, { section: 'Threads' }),
    num('sameOpacity', 'Within-group opacity', 0, 1, 0.05, 0.6, { section: 'Threads' }),
    num('crossOpacity', 'Across-group opacity', 0, 1, 0.05, 0.28, { section: 'Threads' }),
    words('unit', 'Value unit (tooltips)', 'recipes', { section: 'Wording' }),
    words('linkUnit', 'Weight unit (tooltips)', 'recipes together', { section: 'Wording' }),
  ],
  supports: { dataLabels: true },
  paletteNeeds: ['sequential'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  validate: (d) => buildGraph(d).issues.slice(0, 20),
  draw(ctx) {
    const { model } = buildGraph(ctx.data), order = model.nodes.map((n, i) => ({ n, i })).sort((a, b) => a.n.gi - b.n.gi || a.i - b.i), groups = model.groups.length, gap = groups > 1 ? Math.min(6, 90 / groups) : 0, step = (360 - gap * groups) / model.nodes.length;
    const cx = ctx.w / 2, cy = ctx.h / 2, longest = peak(model.nodes.map((n) => n.value), 1e-9), R = Math.max(30, Math.min(ctx.w, ctx.h) / 2 - ctx.num('margin')), len = (v: number) => ctx.num('nodeBase') + ctx.num('nodeScale') * Math.sqrt(v), names = ctx.bool('dataLabels');
    const turn: number[] = [];
    let a = gap / 2;
    order.forEach(({ n, i }, k) => {
      if (k && n.gi !== order[k - 1].n.gi) a += gap;
      turn[i] = a + step / 2;
      a += step;
    });
    const best = model.nodes.findIndex((n) => n.value === longest), tone = (i: number) => (ctx.spot ? (i === best ? ctx.c.accent : shade(ctx, 1.4 + (model.nodes[i].gi % 4) * 0.8, 6)) : hue(ctx, model.nodes[i].gi)), P = (i: number, r: number) => onDial(cx, cy, r, turn[i]);
    // the light threads go first so the strong ones stay readable
    [...model.links].sort((p, q) => (p.weight ?? 1) - (q.weight ?? 1)).forEach((l, k) => {
      const same = model.nodes[l.s].gi === model.nodes[l.t].gi, p = P(l.s, R - 9), q = P(l.t, R - 9), pull = 1 - ctx.num('curve') * 3, w = l.weight ?? 1, big = model.nodes[l.s].value >= model.nodes[l.t].value ? l.s : l.t;
      const n = el(ctx.root, 'path', { d: `M${p.x.toFixed(1)} ${p.y.toFixed(1)}C${(cx + (p.x - cx) * pull).toFixed(1)} ${(cy + (p.y - cy) * pull).toFixed(1)} ${(cx + (q.x - cx) * pull).toFixed(1)} ${(cy + (q.y - cy) * pull).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`, fill: 'none', stroke: same ? tone(big) : mix(tone(big), ctx.c.card, 0.25), 'stroke-width': ctx.sw(ctx.num('linkBase') + w * ctx.num('linkScale')), 'stroke-opacity': ctx.num(same ? 'sameOpacity' : 'crossOpacity'), 'stroke-linecap': 'round', class: 'cs-glow', 'data-cs-rel': `m${l.s} m${l.t}`, style: `--cs-glow:${tone(big)};--cs-glow-o:.95;--cs-dim:.04` }, trace(0.35 + (k / Math.max(1, model.links.length)) * 0.9, 0.7));
      n.tip = `${model.nodes[l.s].id} and ${model.nodes[l.t].id}\n${ctx.fmt(w)} ${ctx.str('linkUnit')}`;
    });
    model.groups.forEach((name, g) => {
      const own = order.filter((o) => o.n.gi === g).map((o) => turn[o.i]);
      if (groups > 1 && groups < model.nodes.length) el(ctx.root, 'path', { d: ringSlice(cx, cy, R - 5, R - 2, own[0] - step / 2, own[own.length - 1] + step / 2), fill: ctx.spot ? ctx.c.faint : hue(ctx, g) }, fade(0.1 + g * 0.05)).tip = name;
    });
    order.forEach(({ n, i }, k) => {
      const near = [i, ...model.neighbors[i]].map((m) => `m${m}`).join(' '), out = R + 3 + len(n.value), half = Math.min(step * 0.38, (9 / R) * 57.3), g = live(el(ctx.root, 'g', { 'data-cs-rel': near }), i, `${n.id}${groups < model.nodes.length ? `, ${n.group}` : ''}\n${ctx.fmt(n.value)} ${ctx.str('unit')}, ${ctx.fmt(model.neighbors[i].length)} links`), at = P(i, R), d = (k / model.nodes.length) * 0.7;
      el(g, 'path', { d: ringSlice(cx, cy, R + 3, out, turn[i] - half, turn[i] + half), fill: tone(i), stroke: tone(i), 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, pop(d, 0.5, at.x, at.y));
      if (!names || n.value < ctx.num('labelFrom')) return;
      const flip = turn[i] > 180, q = P(i, out + 8), s = Math.min(ctx.num('nameSize'), (step * Math.PI * out) / 180 / 0.95);
      label(ctx, g, q.x, q.y, n.id, { size: s, weight: n.value > longest * 0.6 ? 600 : 500, fill: n.value > longest * 0.6 ? ctx.c.ink : ctx.c.soft, at: flip ? 'end' : 'start', v: 'mid', enter: fade(d + 0.3), attrs: { transform: `rotate(${(turn[i] - (flip ? 270 : 90)).toFixed(2)} ${q.x.toFixed(2)} ${q.y.toFixed(2)})` } });
    });
  },
});
