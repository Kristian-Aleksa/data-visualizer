import { defineChart } from '../../core/define';
import type { Row, Settings } from '../../core/types';
import { area, clip, col, el, fade, flag, label, live, menu, N, noted, num, onFill, reach, settle, shade, slots, snug, uniq, words } from '../shared/kit';

const note = (s: Settings) => `Each strip is one item, read left to right, one ${s.periodWord} per frame. Darker frames rank higher.`;
const demo: Record<string, number[]> = { Ravens: [6, 5, 3, 2, 1, 1], Herons: [1, 1, 2, 1, 2, 3], Otters: [3, 4, 4, 3, 3, 2], Foxes: [2, 2, 1, 4, 5, 5], Badgers: [5, 3, 5, 5, 4, 4], Swifts: [4, 6, 6, 6, 6, 6] };

function ranked(rows: Row[], mode: string) {
  const items = uniq(rows.map((r) => String(r.item))), periods = uniq(rows.map((r) => String(r.period))), at = new Map(rows.map((r) => [`${r.item}|${r.period}`, N(r.value)]));
  return { items, periods, rank: (i: string, p: string): number | null => {
    const v = at.get(`${i}|${p}`);
    if (v === undefined) return null;
    return mode === 'values' ? 1 + items.filter((o) => (at.get(`${o}|${p}`) ?? -Infinity) > v).length : Math.round(v);
  } };
}

