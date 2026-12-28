import { defineChart } from '../../core/define';
import { noise } from '../../core/rnd';
import { onDial } from '../../core/geom';
import { clip, col, el, fade, hue, label, live, num, peak, pop, settle, trace, uniq, words } from '../shared/kit';

const demo: Record<string, string[]> = {
  'Longer hours': ['Sunday mornings', 'Late Thursdays', 'Bank holidays', 'Earlier opening', 'Night study', 'Exam weeks', 'Summer evenings', 'No lunch break', 'New Year', 'Saturday nights', 'Before school', 'After ten'],
  'More seats': ['Window desks', 'Sofas', 'Booths', 'Standing desks', 'Garden tables', 'Quiet pods', 'Group rooms', 'Bean bags', 'Better chairs'],
  Warmth: ['Heating', 'Blankets', 'Draught by the door', 'Hot drinks', 'Radiators', 'Warm toilets'],
  Children: ['Story hour', 'Picture books', 'Pram space', 'Low shelves', 'Homework club', 'Puppets', 'Toy library'],
  Digital: ['Faster wifi', 'More sockets', 'Printer', 'E-readers'],
};

export default defineChart({
  id: 'S05',
  name: 'Dandelions',
  family: 'story',
  kinds: ['flow', 'network'],
  description: 'Every theme grows a seed head with one seed per item; more items, taller stem.',
  card: { width: 760, chartHeight: 390 },
  size: { w: 700, h: 390, responsive: true },
  dataSchema: { tables: [
    { key: 'items', label: 'Items', minRows: 1, maxRows: 300, columns: [col('item', 'Item', 't', 'label'), col('theme', 'Theme', 't', 'group')] },
    { key: 'themes', label: 'Themes', minRows: 0, maxRows: 24, columns: [col('theme', 'Theme', 't', 'category', { help: 'Sets the order. Leave the table empty to use the order in Items.' })] },
  ] },
  defaultData: { items: Object.entries(demo).flatMap(([theme, l]) => l.map((item) => ({ item, theme }))), themes: Object.keys(demo).map((theme) => ({ theme })) },
  text: { title: 'What readers wish for', subtitle: 'Every seed is a card from the library’s suggestion box, sorted by theme', source: 'Sample data' },
  fields: [
    num('rimRadius', 'Seed head radius', 20, 160, 1, 66, { section: 'Seed heads', unit: 'px' }),
    num('hubRadius', 'Stem height for the tallest', 0, 100, 1, 100, { section: 'Seed heads', unit: '% of room' }),
    num('firstHubAngle', 'First seed angle', -360, 360, 1, -140, { section: 'Seed heads', unit: '°' }),
    num('sweepAngle', 'Seed head opening', 60, 360, 1, 280, { section: 'Seed heads', unit: '°' }),
    num('rimTension', 'Uneven seed lengths', 0, 1, 0.05, 0.25, { section: 'Threads' }),
    num('hubTension', 'Thread bend', 0, 1, 0.05, 0.3, { section: 'Threads' }),
    num('curveWidth', 'Thread width', 0, 4, 0.1, 1.1, { section: 'Threads', unit: 'px' }),
    num('curveOpacity', 'Thread opacity', 0, 1, 0.05, 0.6, { section: 'Threads' }),
    num('hubScale', 'Heart size per √count', 0, 8, 0.1, 2.6, { section: 'Dots', unit: 'px' }),
    num('rimDot', 'Seed size', 0, 10, 0.1, 4, { section: 'Dots', unit: 'px' }),
    words('unit', 'Items are', 'cards', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true },
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const items = (ctx.data.items ?? []).map((r) => ({ name: String(r.item), theme: String(r.theme) })), T = uniq([...(ctx.data.themes ?? []).map((r) => String(r.theme)), ...items.map((i) => i.theme)]).map((t) => ({ t, list: items.filter((i) => i.theme === t) })).filter((t) => t.list.length);
    const names = ctx.bool('categoryLabels'), ground = ctx.h - (names ? ctx.fs(12.5) + (ctx.bool('dataLabels') ? ctx.fs(12) + 6 : 0) + 16 : 6), most = peak(T.map((t) => t.list.length), 1), least = Math.min(...T.map((t) => t.list.length)), slot = ctx.w / T.length;
    const R = Math.min(ctx.num('rimRadius'), slot * 0.62, (ground - 10) / 2.2), low = ground - R * 1.35, high = Math.max(R + 8, low - (low - R - 8) * (ctx.num('hubRadius') / 100)), seedR = ctx.num('rimDot');
    el(ctx.root, 'path', { d: `M0 ${ground}Q${ctx.w * 0.25} ${ground - 5} ${ctx.w * 0.5} ${ground}T${ctx.w} ${ground}`, fill: 'none', stroke: ctx.c.rule, 'stroke-width': ctx.sw(1.2) }, trace(0, 0.7));
    T.forEach((t, i) => {
      const n = t.list.length, x = slot * (i + 0.5), rad = R * (0.72 + 0.28 * Math.sqrt(n / most)), y = most === least ? high : low - ((n - least) / (most - least)) * (low - high), lean = (noise(i, 12) - 0.5) * slot * 0.18, hx = x + lean, color = ctx.spot ? (n === most ? ctx.c.accent : ctx.c.series[i % 4]) : hue(ctx, i), d = i * 0.12;
      const g = live(el(ctx.root, 'g'), i);
      el(g, 'path', { d: `M${x} ${ground}Q${x} ${(ground + y) / 2} ${hx} ${y}`, fill: 'none', stroke: color, 'stroke-width': ctx.sw(2), 'stroke-linecap': 'round' }, trace(d, 0.6));
      t.list.forEach((it, k) => {
        const open = ctx.num('sweepAngle'), a = ctx.num('firstHubAngle') + (n === 1 ? open / 2 : open >= 360 ? (k / n) * 360 : (k / (n - 1)) * open), len = rad * (1 - ctx.num('rimTension') * 0.55 * noise(k + i * 40, 13)), p = onDial(hx, y, len, a), bend = ctx.num('hubTension') * 34 * (k % 2 ? 1 : -1), c = onDial(hx, y, len * 0.6, a + bend);
        const s = el(g, 'g', {});
        s.tip = `${it.name}\n${t.t}`;
        if (ctx.num('curveWidth') > 0) el(s, 'path', { d: `M${hx} ${y}Q${c.x} ${c.y} ${p.x} ${p.y}`, fill: 'none', stroke: color, 'stroke-width': ctx.sw(ctx.num('curveWidth')), 'stroke-opacity': ctx.num('curveOpacity') }, trace(d + 0.4 + k * 0.02, 0.4));
        if (seedR > 0) el(s, 'circle', { cx: p.x, cy: p.y, r: seedR, fill: color }, pop(d + 0.7 + k * 0.02, 0.35));
      });
      el(g, 'circle', { cx: hx, cy: y, r: Math.max(1, Math.sqrt(n) * ctx.num('hubScale')), fill: color, stroke: ctx.c.card, 'stroke-width': 2 }, pop(d + 0.4));
      if (names) label(ctx, g, x, ground + 12, clip(ctx, t.t, slot - 8, 12.5, 600), { size: 12.5, weight: 600, fill: ctx.c.ink, at: 'middle', v: 'top', enter: settle(d + 0.3, 6) });
      if (names && ctx.bool('dataLabels')) label(ctx, g, x, ground + 12 + ctx.fs(16), `${ctx.fmt(n)} ${ctx.str('unit')}`, { size: 12, at: 'middle', v: 'top', enter: fade(d + 0.4) });
    });
  },
});
