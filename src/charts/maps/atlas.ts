// The body both maps share: outlines coloured in five steps (or bubbles on a plain map), a ruler
// that explains the steps, and names that appear on hover. Placement lives in geo.ts, matching a
// row to a region in names.ts.

import type { ChartDef } from '../../core/chart';
import { mix } from '../../core/color';
import { defineChart } from '../../core/define';
import { formatNumber, numberFormatFrom } from '../../core/format';
import type { ChartData, Field, Issue, Settings } from '../../core/types';
import { col, el, fade, label, live, menu, num, onFill, peak, pop, shade, textWidth, words, type DrawContext } from '../shared/kit';
import { decodeRegions, projection, regionPath, type GeoLayout, type GeoRegion, type Projection, type SpecialArea } from './geo';
import type { NameBook } from './names';

export interface AtlasSpec {
  id: string;
  name: string;
  description: string;
  /** what one region is called: State, Country */
  region: string;
  regionHelp: string;
  outlines: [string, string[][]][];
  scale: number;
  insets?: Record<string, SpecialArea>;
  names: NameBook;
  card: { width: number; chartHeight: number };
  size: { w: number; h: number };
  text: { title: string; subtitle: string; source: string };
  /** region, value, and an optional label nudge */
  rows: [string, number, number?, number?][];
  steps: [number, number, number, number];
  border: number;
  labels: { count: number; size: number; text: string };
  bubble: number;
  tooltip: string;
  nothing: string;
  /** west, north, east, south */
  edges?: [number, number, number, number];
}

interface Placed { v: number; dx: number; dy: number }
const filled = (v: unknown) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));

/** Pair the rows with regions; what doesn't fit becomes a message for the data table. */
function pair(spec: AtlasSpec, regions: GeoRegion[], data: ChartData): { values: Map<string, Placed>; issues: Issue[] } {
  const known = new Set(regions.map((r) => r.name)), values = new Map<string, Placed>(), issues: Issue[] = [], met = new Set<string>();
  (data.rows ?? []).forEach((row, i) => {
    const typed = String(row.region ?? '').trim();
    if (!typed) return;
    const name = known.has(typed) ? typed : spec.names.find(typed), problem = !name || !known.has(name) ? `“${typed}” isn’t on this map, so it is left out.` : met.has(name) ? `“${typed}” is listed twice; the first row is used.` : null;
    if (problem) issues.push({ table: 'rows', row: i, column: 'region', message: problem });
    else {
      met.add(name!);
      if (filled(row.value)) values.set(name!, { v: Number(row.value), dx: Number(row.dx) || 0, dy: Number(row.dy) || 0 });
    }
  });
  return { values, issues };
}

/** The wording of the five steps: "under 10", "10 to 24", …, "80 and up". */
export function stepWords(at: number[], s: Settings): string[] {
  const nf = numberFormatFrom(s), say = (v: number) => formatNumber(v, nf), whole = at.every(Number.isInteger);
  return [`under ${say(at[0])}`, ...at.slice(1).map((b, i) => `${say(at[i])} to ${say(whole ? Math.max(at[i], b - 1) : b)}`), `${say(at[3])} and up`];
}

