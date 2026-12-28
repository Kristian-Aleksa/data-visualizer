import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import type { ChartData, Row } from '../../core/types';
import { col, el, fade, hue, label, live, N, num, peak, pop, settle, shade, sum, trace, uniq, words } from '../shared/kit';

const farms = ['Birch Hollow', 'Low Meadow', 'Three Oaks', 'Saltmarsh', 'Windy Ridge', 'Fox Lane', 'Old Orchard', 'Redbrook', 'Stonewall', 'Kestrel', 'Upper Mill', 'Greenways', 'Heronsford', 'Blackthorn', 'Sunny Bank', 'Long Barrow', 'Pear Tree', 'Ashcombe', 'Wren’s Nest', 'Clover', 'Hillcrest', 'Bramble End', 'Watermead', 'Ivy House'];
const crops = ['Apples', 'Asparagus', 'Beetroot', 'Broccoli', 'Butter', 'Cabbage', 'Carrots', 'Cheese', 'Cherries', 'Chard', 'Cream', 'Eggs', 'Fennel', 'Garlic', 'Honey', 'Kale', 'Leeks', 'Lettuce', 'Milk', 'Mushrooms', 'Onions', 'Parsnips', 'Peas', 'Potatoes', 'Plums', 'Radishes', 'Rhubarb', 'Squash', 'Strawberries', 'Turnips'];
const tables = ['School kitchens', 'The Anchor', 'Hospital', 'Corner Café', 'Night market', 'Bakery', 'Care home', 'Food bank', 'Street party'];
const demo: Row[] = farms.flatMap((source, i) => Array.from({ length: 2 + (noise(i, 250) > 0.45 ? 1 : 0) + (noise(i, 251) > 0.8 ? 1 : 0) }, (_, k) => ({
  source, processor: crops[Math.floor(noise(i * 7 + k, 252) * crops.length)], destination: tables[Math.floor(noise(i * 7 + k, 253) ** 1.7 * tables.length)], volume: Math.round(2 + noise(i * 7 + k, 254) ** 2.2 * 34),
})));

/** The three columns in order: the Column order table first, then whatever else the routes name. */
function lanes(data: ChartData) {
  const routes = (data.routes ?? []).map((r) => ({ at: [String(r.source ?? ''), String(r.processor ?? ''), String(r.destination ?? '')], v: Math.max(0, N(r.volume)) })).filter((r) => r.at.every(Boolean));
  const listed = (k: number) => (data.nodes ?? []).filter((r) => String(r.stage ?? '').trim().toLowerCase().startsWith(['s', 'p', 'd'][k])).map((r) => String(r.name ?? ''));
  const cols = [0, 1, 2].map((k) => uniq([...listed(k), ...routes.map((r) => r.at[k])]).filter((n) => n && routes.some((r) => r.at[k] === n)));
  return { routes, cols };
}