export default defineChart({
  id: 'H19',
  name: 'Rank Film',
  family: 'headline',
  kinds: ['ranking', 'time'],
  description: 'One film strip per item, a frame per period, shaded by rank with the climb at the end.',
  card: { width: 700, chartHeight: 340 },
  size: { w: 640, h: 340, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 600, columns: [col('item', 'Item', 't', 'label'), col('period', 'Period', 't', 'category'), col('value', 'Rank or value', 'n', 'value')] }] },
  defaultData: { rows: Object.entries(demo).flatMap(([item, v]) => v.map((value, i) => ({ item, period: `Round ${i + 1}`, value }))) },
  text: { title: 'The Ravens come from the back', subtitle: 'League position after each round of the quiz season', source: 'Sample data' },
  fields: [
    menu('valuesAre', 'Numbers are', 'ranks:Ranks (1 = top)|values:Values (largest ranks first)', { section: 'Data' }),
    menu('highlight', 'Bold row', 'climber:The biggest climber|first:The final #1|none:None', { section: 'Strips' }),
    num('cell', 'Frame width', 8, 140, 1, 80, { section: 'Strips', unit: 'px' }),
    num('cellHeight', 'Frame height', 8, 80, 1, 38, { section: 'Strips', unit: 'px' }),
    num('cellGapX', 'Gap between frames', 0, 30, 0.5, 1.5, { section: 'Strips', unit: 'px' }),
    num('cellGapY', 'Gap between strips', 0, 40, 1, 12, { section: 'Strips', unit: 'px' }),
    num('cellRadius', 'Strip rounding', 0, 40, 1, 10, { section: 'Strips', unit: 'px' }),
    num('darkRanks', 'Bold numbers for the top', 0, 5, 1, 1, { section: 'Strips', unit: 'ranks' }),
    num('labelColumn', 'Row label column', 20, 200, 1, 72, { section: 'Layout', unit: 'px' }),
    flag('autoFit', 'Shrink to fit large strips', true, { section: 'Layout' }),
    flag('showChange', 'Show places gained or lost', true, { section: 'Layout' }),
    words('periodWord', 'One period is a…', 'round', { section: 'Wording' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, caption: true },
  caption: note,
  paletteNeeds: ['sequential', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'effects',
  draw(ctx) {
    const nb = noted(ctx, note(ctx.s)), { items, periods, rank } = ranked(ctx.rows, ctx.str('valuesAre')), n = items.length, m = periods.length, names = ctx.bool('categoryLabels'), fit = ctx.bool('autoFit');
    const change = items.map((i) => {
      const r = periods.map((p) => rank(i, p)).filter((v): v is number => v !== null);
      return r.length > 1 ? r[0] - r[r.length - 1] : 0;
    });
    const rise = Math.max(...change), bold = ctx.str('highlight') === 'climber' ? (rise > 0 ? change.indexOf(rise) : -1) : ctx.str('highlight') === 'first' ? items.findIndex((i) => rank(i, periods[m - 1]) === 1) : -1;
    const box = area(names ? ctx.num('labelColumn') : 0, names ? ctx.fs(11) + 10 : 0, ctx.w - (ctx.bool('showChange') ? 52 : 0), nb.b), SX = slots(m, ctx.num('cell') + ctx.num('cellGapX'), box.w, fit), SY = slots(n, ctx.num('cellHeight') + ctx.num('cellGapY'), box.h, fit);
    const w = Math.max(1, SX.step - ctx.num('cellGapX')), h = Math.max(1, SY.step - ctx.num('cellGapY') * SY.squeeze), left = box.x + SX.at(0) - w / 2, right = box.x + SX.at(m - 1) + w / 2, defs = el(ctx.root, 'defs');
    if (names) periods.forEach((p, j) => label(ctx, ctx.root, box.x + SX.at(j), box.y + SY.at(0) - h / 2 - 9, clip(ctx, p, SX.step - 4, snug(ctx, periods, SX.step - 4, 11)), { size: snug(ctx, periods, SX.step - 4, 11), at: 'middle', fill: ctx.c.faint }));
    items.forEach((it, i) => {
      const y = box.y + SY.at(i) - h / 2, hot = i === bold, g = live(el(ctx.root, 'g'), i), id = `strip${i}`;
      el(el(defs, 'clipPath', { id }), 'rect', { x: left, y, width: right - left, height: h, rx: Math.min(ctx.num('cellRadius'), h / 2) });
      const film = el(g, 'g', { 'clip-path': `url(#${id})` }), roll = el(film, 'g', {}, reach(left, i * 0.1, 0.7));
      periods.forEach((p, j) => {
        const r = rank(it, p), x = box.x + SX.at(j) - w / 2, share = r === null ? 0 : 1 - (r - 1) / Math.max(1, n - 1), fill = r === null ? ctx.c.wash : hot && ctx.spot ? (r === 1 ? ctx.c.accent : shade(ctx, 0.6 + share * 3.2, 6)) : shade(ctx, 0.2 + share * (ctx.spot ? 3.8 : 4.8), 6);
        const f = el(roll, 'rect', { x, y, width: w, height: h, fill });
        f.tip = `${it}, ${p}: ${r === null ? 'no result' : `place ${r}`}`;
        if (r !== null && ctx.bool('dataLabels')) label(ctx, g, x + w / 2, y + h / 2, r, { size: Math.min(16, h * 0.46, w * 0.5), weight: r <= ctx.num('darkRanks') ? 700 : 500, fill: onFill(ctx, fill), at: 'middle', v: 'mid', enter: fade(0.35 + i * 0.1 + j * 0.05, 0.3), attrs: { 'pointer-events': 'none' } });
      });
      if (names) label(ctx, g, left - 12, y + h / 2, clip(ctx, it, box.x - 14, 13, hot ? 700 : 500), { size: 13, weight: hot ? 700 : 500, fill: hot ? ctx.c.ink : ctx.c.soft, at: 'end', v: 'mid' });
      if (ctx.bool('showChange')) {
        const c = change[i], cx = right + 16, cy = y + h / 2;
        if (c) el(g, 'path', { d: c > 0 ? `M${cx - 4.5} ${cy + 3}L${cx} ${cy - 4}L${cx + 4.5} ${cy + 3}Z` : `M${cx - 4.5} ${cy - 3}L${cx} ${cy + 4}L${cx + 4.5} ${cy - 3}Z`, fill: c > 0 ? (hot && ctx.spot ? ctx.c.accent : ctx.c.ink) : ctx.c.faint }, settle(0.9 + i * 0.08, c > 0 ? 6 : -6));
        label(ctx, g, cx + 9, cy, c ? Math.abs(c) : 'same', { size: c ? 13 : 10, weight: c > 0 ? 600 : 500, fill: c > 0 ? ctx.c.ink : ctx.c.faint, v: 'mid', at: 'start', enter: fade(0.9 + i * 0.08), attrs: c ? {} : { x: cx - 6 } });
      }
    });
  },
});
