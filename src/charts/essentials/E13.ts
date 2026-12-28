import { hierarchy, treemap, treemapSquarify } from 'd3-hierarchy';
import { mix } from '../../core/color';
import { defineChart } from '../../core/define';
import { clip, col, el, flag, hue, label, live, N, num, onFill, pop, settle, uniq, words } from '../shared/kit';
import { D3_HIERARCHY } from '../shared/notices';

type Item = { name: string; v: number; group?: number; children?: Item[] };
const demo: [string, string, number][] = [['Stage', 'Orchestra', 310], ['Stage', 'Singers', 240], ['Stage', 'Dancers', 130], ['Stage', 'Sets', 95], ['House', 'Ushers', 150], ['House', 'Box office', 85], ['House', 'Bar', 70], ['House', 'Cleaning', 45], ['Outreach', 'School visits', 120], ['Outreach', 'Open days', 60], ['Outreach', 'Podcast', 35]];

export default defineChart({
  id: 'E13',
  name: 'Grouped Treemap',
  family: 'essentials',
  kinds: ['hierarchy', 'part-to-whole'],
  description: 'Tiles sized by value inside titled groups, each group in its own colour.',
  card: { width: 960, chartHeight: 380 },
  size: { w: 900, h: 380, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 200, columns: [col('group', 'Group', 't', 'parent'), col('label', 'Item', 't', 'label'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo.map(([group, label, value]) => ({ group, label, value })) },
  text: { title: 'Where the opera spends its hours', subtitle: 'Staff hours per week by department and team', source: 'Sample data' },
  fields: [
    num('squareRatio', 'Box shape', 1, 4, 0.1, 1.3, { section: 'Tiles', help: '1 aims for squares, higher for wide boxes.' }),
    flag('sortByValue', 'Largest first', true, { section: 'Tiles' }),
    num('groupGap', 'Gap between groups', 0, 30, 1, 14, { section: 'Tiles', unit: 'px' }),
    num('groupBorder', 'Group border', 0, 20, 1, 0, { section: 'Tiles', unit: 'px' }),
    num('itemGap', 'Gap between items', 0, 20, 0.5, 3, { section: 'Tiles', unit: 'px' }),
    num('itemBorder', 'Item inset', 0, 12, 0.5, 0, { section: 'Tiles', unit: 'px' }),
    num('itemRadius', 'Corner rounding', 0, 30, 1, 5, { section: 'Tiles', unit: 'px' }),
    num('bandHeight', 'Group title height', 0, 60, 1, 26, { section: 'Group titles', unit: 'px' }),
    num('bandPadding', 'Title indent', 0, 40, 1, 0, { section: 'Group titles', unit: 'px' }),
    num('bandSize', 'Title size', 6, 24, 0.5, 13, { section: 'Group titles', unit: 'px' }),
    flag('showPercent', 'Add each group’s share', true, { section: 'Group titles' }),
    num('itemLabelSize', 'Item label size', 6, 28, 0.5, 13, { section: 'Item labels', unit: 'px' }),
    num('labelPadX', 'Label indent', 0, 40, 1, 11, { section: 'Item labels', unit: 'px' }),
    num('labelPadY', 'Label top padding', 0, 40, 1, 10, { section: 'Item labels', unit: 'px' }),
    num('lineHeight', 'Label line height', 8, 40, 1, 17, { section: 'Item labels', unit: 'px' }),
    words('valueUnit', 'Value unit (labels)', ' h', { section: 'Wording' }),
    words('measure', 'Unit in words (tooltips)', 'hours a week', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true },
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  notices: [D3_HIERARCHY],
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ g: String(r.group), name: String(r.label), v: Math.max(0, N(r.value)) })), groups = uniq(rows.map((r) => r.g));
    const root = hierarchy<Item>({ name: '', v: 0, children: groups.map((g, i) => ({ name: g, v: 0, group: i, children: rows.filter((r) => r.g === g).map((r) => ({ name: r.name, v: r.v, group: i })) })) }).sum((d) => (d.children ? 0 : d.v));
    if (ctx.bool('sortByValue')) root.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    const titles = ctx.bool('categoryLabels'), band = titles ? ctx.num('bandHeight') : 0, all = root.value || 1, edge = ctx.num('groupBorder');
    const laid = treemap<Item>().size([ctx.w, ctx.h]).tile(treemapSquarify.ratio(ctx.num('squareRatio'))).paddingInner((n) => (n.depth === 0 ? ctx.num('groupGap') : ctx.num('itemGap'))).paddingTop((n) => (n.depth === 1 ? band + edge : 0)).paddingLeft((n) => (n.depth === 1 ? edge : 0)).paddingRight((n) => (n.depth === 1 ? edge : 0)).paddingBottom((n) => (n.depth === 1 ? edge : 0))(root);
    const biggest = laid.leaves().reduce((a, b) => ((b.value ?? 0) > (a.value ?? 0) ? b : a));
    (laid.children ?? []).forEach((g, gi) => {
      const gw = g.x1 - g.x0, base = ctx.spot ? ctx.c.series[gi % 3] : hue(ctx, g.data.group ?? gi), title = `${g.data.name}${ctx.bool('showPercent') ? `  ${Math.round(((g.value ?? 0) / all) * 100)}%` : ''}`;
      if (edge > 0) el(ctx.root, 'rect', { x: g.x0, y: g.y0 + band, width: gw, height: Math.max(0, g.y1 - g.y0 - band), rx: ctx.num('itemRadius') + 2, fill: ctx.c.wash }, pop(gi * 0.08));
      if (titles && band > 6) label(ctx, ctx.root, g.x0 + ctx.num('bandPadding'), g.y0 + band / 2 - 2, clip(ctx, title, gw - ctx.num('bandPadding') - 4, ctx.num('bandSize'), 600), { size: ctx.num('bandSize'), weight: 600, fill: ctx.c.ink, v: 'mid', enter: settle(gi * 0.1) });
      const kids = g.children ?? [], most = Math.max(...kids.map((k) => k.value ?? 0), 1e-9);
      kids.forEach((k, i) => {
        const inset = ctx.num('itemBorder'), x = k.x0 + inset, y = k.y0 + inset, w = Math.max(0, k.x1 - k.x0 - inset * 2), h = Math.max(0, k.y1 - k.y0 - inset * 2), v = k.value ?? 0;
        const fill = ctx.spot && k === biggest ? ctx.c.accent : mix(base, ctx.c.card, 0.5 * (1 - v / most));
        const cell = live(el(ctx.root, 'g'), `g${gi}`, `${g.data.name}, ${k.data.name}: ${ctx.fmt(v)} ${ctx.str('measure')}`);
        el(cell, 'rect', { x, y, width: w, height: h, rx: Math.min(ctx.num('itemRadius'), w / 2, h / 2), fill }, pop(gi * 0.1 + i * 0.05, 0.5));
        const size = ctx.num('itemLabelSize'), px = ctx.num('labelPadX'), py = ctx.num('labelPadY'), room = w - px * 2, tone = onFill(ctx, fill), wide = clip(ctx, k.data.name, room, size, 600);
        if (!titles || room < 20 || wide.length < 4 && wide !== k.data.name || h < py + ctx.fs(size)) return;
        label(ctx, cell, x + px, y + py, wide, { size, weight: 600, fill: tone, v: 'top', enter: settle(0.3 + gi * 0.1 + i * 0.05, 6) });
        if (ctx.bool('dataLabels') && h > py + ctx.num('lineHeight') + ctx.fs(size)) label(ctx, cell, x + px, y + py + ctx.num('lineHeight'), clip(ctx, `${ctx.fmt(v)}${ctx.str('valueUnit')}`, room, size - 1, 400), { size: Math.max(6, size - 1), weight: 400, fill: tone, v: 'top', attrs: { 'fill-opacity': 0.8 }, enter: settle(0.35 + gi * 0.1 + i * 0.05, 6) });
      });
    });
  },
});
