import { hierarchy } from 'd3-hierarchy';
import { defineChart } from '../../core/define';
import type { ChartData, Issue } from '../../core/types';
import { col, el, hue, label, live, num, progress, textWidth, peak } from '../shared/kit';
import { D3_HIERARCHY } from '../shared/notices';

interface Leaf { name: string; kids: Leaf[] }
/** Name + parent rows → one tree. Rows that never reach the root are reported. */
function grow(data: ChartData): { root: Leaf | null; issues: Issue[] } {
  const rows = (data.rows ?? []).map((r, row) => ({ row, name: String(r.name ?? '').trim(), parent: String(r.parent ?? '').trim() })), issues: Issue[] = [], by = new Map<string, Leaf>();
  const kept = rows.filter((r) => {
    if (by.has(r.name)) return issues.push({ table: 'rows', row: r.row, column: 'name', message: `Row ${r.row + 1}: “${r.name}” is already in the tree.` }) < 0;
    by.set(r.name, { name: r.name, kids: [] });
    return true;
  });
  const top = kept.find((r) => !r.parent) ?? kept.find((r) => !by.has(r.parent));
  if (!top) return { root: null, issues: [{ message: 'One row needs an empty Parent: that is where the tree starts.', fatal: true }] };
  for (const r of kept) if (r !== top) by.get(r.parent)?.kids.push(by.get(r.name)!);
  const seen = new Set<Leaf>(), visit = (n: Leaf) => {
    if (seen.has(n)) return;
    seen.add(n);
    n.kids.forEach(visit);
  };
  visit(by.get(top.name)!);
  for (const r of kept) if (!seen.has(by.get(r.name)!)) issues.push({ table: 'rows', row: r.row, column: 'parent', message: `Row ${r.row + 1}: “${r.name}” isn’t connected to the tree${r.parent ? ` (parent “${r.parent}”)` : ''}.` });
  return { root: by.get(top.name)!, issues };
}

const demo: Record<string, string[]> = { '': ['Festival'], Festival: ['Music', 'Food', 'Site', 'People'], Music: ['Main stage', 'Tent', 'Buskers', 'Late set'], Food: ['Street stalls', 'Bar', 'Tea garden'], Site: ['Power', 'Toilets', 'Lighting', 'Signs'], People: ['Volunteers', 'First aid', 'Stewards'] };