export default defineChart({
  id: 'N03',
  name: 'Three Shelves',
  family: 'networks',
  kinds: ['flow', 'network'],
  description: 'Three columns with a thread for every route between them. Hover to follow one, click to keep it lit.',
  card: { width: 1200, chartHeight: 660, dark: true },
  size: { w: 1140, h: 660 },
  dataSchema: { tables: [
    { key: 'routes', label: 'Routes', minRows: 1, maxRows: 1000, columns: [col('source', 'Source', 't', 'source'), col('processor', 'Processor', 't', 'category'), col('destination', 'Destination', 't', 'target'), col('volume', 'Volume', 'n', 'weight', { min: 0 })] },
    { key: 'nodes', label: 'Column order', minRows: 0, maxRows: 300, columns: [col('stage', 'Column', 't', 'group', { help: '“source”, “processor” or “destination”.' }), col('name', 'Name', 't', 'label')] },
  ] },
  defaultData: { routes: demo, nodes: [] },
  text: { title: 'Who grew the lunch you had today', subtitle: 'Crates per week from farm to crop to table. Hover a thread or a name, click to keep it lit.', source: 'Sample data' },
  fields: [
    num('col1', 'Source column', 0, 1140, 1, 150, { section: 'Columns', unit: 'px' }),
    num('col2', 'Processor column', 0, 1140, 1, 570, { section: 'Columns', unit: 'px' }),
    num('col3', 'Destination column', 0, 1140, 1, 960, { section: 'Columns', unit: 'px' }),
    words('header1', 'Source heading', 'Farm', { section: 'Columns' }),
    words('header2', 'Processor heading', 'Crop', { section: 'Columns' }),
    words('header3', 'Destination heading', 'Table', { section: 'Columns' }),
    num('widthPerUnit', 'Thread width per unit', 0.01, 2, 0.01, 0.22, { section: 'Threads', unit: 'px' }),
    num('minWidth', 'Thinnest thread', 0.1, 5, 0.1, 1, { section: 'Threads', unit: 'px' }),
    num('opacityBase', 'Thread opacity', 0, 1, 0.01, 0.4, { section: 'Threads' }),
    num('opacityPerUnit', 'Opacity per unit', 0, 0.2, 0.005, 0.01, { section: 'Threads' }),
    num('opacityMax', 'Most extra opacity', 0, 1, 0.05, 0.3, { section: 'Threads' }),
    num('srcNameSize', 'Source name size', 3, 20, 0.5, 12, { section: 'Names', unit: 'px' }),
    num('procNameSize', 'Processor name size', 3, 20, 0.5, 11, { section: 'Names', unit: 'px' }),
    num('dstNameSize', 'Destination name size', 3, 24, 0.5, 14, { section: 'Names', unit: 'px' }),
    words('unit', 'Volume unit', 'crates', { section: 'Wording' }),
  ],
  supports: { categoryLabels: true, clickFilter: true },
  paletteNeeds: ['sequential'],
  interactions: ['tooltip', 'hover-highlight', 'click-filter'],
  animation: 'effects',
  validate: (d) => (lanes(d).routes.length ? [] : [{ fatal: true, message: 'Add at least one route: a source, a processor, a destination and a volume.' }]),
  draw(ctx) {
    const { routes, cols } = lanes(ctx.data), names = ctx.bool('categoryLabels'), xs = [1, 2, 3].map((k) => ctx.num(`col${k}`)), top = names ? 34 : 6, base = ctx.h - 26, unit = ctx.str('unit');
    const wide = (v: number) => Math.max(ctx.num('minWidth'), v * ctx.num('widthPerUnit')), size = cols.map((c, k) => c.map((n) => sum(routes.filter((r) => r.at[k] === n).map((r) => wide(r.v) + 0.8)))), total = cols.map((c, k) => c.map((n) => sum(routes.filter((r) => r.at[k] === n).map((r) => r.v))));
    // every shelf shares out the height: each name gets room for its threads plus an even gap
    const y = cols.map((c, k) => {
      const free = Math.max(0, base - top - sum(size[k])), gap = free / c.length;
      let at = top + gap / 2;
      return c.map((_, i) => {
        const mid = at + size[k][i] / 2;
        at += size[k][i] + gap;
        return mid;
      });
    });
    const where = (r: (typeof routes)[number], k: number) => cols[k].indexOf(r.at[k]), port = [0, 1, 2].map((k) => {
      // threads leave a name in the order of where they go, so they don't cross at the door
      const used = cols[k].map((_, i) => y[k][i] - size[k][i] / 2), look = k === 2 ? 1 : k + 1, out = new Map<number, number>();
      routes.map((r, i) => ({ r, i })).sort((a, b) => y[look][where(a.r, look)] - y[look][where(b.r, look)] || a.i - b.i).forEach(({ r, i }) => {
        const n = where(r, k), w = wide(r.v) + 0.8;
        out.set(i, used[n] + w / 2);
        used[n] += w;
      });
      return out;
    });
    const heavy = routes.reduce((m, r, i) => (r.v > routes[m].v ? i : m), 0), tone = (r: (typeof routes)[number], i: number) => (ctx.spot ? (i === heavy ? ctx.c.accent : shade(ctx, 2.4, 6)) : hue(ctx, where(r, 2)));
    routes.forEach((r, i) => {
      const [a, b, c] = [0, 1, 2].map((k) => port[k].get(i)!), m1 = (xs[0] + xs[1]) / 2, m2 = (xs[1] + xs[2]) / 2, f = (v: number) => v.toFixed(1), keys = [0, 1, 2].map((k) => `m${k}-${where(r, k)}`).join(' ');
      const n = el(ctx.root, 'path', { d: `M${f(xs[0] + 5)} ${f(a)}C${f(m1)} ${f(a)} ${f(m1)} ${f(b)} ${f(xs[1] - 4)} ${f(b)}H${f(xs[1] + 4)}C${f(m2)} ${f(b)} ${f(m2)} ${f(c)} ${f(xs[2] - 5)} ${f(c)}`, fill: 'none', stroke: tone(r, i), 'stroke-width': wide(r.v), 'stroke-opacity': Math.min(1, ctx.num('opacityBase') + Math.min(ctx.num('opacityMax'), r.v * ctx.num('opacityPerUnit'))), class: 'cs-glow', 'data-cs-rel': `mr${i} ${keys}`, style: `--cs-glow:${ctx.spot ? ctx.c.ink : tone(r, i)};--cs-glow-o:1;--cs-dim:.05` }, trace(0.2 + (where(r, 0) / Math.max(1, cols[0].length)) * 0.7, 1));
      live(n, `r${i}`, `${r.at.join(' to ')}\n${ctx.fmt(r.v)} ${unit}`);
    });
    cols.forEach((c, k) => {
      const most = peak(total[k], 1e-9), s = ctx.num(['srcNameSize', 'procNameSize', 'dstNameSize'][k]);
      if (names) label(ctx, ctx.root, xs[k], 12, ctx.str(`header${k + 1}`), { size: 13, weight: 600, fill: ctx.c.ink, at: k === 0 ? 'end' : k === 1 ? 'middle' : 'start', enter: settle(k * 0.15) });
      c.forEach((name, i) => {
        const on = routes.flatMap((r, j) => (where(r, k) === i ? [r.at.map((_, q) => `m${q}-${where(r, q)}`).join(' ') + ` mr${j}`] : [])).join(' '), g = live(el(ctx.root, 'g', { 'data-cs-rel': uniq(on.split(' ')).join(' '), style: '--cs-dim:.25' }), `${k}-${i}`, `${name}\n${ctx.fmt(total[k][i])} ${unit}`), h = Math.max(5, size[k][i] + 3), d = k * 0.35 + i * 0.012;
        el(g, 'rect', { x: xs[k] - 4, y: y[k][i] - h / 2, width: 8, height: h, rx: 4, fill: k === 2 && !ctx.spot ? hue(ctx, i) : ctx.c.ink, stroke: ctx.c.card, 'stroke-width': 1.5 }, pop(d, 0.4));
        if (names) label(ctx, g, xs[k] + (k === 0 ? -11 : 11), y[k][i], name, { size: s, weight: total[k][i] > most * 0.6 ? 600 : 400, fill: k === 2 || total[k][i] > most * 0.6 ? ctx.c.ink : ctx.c.soft, at: k === 0 ? 'end' : 'start', v: 'mid', halo: k === 1 ? 4 : undefined, enter: fade(d + 0.2) });
        if (names && k === 2) label(ctx, g, xs[k] + 11, y[k][i] + ctx.fs(s) * 1.15, `${ctx.fmt(total[k][i])} ${unit}`, { size: s * 0.8, fill: ctx.c.faint, v: 'mid', enter: fade(d + 0.25) });
      });
    });
    // live views only: what the pointer is on, or what is pinned
    label(ctx, ctx.root, 0, ctx.h - 4, '', { size: 12, fill: ctx.c.soft, attrs: { 'data-cs-ui': 1, 'data-cs-status': 1 } });
  },
  interact(api) {
    const line = api.svg.querySelector('[data-cs-status]');
    if (!line) return undefined;
    const ask = 'Point at a thread or a name';
    let kept = '';
    line.textContent = ask;
    const about = (e: Event) => (e.target as Element | null)?.closest?.('[data-tip]')?.getAttribute('data-tip')?.replace(/\n/g, ': ') ?? '';
    const say = (e: Event) => {
      line.textContent = api.svg.classList.contains('cs-pinned') ? `${kept}. Click an empty spot to let go.` : about(e) || ask;
    };
    // the click that pins is handled first by the shared code, so read the result a moment later
    const click = (e: Event) => {
      const text = about(e);
      setTimeout(() => {
        if (api.svg.classList.contains('cs-pinned')) kept = text || kept;
        say(e);
      });
    };
    const leave = () => {
      if (!api.svg.classList.contains('cs-pinned')) line.textContent = ask;
    };
    api.svg.addEventListener('pointermove', say);
    api.svg.addEventListener('click', click);
    api.svg.addEventListener('pointerleave', leave);
    return () => {
      api.svg.removeEventListener('pointermove', say);
      api.svg.removeEventListener('click', click);
      api.svg.removeEventListener('pointerleave', leave);
    };
  },
});
