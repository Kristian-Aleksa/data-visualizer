import { defineChart } from '../../core/define';
import { cubicInOut } from '../../core/ease';
import { onDial, ringSlice } from '../../core/geom';
import type { Settings } from '../../core/types';
import { area, clamp, clip, col, el, flag, gridX, gridY, hue, label, line, live, menu, N, num, peak, poly, sum, tab, ticks, words } from '../shared/kit';
import { barOutline, between, discOutline, sliceOutline } from '../shared/outline';

const VIEWS = ['scatter', 'bar', 'donut'];
const demo: [string, number, number, number][] = [['Kayak', 14, 7.9, 62], ['Canoe', 11, 7.2, 48], ['Rowing boat', 7, 6.9, 55], ['Pedal boat', 10, 5.9, 71], ['Paddleboard', 12, 8.6, 90], ['Sailing dinghy', 24, 8.9, 39], ['Raft', 18, 6.4, 27], ['Windsurfer', 21, 7.6, 33], ['Motorboat', 34, 6.1, 44], ['Sauna boat', 41, 9.3, 58]];
const manual = (s: Settings) => s.autoRange === false;

export default defineChart({
  id: 'H07',
  name: 'Three-way Morph',
  family: 'headline',
  kinds: ['scatter', 'bars', 'part-to-whole'],
  description: 'The same items flow from a scatter to columns to a ring and back.',
  card: { width: 720, chartHeight: 370 },
  size: { w: 660, h: 370, responsive: true },
  dataSchema: { tables: [{ key: 'rows', label: '', minRows: 1, maxRows: 60, columns: [col('name', 'Name', 't', 'label'), col('x', 'X (scatter)', 'n', 'x'), col('y', 'Y (scatter)', 'n', 'y'), col('value', 'Value', 'n', 'value', { min: 0 })] }] },
  defaultData: { rows: demo.map(([name, x, y, value]) => ({ name, x, y, value })) },
  text: { title: 'One boathouse, three ways to look at it', subtitle: 'Price and rating, then rentals per boat, then each boat’s share', source: 'Sample data' },
  fields: [
    menu('stillView', 'Still frame shows', 'scatter:Scatter|bar:Columns|donut:Ring', { section: 'Views', help: 'The view the animation ends on, used for thumbnails and SVG.' }),
    num('interval', 'Time per view', 0.5, 20, 0.1, 2.4, { section: 'Views', unit: 's' }),
    num('morphTime', 'Morph time', 0, 10, 0.1, 1.1, { section: 'Views', unit: 's' }),
    flag('autoRange', 'Automatic axis ranges', true, { section: 'Scatter' }),
    num('xMin', 'X from', -1e9, 1e9, 1, 0, { section: 'Scatter', when: manual }),
    num('xMax', 'X to', -1e9, 1e9, 1, 45, { section: 'Scatter', when: manual }),
    num('yMin', 'Y from', -1e9, 1e9, 0.1, 5, { section: 'Scatter', when: manual }),
    num('yMax', 'Y to', -1e9, 1e9, 0.1, 10, { section: 'Scatter', when: manual }),
    words('xName', 'X axis name', 'Price per hour, €', { section: 'Scatter' }),
    words('yName', 'Y axis name', 'Rating', { section: 'Scatter' }),
    num('dotScale', 'Dot size per √value', 0, 10, 0.1, 1.8, { section: 'Scatter', unit: 'px' }),
    num('dotOpacity', 'Dot opacity', 0, 1, 0.05, 0.92, { section: 'Scatter' }),
    num('pointLabelDistance', 'Name above dot', 0, 30, 1, 6, { section: 'Scatter', unit: 'px' }),
    flag('autoBarMax', 'Automatic column scale', true, { section: 'Columns' }),
    num('barMax', 'Column scale top', 0, 1e9, 1, 100, { section: 'Columns', when: (s) => s.autoBarMax === false }),
    num('barGap', 'Gap between columns', 0, 95, 1, 22, { section: 'Columns', unit: '% of slot' }),
    num('barRadius', 'Column rounding', 0, 40, 1, 6, { section: 'Columns', unit: 'px' }),
    num('labelRotate', 'Name tilt', -90, 90, 1, 28, { section: 'Columns', unit: '°' }),
    num('innerRadius', 'Hole size', 0, 100, 1, 58, { section: 'Ring', unit: '%' }),
    num('outerRadius', 'Ring size', 1, 100, 1, 84, { section: 'Ring', unit: '%' }),
    num('sliceRounding', 'Slice edge softness', 0, 40, 1, 2, { section: 'Ring', unit: 'px' }),
    num('sliceBorder', 'Gap between slices', 0, 10, 0.5, 2.5, { section: 'Ring', unit: 'px' }),
    num('lineLength1', 'Label line, first part', 0, 80, 1, 14, { section: 'Ring', unit: 'px' }),
    num('lineLength2', 'Label line, second part', 0, 120, 1, 14, { section: 'Ring', unit: 'px' }),
    num('labelGap', 'Gap before label', 0, 30, 1, 5, { section: 'Ring', unit: 'px' }),
    num('axisTextSize', 'Axis numbers', 5, 24, 0.5, 10, { section: 'Text sizes', unit: 'px' }),
    num('axisNameSize', 'Axis names', 5, 24, 0.5, 11, { section: 'Text sizes', unit: 'px' }),
    num('pointLabelSize', 'Scatter names', 5, 24, 0.5, 11, { section: 'Text sizes', unit: 'px' }),
    num('categoryTextSize', 'Column names', 5, 24, 0.5, 11, { section: 'Text sizes', unit: 'px' }),
    num('sliceLabelSize', 'Ring names', 5, 24, 0.5, 11.5, { section: 'Text sizes', unit: 'px' }),
    num('gridLeft', 'Plot left', 0, 200, 1, 34, { section: 'Margins', unit: 'px' }),
    num('gridRight', 'Plot right', 0, 200, 1, 14, { section: 'Margins', unit: 'px' }),
    num('gridTop', 'Plot top', 0, 200, 1, 24, { section: 'Margins', unit: 'px' }),
    num('gridBottom', 'Plot bottom (scatter)', 0, 200, 1, 40, { section: 'Margins', unit: 'px' }),
    num('barGridBottom', 'Plot bottom (columns)', 0, 200, 1, 66, { section: 'Margins', unit: 'px' }),
  ],
  supports: { dataLabels: true, categoryLabels: true, axes: true, grid: true },
  paletteNeeds: ['categorical', 'highlight'],
  interactions: ['tooltip', 'hover-highlight'],
  animation: 'self',
  naturalDuration: (ctx) => ctx.num('interval') * 3 + ctx.num('morphTime') * 3 + 0.6,
  draw(ctx) {
    const rows = ctx.rows.map((r) => ({ name: String(r.name), x: N(r.x), y: N(r.y), v: Math.max(0, N(r.value)) })), all = sum(rows.map((r) => r.v)) || 1, n = rows.length;
    // the tour starts one view after the still one, so it always ends where the still frame is
    const last = VIEWS.indexOf(ctx.str('stillView')), stay = ctx.num('interval'), go = ctx.num('morphTime'), span = stay + go;
    const t = ctx.time === Infinity ? Infinity : ctx.time - 0.6;
    let from = last, to = last, mixT = 1;
    if (t !== Infinity) {
      const leg = clamp(Math.floor(Math.max(0, t) / span), 0, 2), inLeg = Math.max(0, t) - leg * span;
      from = (last + leg) % 3;
      to = (last + leg + 1) % 3;
      mixT = inLeg <= stay ? 0 : go <= 0 ? 1 : (ctx.ease ?? cubicInOut)(clamp((inLeg - stay) / go, 0, 1));
      if (leg === 2 && inLeg >= span) mixT = 1;
    }
    const arrive = t === Infinity ? 1 : clamp((t + 0.6) / 0.6, 0, 1), near = (v: number) => (v === from && v === to ? 1 : v === from ? clamp(1 - mixT * 2.4, 0, 1) : v === to ? clamp((mixT - 0.6) * 2.5, 0, 1) : 0) * arrive;
    const L = ctx.num('gridLeft'), box = area(L, ctx.num('gridTop'), ctx.w - ctx.num('gridRight'), ctx.h - ctx.num('gridBottom')), low = area(L, ctx.num('gridTop'), ctx.w - ctx.num('gridRight'), ctx.h - ctx.num('barGridBottom'));
    const span2 = (k: 'x' | 'y') => {
      const v = rows.map((r) => r[k]), a = Math.min(...v), b = Math.max(...v), pad = (b - a || Math.abs(b) || 1) * 0.12;
      return ctx.bool('autoRange') ? [a - pad, b + pad] : [ctx.num(`${k}Min`), ctx.num(`${k}Max`)];
    };
    const [x0, x1] = span2('x'), [y0, y1] = span2('y'), X = line(x0, x1, box.x, box.r), Y = line(y0, y1, box.b, box.y);
    const top = ctx.bool('autoBarMax') ? peak(rows.map((r) => r.v), 1e-9) * 1.08 : Math.max(1e-9, ctx.num('barMax')), B = line(0, top, low.b, low.y);
    const order = rows.map((_, i) => i).sort((a, b) => rows[b].v - rows[a].v), slot = low.w / n, bw = Math.max(0.5, slot * (1 - ctx.num('barGap') / 100));
    const R = (Math.min(ctx.w * 0.62, ctx.h) / 2) * (ctx.num('outerRadius') / 100), hole = R * Math.min(0.98, ctx.num('innerRadius') / 100), cx = ctx.w / 2, cy = ctx.h / 2;
    let a = 0;
    const turn = new Map(order.map((i) => {
      const f = a;
      a += (rows[i].v / all) * 360;
      return [i, [f, a]] as const;
    }));
    const tint = (i: number) => (ctx.spot ? (order[0] === i ? ctx.c.accent : ctx.c.series[order.indexOf(i) % 4]) : hue(ctx, order.indexOf(i)));

    const axes = (v: number, draw: (g: ReturnType<typeof el>) => void) => {
      const o = near(v);
      if (o > 0.01) draw(el(ctx.root, 'g', { opacity: o < 1 ? Math.round(o * 100) / 100 : undefined }));
    };
    const small = ctx.num('axisTextSize'), axisLabel = (g: ReturnType<typeof el>, x: number, y: number, s: string, at: 'end' | 'middle') => label(ctx, g, x, y, s, { size: small, weight: 400, fill: ctx.c.faint, at, v: at === 'end' ? 'mid' : 'top' });
    axes(0, (g) => {
      for (const v of ticks(Math.min(x0, x1), Math.max(x0, x1), 6)) {
        if (ctx.bool('showGrid')) gridX(ctx, g, box, X(v), null);
        if (ctx.bool('showAxes')) axisLabel(g, X(v), box.b + 7, ctx.fmt(v), 'middle');
      }
      for (const v of ticks(Math.min(y0, y1), Math.max(y0, y1), 5)) {
        if (ctx.bool('showGrid')) gridY(ctx, g, box, Y(v), null);
        if (ctx.bool('showAxes')) axisLabel(g, box.x - 8, Y(v), ctx.fmt(v), 'end');
      }
      if (!ctx.bool('showAxes')) return;
      label(ctx, g, box.r, box.b + 7 + ctx.fs(small) + 5, ctx.str('xName'), { size: ctx.num('axisNameSize'), at: 'end', v: 'top' });
      label(ctx, g, 0, box.y - 12, ctx.str('yName'), { size: ctx.num('axisNameSize') });
    });
    axes(1, (g) => {
      for (const v of ticks(0, top, 4)) {
        if (ctx.bool('showGrid') || v === 0) gridY(ctx, g, low, B(v), null, { solid: v === 0 });
        if (ctx.bool('showAxes')) axisLabel(g, low.x - 8, B(v), ctx.fmt(v), 'end');
      }
    });

    const shape = (v: number, i: number) => {
      const r = rows[i], k = order.indexOf(i);
      if (v === 0) return discOutline(X(r.x), Y(r.y), Math.sqrt(r.v) * ctx.num('dotScale'));
      if (v === 1) return barOutline(low.x + slot * (k + 0.5) - bw / 2, Math.max(0, B(r.v)), bw, Math.max(0.01, low.b - Math.max(0, B(r.v))), ctx.num('barRadius'));
      const [f, e] = turn.get(i)!;
      return sliceOutline(cx, cy, hole, R, f, e);
    };
    // at rest the true outline is used, so corners and curves are exact
    const exact = (v: number, i: number): string => {
      const r = rows[i], k = order.indexOf(i), rad = Math.max(0.01, Math.sqrt(r.v) * ctx.num('dotScale'));
      if (v === 0) return `M${X(r.x) - rad} ${Y(r.y)}a${rad} ${rad} 0 1 1 ${rad * 2} 0a${rad} ${rad} 0 1 1 ${-rad * 2} 0Z`;
      if (v === 1) return tab(low.x + slot * (k + 0.5) - bw / 2, Math.max(0, B(r.v)), bw, Math.max(0, low.b - Math.max(0, B(r.v))), ctx.num('barRadius'), 'up');
      return ringSlice(cx, cy, hole, R, turn.get(i)![0], turn.get(i)![1]);
    };
    const paint = [...order].sort((p, q) => rows[q].v - rows[p].v), edge = (from === 2 ? 1 - mixT : 0) + (to === 2 ? mixT : 0), solid = from === to ? (to === 0 ? 1 : 0) : (from === 0 ? 1 - mixT : 0) + (to === 0 ? mixT : 0);
    for (const i of paint) {
      const r = rows[i], d = from === to || mixT <= 0 ? exact(from, i) : mixT >= 1 ? exact(to, i) : `${poly(between(shape(from, i), shape(to, i), mixT))}Z`;
      live(el(ctx.root, 'path', { d, fill: tint(i), 'fill-opacity': 1 - (1 - ctx.num('dotOpacity')) * solid, stroke: ctx.c.card, 'stroke-width': ctx.num('sliceBorder') * Math.min(1, from === to && to === 2 ? 1 : edge) + solid, 'stroke-linejoin': ctx.num('sliceRounding') > 0 ? 'round' : 'miter', opacity: arrive < 1 ? arrive : undefined }), i, `${r.name}: ${ctx.fmt(r.v)} (${Math.round((r.v / all) * 1000) / 10}%)\n${ctx.str('xName')}: ${ctx.fmt(r.x)}\n${ctx.str('yName')}: ${ctx.fmt(r.y)}`);
    }
    if (ctx.bool('categoryLabels')) {
      axes(0, (g) => rows.forEach((r, i) => label(ctx, g, clamp(X(r.x), 30, ctx.w - 30), Y(r.y) - Math.sqrt(r.v) * ctx.num('dotScale') - ctx.num('pointLabelDistance'), r.name, { size: ctx.num('pointLabelSize'), at: 'middle', halo: 3, attrs: { 'data-cs-rel': `m${i}` } })));
      axes(1, (g) => order.forEach((i, k) => {
        const tilt = ctx.num('labelRotate'), x = low.x + slot * (k + 0.5), size = Math.min(ctx.num('categoryTextSize'), slot * 0.8);
        label(ctx, g, x, low.b + 9, clip(ctx, rows[i].name, tilt ? 90 : slot - 4, size), { size, at: tilt > 0 ? 'start' : tilt < 0 ? 'end' : 'middle', v: 'top', turn: tilt || undefined, attrs: { 'data-cs-rel': `m${i}` } });
      }));
      axes(2, (g) => {
        // labels are lined up down each side and pushed apart until they stop touching
        for (const side of [1, -1]) {
          const size = ctx.num('sliceLabelSize'), step = ctx.fs(size) * 1.32;
          const list = order.map((i) => ({ i, mid: (turn.get(i)![0] + turn.get(i)![1]) / 2 })).filter((s) => (s.mid <= 180 ? 1 : -1) === side && rows[s.i].v / all > 0.012).map((s) => ({ ...s, y: onDial(cx, cy, R + ctx.num('lineLength1'), s.mid).y })).sort((p, q) => p.y - q.y);
          for (let k = 1; k < list.length; k++) list[k].y = Math.max(list[k].y, list[k - 1].y + step);
          const over = list.length ? list[list.length - 1].y - (ctx.h - 6) : 0;
          if (over > 0) for (let k = list.length - 1, lim = ctx.h - 6; k >= 0; k--, lim -= step) list[k].y = Math.min(list[k].y, lim);
          for (const s of list) {
            const p = onDial(cx, cy, R + 3, s.mid), x = cx + side * (R + ctx.num('lineLength1') + ctx.num('lineLength2')), kx = cx + side * (R + ctx.num('lineLength1'));
            el(g, 'path', { d: `M${p.x} ${p.y}L${kx} ${s.y}H${x}`, fill: 'none', stroke: ctx.c.rule, 'stroke-width': ctx.sw(1), 'data-cs-rel': `m${s.i}` });
            const text = `${rows[s.i].name}${ctx.bool('dataLabels') ? `  ${Math.round((rows[s.i].v / all) * 100)}%` : ''}`;
            label(ctx, g, x + side * ctx.num('labelGap'), s.y, clip(ctx, text, Math.max(20, side > 0 ? ctx.w - x - 8 : x - 8), size), { size, at: side > 0 ? 'start' : 'end', v: 'mid', attrs: { 'data-cs-rel': `m${s.i}` } });
          }
        }
      });
    }
    if (ctx.bool('dataLabels')) axes(1, (g) => order.forEach((i, k) => slot > 18 && label(ctx, g, low.x + slot * (k + 0.5), Math.max(0, B(rows[i].v)) - 6, ctx.fmt(rows[i].v), { size: 11, weight: 600, fill: ctx.c.ink, at: 'middle' })));
  },
});
