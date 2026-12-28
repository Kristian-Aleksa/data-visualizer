import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import type { ChartData, Field, Row, Settings } from '../../core/types';
import { attachLiveDrag, buildGraph, d3Engine, edgePath, fitTransform, hasPositions, positionsAt, readFit, simulate, withPositions, type GLink, type GNode, type SimParams } from '../shared/forcegraph';
import { D3_FORCE } from '../shared/notices';
import { clip, col, el, flag, hue, label, live, num, progress, shade, words } from '../shared/kit';

const SETTLE = 3.2;
const first = ['Ada', 'Ben', 'Cleo', 'Dev', 'Esme', 'Femi', 'Gus', 'Hana', 'Ivo', 'Jun', 'Kit', 'Lena', 'Milo', 'Nia', 'Otis', 'Pia', 'Quin', 'Rosa', 'Sol', 'Tess', 'Uma', 'Vik', 'Wren', 'Yara', 'Zeb'];
const clubs: [string, number][] = [['Choir', 27], ['Rowing', 21], ['Pottery', 24], ['Chess', 15], ['Cycling', 26], ['Theatre', 19], ['Beekeeping', 13], ['Radio', 22]];
/** Eight clubs and their members; some people are friends inside a club, a few across clubs. */
function town(): ChartData {
  const nodes: Row[] = [], links: Row[] = [], people: { id: string; c: number }[] = [];
  clubs.forEach(([club, size], c) => {
    nodes.push({ id: club, group: club, value: size * 3, type: 'hub', x: null, y: null });
    for (let i = 0; i < size; i++) {
      const n = people.length, id = `${first[n % first.length]} ${'BCDFGHKLMNPRSTVW'[Math.floor(n / first.length) + c]}.`, value = Math.round(2 + noise(n, 230) ** 2.4 * 34);
      nodes.push({ id, group: club, value, type: 'member', x: null, y: null });
      links.push({ source: club, target: id, weight: null });
      if (i > 2 && noise(n, 231) > 0.72) links.push({ source: id, target: people[n - 1 - Math.floor(noise(n, 232) * 3)].id, weight: null });
      people.push({ id, c });
    }
  });
  for (let k = 0; k < 40; k++) {
    const a = people[Math.floor(noise(k, 233) * people.length)], b = people[Math.floor(noise(k, 234) * people.length)];
    if (a.c !== b.c) links.push({ source: a.id, target: b.id, weight: null });
  }
  for (const [a, b, weight] of [['Choir', 'Theatre', 9], ['Theatre', 'Radio', 7], ['Rowing', 'Cycling', 8], ['Pottery', 'Beekeeping', 4], ['Chess', 'Radio', 5], ['Choir', 'Pottery', 3], ['Cycling', 'Beekeeping', 2], ['Chess', 'Cycling', 3], ['Rowing', 'Choir', 4]] as const) links.push({ source: a, target: b, weight });
  return { nodes, links };
}
const params = (s: Settings, w: number, h: number): SimParams => ({ repulsion: Number(s.repulsion), linkMin: Number(s.linkMin), linkMax: Math.max(Number(s.linkMin), Number(s.linkMax)), longLink: Number(s.longLink), gravity: Number(s.gravity), friction: Number(s.friction), ticks: Number(s.ticks), seed: Number(s.seed), startBox: [w, h] });
const size = (s: Settings, n: GNode) => Math.max(0.5, n.hub ? Number(s.hubSize) + Math.sqrt(n.value) * Number(s.hubScale) : Number(s.serviceSize) + Math.sqrt(n.value) * Number(s.serviceScale)) / 2;
const bow = (s: Settings, l: GLink) => (l.kind === 'backbone' ? Number(s.backboneCurve) : l.kind === 'cross' ? Number(s.crossCurve) : 0);
const clear: Field = { key: 'clearPositions', label: 'Clear dragged positions', group: 'options', section: 'Physics', type: 'action', enabled: (d) => hasPositions(d), run: (d) => ({ data: { ...d, nodes: (d.nodes ?? []).map((r) => ({ ...r, x: null, y: null })) } }) };

