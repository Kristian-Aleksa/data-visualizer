import { defineChart } from '../../core/define';
import { clip, col, el, fade, hue, label, link, live, menu, num, onFill, pop, settle, shade, trace, uniq, words } from '../shared/kit';

const demo: Record<string, string[]> = {
  Amira: ['Harbour lights', 'Two gulls', 'Low tide', 'Rope study', 'Ferry queue', 'Storm wall', 'Net menders', 'Slipway', 'Fog horn'], Bo: ['Tram stop', 'Neon rain', 'Last bus', 'Kiosk', 'Underpass', 'Night baker'], Chidi: ['Grandmother', 'Hands', 'The tailor', 'Sunday best', 'Choirboy', 'Wedding car', 'Market girl'],
  Dora: ['Moss', 'Lichen', 'Fern unrolling', 'Bark'], Elif: ['Blue door', 'Stairwell', 'Laundry', 'Courtyard cat', 'Tiles', 'Noon shade', 'Rooftop'], Finn: ['Frozen pond', 'Skates', 'Breath'],
};

export default defineChart({
  id: 'S12',
  name: 'Name Wings',
  family: 'story',
  kinds: ['flow'],
  description: 'Item names on both wings, each threaded to its owner in the middle column.',
  card: { width: 780, chartHeight: 420 },
  size: { w: 720, h: 420, responsive: true },
  dataSchema: { tables: [
    { key: 'repos', label: 'Items', minRows: 1, maxRows: 200, columns: [col('repo', 'Item', 't', 'label'), col('team', 'Owner', 't', 'target')] },
    { key: 'teams', label: 'Owners', minRows: 0, maxRows: 30, columns: [col('team', 'Owner', 't', 'category', { help: 'Sets the order. Leave the table empty for the order in Items.' })] },
  ] },
  defaultData: { repos: Object.entries(demo).flatMap(([team, l]) => l.map((repo, i) => ({ repo, team, i }))).sort((a, b) => a.i - b.i || a.team.localeCompare(b.team)).map(({ repo, team }) => ({ repo, team })), teams: [] },
  text: { title: 'Thirty-six prints, six photographers', subtitle: 'The hanging plan for the club’s spring show', source: 'Sample data' },
  fields: [
    num('repoPitch', 'Item spacing', 2, 40, 0.5, 22, { section: 'Wings', unit: 'px' }),
    num('repoLabelSize', 'Item name size', 2, 18, 0.5, 11, { section: 'Wings', unit: 'px' }),
    num('teamPitch', 'Owner spacing', 6, 120, 1, 70, { section: 'Owners', unit: 'px' }),
    num('dotBase', 'Owner badge base size', 0, 40, 0.5, 12, { section: 'Owners', unit: 'px' }),
    num('dotPerItem', 'Owner badge growth per item', 0, 5, 0.1, 1.6, { section: 'Owners', unit: 'px' }),
    menu('colourBy', 'Colour owners by', 'owner:Owner|count:Number of items', { section: 'Owners' }),
    num('break1', 'Middle shade from', 0, 1000, 1, 5, { section: 'Owners', unit: 'items', when: (s) => s.colourBy === 'count' }),
    num('break2', 'Darkest shade from', 0, 1000, 1, 8, { section: 'Owners', unit: 'items', when: (s) => s.colourBy === 'count' }),
    num('colourBand', 'Colour shade step', 0, 1000, 1, 0, { section: 'Owners', unit: 'items', help: 'One shade darker for every so many. 0 uses the two limits above.', when: (s) => s.colourBy === 'count' }),
    num('curveWidth', 'Thread width', 0, 5, 0.1, 1.3, { section: 'Threads', unit: 'px' }),
    num('curveOpacity', 'Thread opacity', 0, 1, 0.05, 0.6, { section: 'Threads' }),
    num('bend', 'Thread bend', 0, 1, 0.05, 0.55, { section: 'Threads' }),
    words('unit', 'Items are', 'prints', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true },
  paletteNeeds: ['categorical'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const items = (ctx.data.repos ?? []).map((r) => ({ name: String(r.repo), t: String(r.team) })), T = uniq([...(ctx.data.teams ?? []).map((r) => String(r.team)), ...items.map((i) => i.t)]).filter((t) => items.some((i) => i.t === t)), names = ctx.bool('categoryLabels');
    // the two wings take turns, so neither fills up first; inside a wing, items follow their owner's order
    const by = [...items].sort((a, b) => T.indexOf(a.t) - T.indexOf(b.t)), wings = [by.filter((_, i) => i % 2 === 0), by.filter((_, i) => i % 2 === 1)], longest = Math.max(1, ...wings.map((w) => w.length)), step = Math.min(ctx.num('repoPitch'), (ctx.h - 4) / longest), size = Math.min(ctx.num('repoLabelSize'), step * 0.86);
    const gapT = Math.min(ctx.num('teamPitch'), ctx.h / T.length), ty = (i: number) => ctx.h / 2 + (i - (T.length - 1) / 2) * gapT, cx = ctx.w / 2, wing = names ? Math.min(150, ctx.w * 0.21) : 8, most = Math.max(...T.map((t) => items.filter((i) => i.t === t).length));
    const count = (t: string) => items.filter((i) => i.t === t).length, rad = (t: string) => Math.min(gapT * 0.47, ctx.num('dotBase') + count(t) * ctx.num('dotPerItem')), band = ctx.num('colourBand'), tint = (i: number) => (ctx.str('colourBy') === 'count' ? shade(ctx, band > 0 ? Math.min(5, 1 + Math.floor(count(T[i]) / band)) : count(T[i]) >= ctx.num('break2') ? 5 : count(T[i]) >= ctx.num('break1') ? 3 : 1.4, 6) : ctx.spot ? (count(T[i]) === most ? ctx.c.accent : ctx.c.series[i % 4]) : hue(ctx, i));
    wings.forEach((w, s) => w.forEach((it, k) => {
      const y = ctx.h / 2 + (k - (w.length - 1) / 2) * step, i = T.indexOf(it.t), left = s === 0, x = left ? wing : ctx.w - wing, r = rad(it.t), d = 0.1 + k * 0.025, tx = cx + (left ? -r : r);
      const g = live(el(ctx.root, 'g'), `t${i}`, `${it.name}\n${it.t}`);
      if (ctx.num('curveWidth') > 0) el(g, 'path', { d: link(x + (left ? 7 : -7), y, tx, ty(i), ctx.num('bend')), fill: 'none', stroke: tint(i), 'stroke-width': ctx.sw(ctx.num('curveWidth')), 'stroke-opacity': ctx.num('curveOpacity') }, trace(d, 0.8));
      el(g, 'circle', { cx: x, cy: y, r: Math.min(3, step * 0.22), fill: tint(i) }, pop(d, 0.3));
      if (names && size > 2) label(ctx, g, x + (left ? -9 : 9), y, clip(ctx, it.name, wing - 10, size), { size, at: left ? 'end' : 'start', v: 'mid', enter: settle(d, 0, left ? -8 : 8) });
    }));
    T.forEach((t, i) => {
      const r = rad(t), n = count(t), g = live(el(ctx.root, 'g'), `t${i}`, `${t}: ${ctx.fmt(n)} ${ctx.str('unit')}`), fill = tint(i), s = Math.min(13, r * 0.7);
      el(g, 'circle', { cx, cy: ty(i), r, fill, stroke: ctx.c.card, 'stroke-width': 3 }, pop(0.5 + i * 0.07, 0.5));
      const both = names && ctx.bool('dataLabels') && r > 15;
      if (names) label(ctx, g, cx, ty(i) - (both ? s * 0.42 : 0), clip(ctx, t, r * 1.9, s, 600), { size: s, weight: 600, fill: onFill(ctx, fill), at: 'middle', v: 'mid', enter: fade(0.7 + i * 0.07) });
      if (ctx.bool('dataLabels') && (both || !names)) label(ctx, g, cx, ty(i) + (both ? s * 0.68 : 0), ctx.fmt(n), { size: s * 0.92, fill: onFill(ctx, fill), at: 'middle', v: 'mid', enter: fade(0.75 + i * 0.07) });
    });
  },
});
