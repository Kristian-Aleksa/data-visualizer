import { defineChart } from '../../core/define';
import type { ChartData, Field, Settings } from '../../core/types';
import { col, el, label, live, num, flag, peak, progress, shade, words } from '../shared/kit';
import { attachLiveDrag, buildGraph, d3Engine, edgePath, fitTransform, hasPositions, positionsAt, readFit, simulate, withPositions, type SimParams } from '../shared/forcegraph';
import { D3_FORCE } from '../shared/notices';

const guests: [string, number][] = [['Bakery', 26], ['Fishmonger', 19], ['Florist', 12], ['Brewery', 31], ['Dairy', 24], ['Butcher', 17], ['Beekeeper', 8], ['Roastery', 28], ['Mill', 11], ['Orchard', 21], ['Cheesemaker', 14], ['Chocolatier', 9]];
const HUB = 'Market hall';
const params = (s: Settings, w: number, h: number): SimParams => ({ repulsion: Number(s.repulsion), linkMin: Number(s.linkLength) * 0.8, linkMax: Number(s.linkLength) * 1.25, longLink: Number(s.linkLength) * 1.5, gravity: Number(s.gravity), friction: Number(s.friction), ticks: Number(s.ticks), seed: Number(s.seed), startBox: [w, h] });
// every node shares one group so the physics treats side links as neighbours
const graphOf = (d: ChartData) => buildGraph({ ...d, nodes: (d.nodes ?? []).map((r) => ({ ...r, group: 'all' })) });
const radius = (s: Settings, v: number, hub: boolean) => Math.max(1, Number(s.dotBase) + v * Number(s.dotPerUnit)) * (hub ? 1.15 : 1);