export function atlas(spec: AtlasSpec): ChartDef {
  let decoded: GeoRegion[] | null = null;
  const all = () => (decoded ??= decodeRegions(spec.outlines, spec.scale, spec.insets));
  // projecting thousands of points is slow, so the last few placements are kept
  const kept = new Map<string, { P: Projection; paths: string[] }>();
  const place = (L: GeoLayout) => {
    const key = JSON.stringify(L);
    let hit = kept.get(key);
    if (!hit) {
      const P = projection(all(), L);
      hit = { P, paths: all().map((r) => regionPath(r, P)) };
      if (kept.size > 6) kept.delete([...kept.keys()][0]);
      kept.set(key, hit);
    }
    return hit;
  };
  const bubbles = (s: Settings) => s.display === 'bubbles', any = 1e9, e = spec.edges;
  const fields: Field[] = [
    menu('display', 'Show values as', 'shaded:Shaded regions|bubbles:Bubbles', { section: 'Map' }),
    num('mapTop', 'Space above the map', 0, 200, 1, 10, { section: 'Map', unit: 'px' }),
    num('mapBottom', 'Space below the map', 0, 200, 1, 44, { section: 'Map', unit: 'px', help: 'Room for the legend. With the legend on top, the two spaces swap.' }),
    num('aspectScale', 'East–west squeeze', 0.3, 1.5, 0.01, 0.78, { section: 'Map', help: 'Width of a degree of longitude against latitude.' }),
    num('mapZoom', 'Zoom', 0.5, 4, 0.05, 1, { section: 'Map', unit: '×' }),
    num('borderWidth', 'Border width', 0, 5, 0.05, spec.border, { section: 'Map', unit: 'px' }),
    ...(e ? [
      num('boundWest', 'West edge', -360, 360, 1, e[0], { section: 'Map area', unit: '°' }),
      num('boundEast', 'East edge', -360, 360, 1, e[2], { section: 'Map area', unit: '°', help: 'Above 180 the map carries on past the date line.' }),
      num('boundNorth', 'North edge', -90, 90, 1, e[1], { section: 'Map area', unit: '°' }),
      num('boundSouth', 'South edge', -90, 90, 1, e[3], { section: 'Map area', unit: '°' }),
    ] : []),
    num('step1', 'Second shade from', -any, any, 1, spec.steps[0], { section: 'Shades' }),
    num('step2', 'Third shade from', -any, any, 1, spec.steps[1], { section: 'Shades' }),
    num('step3', 'Fourth shade from', -any, any, 1, spec.steps[2], { section: 'Shades' }),
    num('step4', 'Darkest shade from', -any, any, 1, spec.steps[3], { section: 'Shades' }),
    num('bubbleMax', 'Largest bubble', 2, 80, 0.5, spec.bubble, { section: 'Bubbles', unit: 'px', help: 'Areas follow the values.', when: bubbles }),
    num('bubbleMin', 'Smallest bubble', 0, 20, 0.5, 2, { section: 'Bubbles', unit: 'px', when: bubbles }),
    num('bubbleOpacity', 'Bubble opacity', 0.1, 1, 0.05, 0.85, { section: 'Bubbles', when: bubbles }),
    num('labelTop', 'Label the largest', 0, 60, 1, spec.labels.count, { section: 'Labels', unit: 'regions' }),
    words('labelText', 'Label wording', spec.labels.text, { section: 'Labels', help: '{code} is the short code, {name} the name, {v} the value.' }),
    num('mapLabelSize', 'Label size', 4, 24, 0.5, spec.labels.size, { section: 'Labels', unit: 'px' }),
    menu('labelStyle', 'Label colours', 'auto:Whatever reads best|light:Card colour, dark outline|dark:Text colour, light outline', { section: 'Labels' }),
    num('labelHalo', 'Label outline', 0, 8, 0.5, 2.5, { section: 'Labels', unit: 'px' }),
    num('hoverLabelSize', 'Name size on hover', 4, 24, 0.5, spec.labels.size + 1, { section: 'Labels', unit: 'px' }),
    num('legendSwatch', 'Swatch height', 2, 30, 0.5, 8, { section: 'Legend', unit: 'px' }),
    num('legendGap', 'Gap between steps', 0, 60, 1, 2, { section: 'Legend', unit: 'px' }),
    num('legendTextGap', 'Gap to the words', 0, 40, 1, 5, { section: 'Legend', unit: 'px' }),
    num('legendEdge', 'Distance from the edge', 0, 120, 1, 0, { section: 'Legend', unit: 'px' }),
    words('tipWording', 'Tooltip wording', spec.tooltip, { section: 'Tooltips', help: '{v} becomes the value.' }),
    words('noDataText', 'Tooltip without a value', spec.nothing, { section: 'Tooltips' }),
    num('hoverBorder', 'Highlight outline', 0, 6, 0.05, 1.6, { section: 'Tooltips', unit: 'px' }),
  ];

  /** The ruler: five touching swatches with their words, along an edge or down the right side. */
  const ruler = (ctx: DrawContext, texts: string[], fills: string[], where: string) => {
    const h = ctx.num('legendSwatch'), gap = ctx.num('legendGap'), off = ctx.num('legendEdge'), tg = ctx.num('legendTextGap'), g = el(ctx.root, 'g'), size = 10.5, line = ctx.fs(size);
    if (where === 'right') {
      const wide = peak(texts.map((t) => textWidth(ctx, t, size))), x = ctx.w - off - wide - tg - h, cell = Math.max(line * 1.7, h), y0 = (ctx.h - 5 * (cell + gap)) / 2;
      texts.forEach((t, k) => {
        el(g, 'rect', { x, y: y0 + k * (cell + gap), width: h, height: cell, fill: fills[k], rx: Math.min(2, h / 2) }, fade(0.3 + k * 0.05));
        label(ctx, g, x + h + tg, y0 + k * (cell + gap) + cell / 2, t, { size, v: 'mid', enter: fade(0.3 + k * 0.05) });
      });
      return;
    }
    const widths = texts.map((t) => Math.max(58, textWidth(ctx, t, size) + 12)), y = where === 'top' ? off : ctx.h - off - h - tg - line;
    let x = 0;
    texts.forEach((t, k) => {
      el(g, 'rect', { x, y, width: widths[k], height: h, fill: fills[k], rx: Math.min(2, h / 2) }, fade(0.3 + k * 0.05));
      label(ctx, g, x, y + h + tg, t, { size, v: 'top', enter: fade(0.3 + k * 0.05) });
      x += widths[k] + gap;
    });
  };

  return defineChart({
    id: spec.id,
    name: spec.name,
    family: 'maps',
    kinds: ['map'],
    description: spec.description,
    card: spec.card,
    size: spec.size,
    dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 400, columns: [
      col('region', spec.region, 't', 'region', { help: spec.regionHelp }),
      col('value', 'Value', 'n', 'value'),
      col('dx', 'Label nudge →', 'n', 'x', { required: false, help: 'Pixels to the right; negative goes left.' }),
      col('dy', 'Label nudge ↓', 'n', 'y', { required: false, help: 'Pixels down; negative goes up.' }),
    ] }] },
    defaultData: { rows: spec.rows.map(([region, value, dx, dy]) => ({ region, value, dx: dx ?? null, dy: dy ?? null })) },
    text: spec.text,
    fields,
    supports: { dataLabels: true, legend: true },
    paletteNeeds: ['sequential'],
    interactions: ['tooltip', 'hover-highlight'],
    animation: 'effects',
    validate: (d) => pair(spec, all(), d).issues,
    draw(ctx) {
      const regions = all(), { values } = pair(spec, regions, ctx.data), at = [1, 2, 3, 4].map((k) => ctx.num(`step${k}`)).map((_, i, a) => Math.max(...a.slice(0, i + 1)));
      const step = (v: number) => at.filter((b) => v >= b).length, fills = [0.7, 1.8, 2.9, 4, 5].map((k) => shade(ctx, k, 6)), blank = ctx.c.wash, round = ctx.str('display') === 'bubbles', where = !ctx.str('legend') || ctx.str('legend') === 'auto' ? 'bottom' : ctx.str('legend');
      const texts = stepWords(at, ctx.s), side = where === 'right' ? peak(texts.map((t) => textWidth(ctx, t, 10.5))) + ctx.num('legendTextGap') + ctx.num('legendSwatch') + ctx.num('legendEdge') + 14 : 0;
      const [up, down] = where === 'top' ? [ctx.num('mapBottom'), ctx.num('mapTop')] : where === 'bottom' ? [ctx.num('mapTop'), ctx.num('mapBottom')] : [ctx.num('mapTop'), Math.min(ctx.num('mapTop') + 4, ctx.num('mapBottom'))];
      const L: GeoLayout = { W: Math.max(40, ctx.w - side), H: ctx.h, top: up, bottom: down, aspectScale: Math.max(0.05, ctx.num('aspectScale')), zoom: ctx.num('mapZoom') };
      if (e) L.bounds = [ctx.num('boundWest'), ctx.num('boundNorth'), ctx.num('boundEast'), ctx.num('boundSouth')];
      const { P, paths } = place(L), X = (r: GeoRegion) => P.x(r.center[0]), Y = (r: GeoRegion) => P.y(r.center[1]);
      // regions arrive outwards from the middle of the map
      const mx = P.view.x + P.view.w / 2, my = P.view.y + P.view.h / 2, far = Math.hypot(P.view.w, P.view.h) / 2, when = (r: GeoRegion) => Math.min(1, Math.hypot(X(r) - mx, Y(r) - my) / far) * 0.6;
      const say = (r: GeoRegion) => `${r.name}\n${values.has(r.name) ? ctx.str('tipWording').replace('{v}', ctx.fmt(values.get(r.name)!.v)) : ctx.str('noDataText')}`;
      const land = el(ctx.root, 'g');
      regions.forEach((r, i) => {
        const v = values.get(r.name), fill = v && !round ? fills[step(v.v)] : blank, p = el(land, 'path', { d: paths[i], fill, stroke: ctx.c.card, 'stroke-width': ctx.sw(ctx.num('borderWidth')), 'stroke-linejoin': 'round', class: 'cs-glow', 'data-cs-raise': r.name ? 1 : undefined, style: `--cs-glow:${ctx.c.ink};--cs-glow-o:1;--cs-glow-w:${ctx.sw(ctx.num('hoverBorder'))};--cs-dim:1;--cs-hot-fill:${mix(fill, ctx.c.card, 0.14)}` }, fade(when(r), 0.45));
        if (r.name) live(p, i, say(r));
      });
      if (round) {
        const max = peak([...values.values()].map((v) => Math.abs(v.v)), 1e-9), g = el(ctx.root, 'g');
        regions.flatMap((r, i) => (values.has(r.name) ? [{ r, i, v: values.get(r.name)!.v }] : [])).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).forEach(({ r, i, v }) =>
          live(el(g, 'circle', { cx: X(r), cy: Y(r), r: Math.max(ctx.num('bubbleMin'), ctx.num('bubbleMax') * Math.sqrt(Math.abs(v) / max)), fill: fills[Math.max(1, step(v))], 'fill-opacity': ctx.num('bubbleOpacity'), stroke: ctx.c.card, 'stroke-width': ctx.sw(1), style: '--cs-dim:1' }, pop(0.25 + when(r))), i, say(r)));
      }
      const wording = (r: GeoRegion, v: Placed) => ctx.str('labelText').replace('{code}', spec.names.code(r.name)).replace('{name}', r.name).replace('{v}', ctx.fmt(v.v)), look = ctx.str('labelStyle'), written = new Map<number, Placed>();
      const top = new Set([...values.entries()].sort((a, b) => b[1].v - a[1].v).slice(0, ctx.bool('dataLabels') ? Math.round(ctx.num('labelTop')) : 0).map(([n]) => n)), notes = el(ctx.root, 'g');
      regions.forEach((r, i) => {
        const v = values.get(r.name);
        if (!v || !top.has(r.name)) return;
        written.set(i, v);
        const under = round ? blank : fills[step(v.v)], moved = v.dx || v.dy, fill = look === 'light' ? ctx.c.card : look === 'dark' ? ctx.c.ink : moved ? ctx.c.ink : onFill(ctx, under), g = el(notes, 'g', { class: 'cs-hide-hot', 'data-cs-rel': `m${i}`, style: '--cs-dim:1', 'pointer-events': 'none' });
        const t = label(ctx, g, X(r) + v.dx, Y(r) + v.dy, wording(r, v), { size: ctx.num('mapLabelSize'), weight: 600, fill, at: 'middle', v: 'mid', enter: fade(0.7) });
        if (ctx.num('labelHalo') > 0) t.halo = { color: look === 'light' ? ctx.c.ink : look === 'dark' || moved ? ctx.c.card : under, width: ctx.num('labelHalo') };
      });
      // shown only while the pointer is over a region, never in exports
      const names = el(ctx.root, 'g');
      regions.forEach((r, i) => {
        if (!r.name) return;
        const v = written.get(i), g = el(names, 'g', { class: 'cs-hover-label', 'data-cs-ui': 1, 'data-cs-rel': `m${i}` });
        label(ctx, g, X(r) + (v?.dx ?? 0), Y(r) + (v?.dy ?? 0), v ? wording(r, v) : r.name, { size: ctx.num('hoverLabelSize'), weight: 600, fill: ctx.c.ink, at: 'middle', v: 'mid', halo: 4 });
      });
      if (where !== 'hidden') ruler(ctx, texts, fills, where);
    },
  });
}