export default defineChart({
  id: 'H05',
  name: 'Bracket Tree',
  family: 'headline',
  kinds: ['hierarchy'],
  description: 'A left-to-right tree on squared brackets, each branch in its own colour.',
  card: { width: 700, chartHeight: 370 },
  size: { w: 640, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 300, columns: [col('name', 'Name', 't', 'id'), col('parent', 'Parent', 't', 'parent', { required: false, help: 'Leave empty for the starting point.' })] }] },
  defaultData: { rows: Object.entries(demo).flatMap(([parent, kids]) => kids.map((name) => ({ name, parent: parent || null }))) },
  text: { title: 'Everything a small festival needs', subtitle: 'The planning board, from the whole down to the jobs', source: 'Sample data' },
  fields: [
    num('dotSize', 'Dot size', 0, 40, 0.5, 7, { section: 'Branches', unit: 'px' }),
    num('groupGap', 'Gap between groups', 1, 6, 0.1, 1.5, { section: 'Branches', unit: '× row' }),
    num('lineWidth', 'Line width', 0, 10, 0.1, 1.8, { section: 'Branches', unit: 'px' }),
    num('curve', 'Corner rounding', 0, 1, 0.05, 0.6, { section: 'Branches' }),
    num('rootLabelSize', 'Root name size', 6, 40, 0.5, 17, { section: 'Names', unit: 'px' }),
    num('nodeLabelSize', 'Other names size', 6, 30, 0.5, 12, { section: 'Names', unit: 'px' }),
    num('labelDistance', 'Name distance', 0, 40, 1, 8, { section: 'Names', unit: 'px' }),
    num('marginLeft', 'Left margin', 0, 300, 1, 0, { section: 'Margins', unit: 'px' }),
    num('marginRight', 'Right margin', 0, 300, 1, 0, { section: 'Margins', unit: 'px', help: 'Added to the room the names need.' }),
    num('marginTop', 'Top margin', 0, 150, 1, 4, { section: 'Margins', unit: 'px' }),
    num('marginBottom', 'Bottom margin', 0, 150, 1, 4, { section: 'Margins', unit: 'px' }),
  ],
  supports: { dataLabels: true },
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: () => 1.8,
  notices: [D3_HIERARCHY],
  validate: (d) => grow(d).issues,
  draw(ctx) {
    const src = grow(ctx.data).root;
    if (!src) return;
    const root = hierarchy(src, (d) => d.kids), leaves = root.leaves(), depth = Math.max(1, root.height), named = ctx.bool('dataLabels');
    const size = Math.min(ctx.num('nodeLabelSize'), Math.max(5, ((ctx.h - ctx.num('marginTop') - ctx.num('marginBottom')) / leaves.length) * 0.92)), gap = ctx.num('labelDistance') + ctx.num('dotSize') / 2;
    let row = 0;
    const spot = new Map<unknown, number>();
    leaves.forEach((l, i) => {
      if (i) row += l.parent === leaves[i - 1].parent ? 1 : ctx.num('groupGap');
      spot.set(l, row);
    });
    const y0 = ctx.num('marginTop') + ctx.fs(size) * 0.6, y1 = ctx.h - ctx.num('marginBottom') - ctx.fs(size) * 0.6;
    root.eachAfter((n) => n.children && spot.set(n, (spot.get(n.children[0])! + spot.get(n.children[n.children.length - 1])!) / 2));
    const Y = (n: unknown) => (row ? y0 + (spot.get(n)! / row) * (y1 - y0) : ctx.h / 2);
    const rootW = named ? textWidth(ctx, src.name, ctx.num('rootLabelSize'), 600) + gap : 0, tail = named ? peak(leaves.map((l) => textWidth(ctx, l.data.name, size))) + gap : 0;
    const x0 = ctx.num('marginLeft') + rootW + 4, x1 = Math.max(x0 + 40, ctx.w - ctx.num('marginRight') - tail - 4), X = (d: number) => x0 + ((x1 - x0) * d) / depth;
    const branch = (n: typeof root): number => {
      let k = n;
      while (k.depth > 1) k = k.parent!;
      return (root.children ?? []).indexOf(k);
    };
    const tint = (n: typeof root) => (n.depth === 0 ? ctx.c.ink : ctx.spot ? (branch(n) === 0 ? ctx.c.accent : ctx.c.series[branch(n) % 3]) : hue(ctx, branch(n)));
    const path = (n: typeof root) => n.ancestors().map((a) => `m${root.descendants().indexOf(a)}`), nodes = root.descendants();
    nodes.forEach((n, i) => {
      const at = ((n.depth - 1) / depth) * 1.1, p = progress(ctx, Math.max(0, at), 0.7), x = X(n.depth), y = Y(n), color = tint(n);
      const kin = [...new Set([...path(n), ...n.descendants().map((d) => `m${nodes.indexOf(d)}`)])].join(' ');
      if (n.parent && ctx.num('lineWidth') > 0) {
        const px = X(n.parent.depth), py = Y(n.parent), mx = px + (x - px) * 0.42, dy = y - py, r = Math.min(Math.abs(dy) / 2, (x - px) * 0.3, 16) * ctx.num('curve') * 1.6, q = Math.min(r, Math.abs(dy) / 2), s = Math.sign(dy);
        const len = x - px + Math.abs(dy);
        el(ctx.root, 'path', { d: `M${px} ${py}H${mx - q}Q${mx} ${py} ${mx} ${py + s * q}V${y - s * q}Q${mx} ${y} ${mx + q} ${y}H${x}`, fill: 'none', stroke: color, 'stroke-width': ctx.sw(ctx.num('lineWidth')), 'stroke-dasharray': p < 1 ? `${len * p} ${len}` : undefined, opacity: p <= 0 ? 0 : undefined, 'data-cs-rel': kin });
      }
      const g = live(el(ctx.root, 'g', { opacity: p < 1 ? Math.max(0, p * 2 - 1) : undefined, 'data-cs-rel': kin }), i, `${n.data.name}${n.children ? `: ${n.leaves().length} ${n.leaves().length === 1 ? 'item' : 'items'}` : n.parent ? `, part of ${n.parent.data.name}` : ''}`);
      const d = ctx.num('dotSize') * (n.depth === 0 ? 1.5 : n.children ? 1.2 : 0.85);
      if (d > 0) el(g, 'rect', { x: x - d / 2, y: y - d / 2, width: d, height: d, rx: d * 0.28, fill: n.children ? color : ctx.c.card, stroke: n.children ? undefined : color, 'stroke-width': n.children ? undefined : ctx.sw(1.3) });
      if (!named) return;
      if (n.depth === 0) label(ctx, g, x - gap, y, n.data.name, { size: ctx.num('rootLabelSize'), weight: 600, fill: ctx.c.ink, at: 'end', v: 'mid' });
      else if (n.children) label(ctx, g, x, y - d / 2 - 5, n.data.name, { size: Math.min(ctx.num('nodeLabelSize'), 14), weight: 600, fill: ctx.c.ink, at: 'middle', halo: 4 });
      else label(ctx, g, x + gap, y, n.data.name, { size, v: 'mid', fill: ctx.c.soft });
    });
  },
});