export default defineChart({
  id: 'H09',
  name: 'Hub & Orbit',
  family: 'headline',
  kinds: ['network'],
  description: 'A hub and its partners settle into orbit; drag any of them and the rest respond.',
  card: { width: 700, chartHeight: 390, dark: true },
  size: { w: 640, h: 390, responsive: true },
  dataSchema: { tables: [
    { key: 'nodes', label: 'Nodes', minRows: 1, maxRows: 150, columns: [col('id', 'ID', 't', 'id'), col('value', 'Value', 'n', 'size', { min: 0 }), col('type', 'Type', 't', undefined, { required: false, help: '“hub” marks the centre.' }), col('x', 'X', 'n', 'x', { required: false }), col('y', 'Y', 'n', 'y', { required: false })] },
    { key: 'links', label: 'Links', minRows: 0, maxRows: 1000, columns: [col('source', 'From (ID)', 't', 'source'), col('target', 'To (ID)', 't', 'target'), col('weight', 'Weight', 'n', 'weight', { required: false, min: 0 })] },
  ] },
  defaultData: {
    nodes: [{ id: HUB, value: 60, type: 'hub', x: null, y: null }, ...guests.map(([id, value]) => ({ id, value, type: null, x: null, y: null }))],
    links: [...guests.map(([target, weight]) => ({ source: HUB, target, weight })), ...[['Mill', 'Bakery', 9], ['Dairy', 'Cheesemaker', 7], ['Orchard', 'Brewery', 5], ['Beekeeper', 'Chocolatier', 3], ['Roastery', 'Chocolatier', 4]].map(([source, target, weight]) => ({ source, target, weight }))] as ChartData[string],
  },
  text: { title: 'Everyone trades through the market hall', subtitle: 'Deliveries per week between the hall and its producers. Drag a dot to pull the web.', source: 'Sample data' },
  fields: [
    num('repulsion', 'Repulsion', 0, 1000, 5, 420, { section: 'Layout' }),
    num('linkLength', 'Link length', 1, 300, 1, 105, { section: 'Layout', unit: 'px' }),
    num('gravity', 'Gravity', 0, 1, 0.01, 0.06, { section: 'Layout' }),
    num('friction', 'Friction', 0.02, 0.95, 0.01, 0.6, { section: 'Layout' }),
    num('ticks', 'Physics steps', 60, 1000, 10, 260, { section: 'Layout' }),
    num('seed', 'Layout variation', 1, 999, 1, 29, { section: 'Layout' }),
    flag('autoFit', 'Shrink to fit the artboard', true, { section: 'Layout' }),
    num('margin', 'Edge margin', 0, 100, 1, 18, { section: 'Layout', unit: 'px' }),
    clearButton(),
    num('dotBase', 'Dot base size', 0, 60, 0.5, 6, { section: 'Dots', unit: 'px' }),
    num('dotPerUnit', 'Dot growth per value', 0, 5, 0.05, 0.45, { section: 'Dots', unit: 'px' }),
    num('brightFrom', 'Bright dots from value', -1e9, 1e9, 1, 20, { section: 'Dots' }),
    num('labelDistance', 'Name distance', 0, 40, 1, 6, { section: 'Names', unit: 'px' }),
    num('hubLabelSize', 'Hub name size', 4, 30, 0.5, 15, { section: 'Names', unit: 'px' }),
    num('nodeLabelSize', 'Other names size', 4, 30, 0.5, 11.5, { section: 'Names', unit: 'px' }),
    num('spokeMin', 'Thinnest hub link', 0, 10, 0.1, 0.8, { section: 'Links', unit: 'px' }),
    num('spokePerUnit', 'Hub link width per value', 0, 1, 0.01, 0.1, { section: 'Links', unit: 'px' }),
    num('sidePerUnit', 'Side link width per weight', 0, 1, 0.01, 0.2, { section: 'Links', unit: 'px' }),
    num('spokeOpacity', 'Hub link opacity', 0, 1, 0.05, 0.6, { section: 'Links' }),
    num('sideOpacity', 'Side link opacity', 0, 1, 0.05, 0.8, { section: 'Links' }),
    words('unit', 'Tooltip unit', 'deliveries', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, drag: true },
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight', 'drag'],
  animation: 'self',
  naturalDuration: () => 2.4,
  notices: [D3_FORCE],
  validate: (d) => graphOf(d).issues,
  draw(ctx) {
    const { model } = graphOf(ctx.data), sim = simulate(model, params(ctx.s, ctx.w, ctx.h)), end = sim.frames[sim.frames.length - 1], placed = hasPositions(ctx.data);
    const radii = model.nodes.map((n) => radius(ctx.s, n.value, n.hub)), names = ctx.bool('dataLabels');
    const fit = placed ? { scale: 1, ox: ctx.w / 2, oy: ctx.h / 2 } : fitTransform(end, radii.map((r) => r + (names ? 14 : 0)), ctx.w, ctx.h, ctx.num('margin'), ctx.bool('autoFit'));
    const p = ctx.time === Infinity ? 1 : progress(ctx, 0, 2.2, (t) => t), pos = positionsAt(sim, p), X = (i: number) => fit.ox + pos[2 * i] * fit.scale, Y = (i: number) => fit.oy + pos[2 * i + 1] * fit.scale;
    const view = el(ctx.root, 'g', { 'data-cs-viewport': 1, 'data-cs-fit': `${fit.scale} ${fit.ox} ${fit.oy} ${ctx.w} ${ctx.h}` }), hub = model.nodes.findIndex((n) => n.hub);
    // two quiet orbits behind the network
    if (hub >= 0) [0.62, 1].forEach((k) => el(view, 'circle', { cx: fit.ox + end[2 * hub] * fit.scale, cy: fit.oy + end[2 * hub + 1] * fit.scale, r: ctx.num('linkLength') * 1.3 * k * fit.scale, fill: 'none', stroke: ctx.c.grid, 'stroke-width': 1, opacity: p }));
    model.links.forEach((l, k) => {
      const spoke = model.nodes[l.s].hub || model.nodes[l.t].hub, leaf = model.nodes[l.s].hub ? l.t : l.s, w = l.weight ?? 1;
      const n = el(view, 'path', { d: edgePath(X(l.s), Y(l.s), X(l.t), Y(l.t), spoke ? 0 : 0.18), fill: 'none', stroke: spoke ? ctx.c.soft : ctx.spot ? ctx.c.series[1] : ctx.c.series[1], 'stroke-width': spoke ? ctx.num('spokeMin') + model.nodes[leaf].value * ctx.num('spokePerUnit') : Math.max(0.6, w * ctx.num('sidePerUnit')), 'stroke-opacity': spoke ? ctx.num('spokeOpacity') : ctx.num('sideOpacity'), 'stroke-dasharray': spoke ? undefined : '3 4', 'stroke-linecap': 'round', 'data-cs-link': k, 'data-cs-rel': `m${l.s} m${l.t}`, style: '--cs-dim:.08' });
      n.tip = `${model.nodes[l.s].id} and ${model.nodes[l.t].id}: ${ctx.fmt(w)} ${ctx.str('unit')}`;
    });
    const most = peak(model.nodes.filter((n) => !n.hub).map((n) => n.value), 1e-9);
    model.nodes.forEach((n, i) => {
      const near = [i, ...model.neighbors[i]].map((k) => `m${k}`).join(' '), r = radii[i] * Math.min(1, fit.scale + 0.15) * Math.min(1, p * 3), bright = n.value >= ctx.num('brightFrom');
      live(el(view, 'circle', { cx: X(i), cy: Y(i), r, fill: n.hub ? ctx.c.accent : bright ? shade(ctx, 3.4 + n.value / most, 6) : shade(ctx, 2.2, 6), stroke: ctx.c.card, 'stroke-width': 2, 'data-cs-node': i, 'data-cs-drag': 1, 'data-cs-rel': near }), i, `${n.id}: ${ctx.fmt(n.value)} ${ctx.str('unit')}`);
      if (!names) return;
      const dy = r + ctx.num('labelDistance') + ctx.fs(n.hub ? ctx.num('hubLabelSize') : ctx.num('nodeLabelSize')) * 0.75;
      label(ctx, view, X(i), Y(i) + dy, n.id, { size: n.hub ? ctx.num('hubLabelSize') : ctx.num('nodeLabelSize'), weight: n.hub ? 600 : 500, fill: n.hub || bright ? ctx.c.ink : ctx.c.soft, at: 'middle', halo: 3, attrs: { 'data-cs-label': i, 'data-cs-dx': 0, 'data-cs-dy': dy, 'data-cs-rel': near, 'pointer-events': 'none', opacity: p < 0.6 ? 0 : p < 1 ? (p - 0.6) / 0.4 : undefined } });
    });
  },
  interact(api) {
    if (!api.enabled.drag) return undefined;
    const { model } = graphOf(api.data), f = readFit(api.svg), p = params(api.settings, f.w, f.h), sim = simulate(model, p);
    return attachLiveDrag({
      svg: api.svg, model, engine: d3Engine(model, p, 0.35), final: sim.frames[sim.frames.length - 1], fit: () => readFit(api.svg), radii: model.nodes.map((n) => radius(api.settings, n.value, n.hub)),
      curve: (l) => (model.nodes[l.s].hub || model.nodes[l.t].hub ? 0 : 0.18), onStart: () => api.finish(),
      onSettled: (pos, fit) => {
        const g = readFit(api.svg);
        api.commitData?.(withPositions(api.data, model, pos, fit, g.w, g.h));
      },
    });
  },
});

function clearButton(): Field {
  return { key: 'clearPositions', label: 'Clear dragged positions', group: 'options', section: 'Layout', type: 'action', enabled: (d) => hasPositions(d), run: (d) => ({ data: { ...d, nodes: (d.nodes ?? []).map((r) => ({ ...r, x: null, y: null })) } }) };
}