export default defineChart({
  id: 'N01',
  name: 'Constellations',
  family: 'networks',
  kinds: ['network'],
  description: 'Hundreds of dots gather around their hubs; drag a dot and the whole sky answers. Zoom and pan.',
  card: { width: 1060, chartHeight: 620, dark: true },
  size: { w: 1000, h: 620, responsive: true },
  dataSchema: { tables: [
    { key: 'nodes', label: 'Nodes', minRows: 2, maxRows: 600, columns: [col('id', 'ID', 't', 'id'), col('group', 'Group', 't', 'group', { required: false }), col('value', 'Value', 'n', 'size', { min: 0 }), col('type', 'Type', 't', undefined, { required: false, help: '“hub” marks a group’s centre.' }), col('x', 'X', 'n', 'x', { required: false, help: 'Filled in when you drag.' }), col('y', 'Y', 'n', 'y', { required: false })] },
    { key: 'links', label: 'Links', minRows: 0, maxRows: 2400, columns: [col('source', 'From (ID)', 't', 'source'), col('target', 'To (ID)', 't', 'target'), col('weight', 'Weight', 'n', 'weight', { required: false })] },
  ] },
  defaultData: town(),
  text: { title: 'The town, seen through its clubs', subtitle: 'One dot per member, bigger for those who turn up more. Drag a dot, scroll to zoom.', source: 'Sample data' },
  fields: [
    num('repulsion', 'Repulsion', 5, 400, 1, 34, { section: 'Physics' }),
    num('linkMin', 'Shortest link', 1, 120, 1, 26, { section: 'Physics', unit: 'px' }),
    num('linkMax', 'Longest link', 2, 200, 1, 58, { section: 'Physics', unit: 'px' }),
    num('longLink', 'Hub-to-hub distance', 10, 400, 1, 150, { section: 'Physics', unit: 'px' }),
    num('gravity', 'Gravity', 0, 1, 0.01, 0.07, { section: 'Physics' }),
    num('friction', 'Friction', 0.02, 0.95, 0.01, 0.6, { section: 'Physics' }),
    num('ticks', 'Physics steps', 60, 1000, 10, 320, { section: 'Physics' }),
    num('seed', 'Layout variation', 1, 999, 1, 12, { section: 'Physics' }),
    flag('autoFit', 'Shrink to fit the artboard', true, { section: 'Physics' }),
    clear,
    num('hubSize', 'Hub base size', 2, 80, 0.5, 13, { section: 'Dots', unit: 'px' }),
    num('hubScale', 'Hub growth per value', 0, 6, 0.1, 1.5, { section: 'Dots' }),
    num('serviceSize', 'Dot base size', 0.5, 40, 0.5, 3.5, { section: 'Dots', unit: 'px' }),
    num('serviceScale', 'Dot growth per value', 0, 6, 0.1, 1.7, { section: 'Dots' }),
    num('hubBorder', 'Hub ring width', 0, 8, 0.5, 3, { section: 'Dots', unit: 'px' }),
    flag('hubLabels', 'Hub names', true, { section: 'Names' }),
    num('hubLabelSize', 'Hub name size', 4, 30, 0.5, 14, { section: 'Names', unit: 'px' }),
    num('spokeWidth', 'Spoke width', 0.1, 6, 0.1, 0.8, { section: 'Links', unit: 'px' }),
    num('spokeScale', 'Spoke growth per value', 0, 0.4, 0.01, 0.02, { section: 'Links' }),
    num('backboneWidth', 'Hub-to-hub width', 0.1, 10, 0.1, 1.2, { section: 'Links', unit: 'px' }),
    num('backboneScale', 'Hub-to-hub growth per weight', 0, 8, 0.05, 0.45, { section: 'Links' }),
    num('thinWidth', 'Other link width', 0.1, 6, 0.1, 0.7, { section: 'Links', unit: 'px' }),
    num('spokeOpacity', 'Spoke opacity', 0, 1, 0.05, 0.4, { section: 'Links' }),
    num('intraOpacity', 'Within-group opacity', 0, 1, 0.05, 0.4, { section: 'Links' }),
    num('backboneOpacity', 'Hub-to-hub opacity', 0, 1, 0.05, 0.5, { section: 'Links' }),
    num('crossOpacity', 'Across-group opacity', 0, 1, 0.05, 0.22, { section: 'Links' }),
    num('backboneCurve', 'Hub-to-hub curve', -0.6, 0.6, 0.02, 0.14, { section: 'Links' }),
    num('crossCurve', 'Across-group curve', -0.6, 0.6, 0.02, -0.2, { section: 'Links' }),
    words('tipSuffix', 'Tooltip unit', 'evenings a year', { section: 'Wording' }),
  ],
  supports: { drag: true, zoom: true },
  paletteNeeds: ['sequential'],
  interactions: ['tooltip', 'hover-highlight', 'drag', 'zoom-pan'],
  animation: 'self',
  naturalDuration: () => SETTLE,
  notices: [D3_FORCE],
  validate: (d) => buildGraph(d).issues.slice(0, 20),
  draw(ctx) {
    const { model } = buildGraph(ctx.data), sim = simulate(model, params(ctx.s, ctx.w, ctx.h)), radii = model.nodes.map((n) => size(ctx.s, n)), names = ctx.bool('hubLabels');
    // dragged layouts are saved in px from the middle, so they are drawn as they are
    const fit = hasPositions(ctx.data) ? { scale: 1, ox: ctx.w / 2, oy: ctx.h / 2 } : fitTransform(sim.frames[sim.frames.length - 1], radii.map((r) => r + 3), ctx.w, ctx.h, 10, ctx.bool('autoFit'));
    const p = progress(ctx, 0, SETTLE, (t) => t), pos = positionsAt(sim, p), X = (i: number) => fit.ox + pos[2 * i] * fit.scale, Y = (i: number) => fit.oy + pos[2 * i + 1] * fit.scale;
    const tone = (g: number) => (ctx.spot ? shade(ctx, 1.6 + (g % 4) * 0.8, 6) : hue(ctx, g)), view = el(ctx.root, 'g', { 'data-cs-viewport': 1, 'data-cs-fit': `${fit.scale} ${fit.ox} ${fit.oy} ${ctx.w} ${ctx.h}` });
    const kinds = { spoke: 'spokeOpacity', intra: 'intraOpacity', backbone: 'backboneOpacity', cross: 'crossOpacity' }, under = el(view, 'g'), over = el(view, 'g'), biggest = model.nodes.reduce((m, n, i) => (n.hub && n.value > (model.nodes[m]?.hub ? model.nodes[m].value : -1) ? i : m), -1);
    model.links.forEach((l, k) => {
      const a = model.nodes[l.s], b = model.nodes[l.t], leaf = a.hub ? b : a, wide = l.kind === 'spoke' ? ctx.num('spokeWidth') + leaf.value * ctx.num('spokeScale') : l.kind === 'backbone' ? ctx.num('backboneWidth') + (l.weight ?? 0) * ctx.num('backboneScale') : ctx.num('thinWidth');
      el(under, 'path', { d: edgePath(X(l.s), Y(l.s), X(l.t), Y(l.t), bow(ctx.s, l)), fill: 'none', stroke: l.kind === 'backbone' ? ctx.c.soft : l.kind === 'cross' ? ctx.c.faint : tone(leaf.gi), 'stroke-width': ctx.sw(wide), 'stroke-opacity': ctx.num(kinds[l.kind]), 'stroke-linecap': 'round', class: 'cs-glow', 'data-cs-link': k, 'data-cs-rel': `m${l.s} m${l.t}`, style: `--cs-glow:${ctx.c.ink};--cs-glow-o:.8;--cs-dim:.05` });
    });
    const grow = Math.min(1, p * 4);
    model.nodes.forEach((n, i) => {
      const near = [i, ...model.neighbors[i]].map((k) => `m${k}`).join(' '), color = ctx.spot && i === biggest ? ctx.c.accent : tone(n.gi), ring = n.hub ? ctx.num('hubBorder') : 0, r = radii[i] * grow;
      live(el(over, 'circle', { cx: X(i), cy: Y(i), r: Math.max(0.3, r - ring / 2), fill: n.hub ? ctx.c.card : color, stroke: ring > 0 ? color : undefined, 'stroke-width': ring || undefined, 'data-cs-node': i, 'data-cs-drag': 1, 'data-cs-rel': near }), i, `${n.id}${n.hub ? '' : `, ${n.group}`}\n${n.hub ? `${ctx.fmt(model.neighbors[i].filter((k) => !model.nodes[k].hub).length)} linked` : `${ctx.fmt(n.value)} ${ctx.str('tipSuffix')}`}`);
    });
    // names of the small dots, shown while the pointer is on one (live views only)
    model.nodes.forEach((n, i) => {
      if (n.hub && names) return;
      const dy = -(radii[i] + 8);
      label(ctx, view, X(i), Y(i) + dy, n.id, { size: 12, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 4, attrs: { class: 'cs-hover-label', 'data-cs-ui': 1, 'data-cs-label': i, 'data-cs-dx': 0, 'data-cs-dy': dy, 'data-cs-rel': `m${i}` } });
    });
    if (names) model.nodes.forEach((n, i) => {
      if (!n.hub) return;
      const s = ctx.num('hubLabelSize'), dy = radii[i] + 5 + ctx.fs(s) * 0.76, near = [i, ...model.neighbors[i]].map((k) => `m${k}`).join(' ');
      label(ctx, view, X(i), Y(i) + dy, clip(ctx, n.id, 160, s, 600), { size: s, weight: 600, fill: ctx.c.ink, at: 'middle', halo: 4, attrs: { 'data-cs-label': i, 'data-cs-dx': 0, 'data-cs-dy': dy, 'data-cs-rel': near, 'pointer-events': 'none', opacity: p < 0.35 ? 0 : p < 0.7 ? (p - 0.35) / 0.35 : undefined } });
    });
  },
  interact(api) {
    if (!api.enabled.drag) return undefined;
    const { model } = buildGraph(api.data), f = readFit(api.svg), p = params(api.settings, f.w, f.h), sim = simulate(model, p);
    return attachLiveDrag({
      svg: api.svg, model, engine: d3Engine(model, p, 0.06), final: sim.frames[sim.frames.length - 1], fit: () => readFit(api.svg), radii: model.nodes.map((n) => size(api.settings, n)), curve: (l) => bow(api.settings, l), onStart: () => api.finish(),
      onSettled: (at, fit) => {
        const g = readFit(api.svg);
        api.commitData?.(withPositions(api.data, model, at, fit, g.w, g.h));
      },
    });
  },
});
