// The drawing kit every chart is built with: text, scales, axes, slots, legends, entrances.
// It fixes the house style in one place: sentence-case labels set at readable sizes, ink
// baselines, dotted grids, and a reading note under the chart.

import type { DrawContext } from '../../core/chart';
import { contrast, flatten, isLight, mix, toHex } from '../../core/color';
import { EFFECT_EASE, type EaseFn } from '../../core/ease';
import { measure } from '../../core/text/metrics';
import type { BooleanField, ColorField, ColumnSpec, Field, NumberField, SelectField, Settings, TextField } from '../../core/types';
import { el, hit, keyed, tip, txt, type AttrInput, type Enter, type VNode } from '../../core/vnode';

export { el, hit, keyed, tip };
export type { DrawContext, VNode };

// ── settings shorthands ─────────────────────────────────────────────────────

type Extra = { section?: string; unit?: string; help?: string; when?: (s: Settings) => boolean; placeholder?: string };
/** A number option. */
export const num = (key: string, label: string, min: number, max: number, step: number, value: number, x: Extra = {}): NumberField => ({ key, label, group: 'options', type: 'number', min, max, step, default: value, ...x });
/** An on/off option. */
export const flag = (key: string, label: string, value: boolean, x: Extra = {}): BooleanField => ({ key, label, group: 'options', type: 'boolean', default: value, ...x });
/** A menu: 'a:Label A|b:Label B'. The first choice is the default. */
export const menu = (key: string, label: string, choices: string, x: Extra = {}): SelectField => {
  const options = choices.split('|').map((c) => ({ value: c.slice(0, c.indexOf(':')), label: c.slice(c.indexOf(':') + 1) }));
  return { key, label, group: 'options', type: 'select', options, default: options[0].value, ...x };
};
/** A wording option. */
export const words = (key: string, label: string, value: string, x: Extra = {}): TextField => ({ key, label, group: 'options', type: 'text', default: value, ...x });
/** A colour option ('' = from the palette). */
export const tint = (key: string, label: string, x: Extra = {}): ColorField => ({ key, label, group: 'options', type: 'color', default: '', ...x });
export const inSection = (section: string, ...fields: Field[]): Field[] => fields.map((f) => ({ ...f, section }));
export const EMPHASIS = 'auto:As the palette does|on:On|off:Off';

/** Data columns: 'key:Label' with t/n/d for text, number, date; a trailing ? makes it optional. */
export const col = (key: string, label: string, type: 't' | 'n' | 'd', role?: ColumnSpec['role'], x: Partial<ColumnSpec> = {}): ColumnSpec => ({ key, label, type: type === 'n' ? 'number' : type === 'd' ? 'date' : 'text', role, ...x });

// ── numbers ─────────────────────────────────────────────────────────────────

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const peak = (a: number[], floor = 0) => a.reduce((x, y) => (y > x ? y : x), floor);
export const least = (a: number[], ceil = 0) => a.reduce((x, y) => (y < x ? y : x), ceil);
export const N = (v: unknown): number => Number(v) || 0;

/** A straight-line scale from [d0, d1] to [r0, r1]. */
export function line(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
  const span = d1 - d0 || 1;
  return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}

/** A round step (1, 2, 2.5 or 5 × a power of ten) that splits `span` into about `count` parts. */
export function roundStep(span: number, count: number): number {
  const raw = Math.max(1e-9, span) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const lead = raw / mag;
  return (lead <= 1 ? 1 : lead <= 2 ? 2 : lead <= 2.5 ? 2.5 : lead <= 5 ? 5 : 10) * mag;
}

export function ticks(lo: number, hi: number, count: number): number[] {
  if (!(hi > lo)) return [lo];
  const step = roundStep(hi - lo, count);
  const out: number[] = [];
  for (let i = Math.ceil(lo / step - 1e-6); i * step <= hi + step * 1e-6 && out.length < 60; i++) out.push(Math.round(i * step * 1e9) / 1e9);
  return out;
}

/** Shares of a whole as whole numbers that add up exactly (largest remainders get the spares). */
export function apportion(values: number[], total: number): number[] {
  const all = sum(values.map((v) => Math.max(0, v)));
  if (all <= 0) return values.map(() => 0);
  const exact = values.map((v) => (Math.max(0, v) / all) * total);
  const out = exact.map(Math.floor);
  const order = exact.map((v, i) => ({ i, rest: v - Math.floor(v) })).sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (let k = 0, spare = total - sum(out); k < spare; k++) out[order[k % order.length].i]++;
  return out;
}

export const quantile = (sorted: number[], q: number): number => {
  if (!sorted.length) return 0;
  const at = (sorted.length - 1) * q, i = Math.floor(at);
  return sorted[i] + (sorted[Math.min(sorted.length - 1, i + 1)] - sorted[i]) * (at - i);
};

/**
 * Evenly spaced slots along `room`: `want` px apart, squeezed when they wouldn't fit (if `fit`),
 * and centred when they need less.
 */
export function slots(count: number, want: number, room: number, fit = true): { step: number; at: (i: number) => number; squeeze: number } {
  const step = fit ? Math.min(want, room / Math.max(1, count)) : want;
  const start = (room - step * count) / 2;
  return { step, squeeze: step / Math.max(1e-6, want), at: (i) => start + step * (i + 0.5) };
}

/** Rows in the order the Order menu asks for. */
export function ordered<T>(rows: T[], value: (r: T) => number, how: string): T[] {
  if (how === 'desc') return [...rows].sort((a, b) => value(b) - value(a));
  if (how === 'asc') return [...rows].sort((a, b) => value(a) - value(b));
  return rows;
}
export const ORDER = 'data:As in the data|desc:Largest first|asc:Smallest first';

/** Unique values in the order they first appear. */
export const uniq = (a: string[]): string[] => [...new Set(a)];

// ── dates (plain calendar days, no time zones) ──────────────────────────────

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export interface Day { y: number; m: number; d: number; wd: number; n: number }
/** "2026-04-09" (or anything Date can read) → a calendar day; null when it isn't a date. */
export function day(v: unknown): Day | null {
  const s = String(v ?? '').trim();
  const iso = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/.exec(s);
  let ms: number;
  if (iso) ms = Date.UTC(+iso[1], +iso[2] - 1, +(iso[3] ?? 1));
  else {
    const t = new Date(s);
    if (!s || Number.isNaN(t.getTime()) || !/\d/.test(s)) return null;
    ms = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  }
  const u = new Date(ms);
  return { y: u.getUTCFullYear(), m: u.getUTCMonth(), d: u.getUTCDate(), wd: (u.getUTCDay() + 6) % 7, n: Math.round(ms / 864e5) };
}
export const dayText = (v: unknown): string => {
  const x = day(v);
  return x ? `${x.d} ${MON[x.m]}` : String(v ?? '');
};
export const monthName = (m: number) => MON[((m % 12) + 12) % 12];
/** The nth day after a start date, as "2026-04-09" (for demo data). */
export const isoDay = (y: number, m: number, d: number, plus: number) => new Date(Date.UTC(y, m - 1, d + plus)).toISOString().slice(0, 10);

// ── text ────────────────────────────────────────────────────────────────────

export interface TextOptions {
  size?: number;
  weight?: number;
  fill?: string;
  /** where x sits: start (default), middle or end */
  at?: 'start' | 'middle' | 'end';
  /** where y sits: base (default), mid or top */
  v?: 'base' | 'mid' | 'top';
  /** paper-coloured outline width */
  halo?: number;
  haloColor?: string;
  italic?: boolean;
  /** degrees, around (x, y) */
  turn?: number;
  enter?: Enter;
  attrs?: AttrInput;
}

/** Write a label. Sizes are before the "Chart label size" setting. */
export function label(ctx: DrawContext, parent: VNode, x: number, y: number, text: string | number, o: TextOptions = {}): VNode {
  const size = ctx.fs(o.size ?? 11);
  let attrs = o.attrs;
  if (o.halo && attrs) {
    // outlined text is drawn twice, so what the live view looks for goes on a group around both
    const hooks = Object.entries(attrs).filter(([k]) => /^(data-|class$|style$|pointer-events$)/.test(k));
    if (hooks.length) {
      parent = el(parent, 'g', Object.fromEntries(hooks));
      attrs = Object.fromEntries(Object.entries(attrs).filter(([k]) => !hooks.some(([h]) => h === k)));
    }
  }
  const base = o.v === 'mid' ? y + size * 0.36 : o.v === 'top' ? y + size * 0.78 : y;
  const n = txt(parent, {
    x, y: base, 'font-size': size, 'font-weight': o.weight ?? 500, fill: o.fill ?? ctx.c.soft,
    'text-anchor': o.at && o.at !== 'start' ? o.at : undefined,
    'font-style': o.italic ? 'italic' : undefined,
    transform: o.turn ? `rotate(${o.turn} ${x} ${y})` : undefined,
    ...attrs,
  }, text, o.enter);
  if (o.halo) n.halo = { color: o.haloColor ?? ctx.c.card, width: o.halo };
  return n;
}

export const textWidth = (ctx: DrawContext, text: string, size = 11, weight = 500) => measure(text, ctx.fs(size), weight);

/** Shorten a label with … so it fits. */
export function clip(ctx: DrawContext, text: string, room: number, size = 11, weight = 500): string {
  if (textWidth(ctx, text, size, weight) <= room) return text;
  let s = text;
  while (s.length > 1 && textWidth(ctx, `${s}…`, size, weight) > room) s = s.slice(0, -1).trimEnd();
  return s.length > 1 ? `${s}…` : s;
}

/** The size (down to `min`) at which every one of these labels fits its room. */
export const snug = (ctx: DrawContext, texts: string[], room: number, size: number, weight = 500, min = 8) => Math.max(Math.min(min, size), Math.min(size, (size * room) / Math.max(1, peak(texts.map((t) => textWidth(ctx, t, size, weight))))));

/** The widest of some labels, capped (for a label column). */
export const widest = (ctx: DrawContext, texts: string[], size = 11, weight = 500, cap = Infinity) => Math.min(cap, peak(texts.map((t) => textWidth(ctx, t, size, weight))));

/** Black or white-ish text, whichever reads better on this fill. */
export function onFill(ctx: DrawContext, fill: string): string {
  const flat = toHex(flatten(fill, ctx.c.card));
  const a = ctx.c.card, b = ctx.c.ink;
  // light text is preferred on strong fills unless dark text is clearly easier to read
  const light = isLight(a) ? a : b, dark = isLight(a) ? b : a;
  return contrast(light, flat) >= 3.2 || contrast(light, flat) > contrast(dark, flat) ? light : dark;
}

// ── entrances ───────────────────────────────────────────────────────────────

export const fade = (delay = 0, dur = 0.5): Enter => ({ fx: 'fade', delay, dur });
export const pop = (delay = 0, dur = 0.45, ox?: number, oy?: number): Enter => ({ fx: 'pop', delay, dur, ox, oy });
export const trace = (delay = 0, dur = 0.9): Enter => ({ fx: 'draw', delay, dur });
export const rise = (oy: number, delay = 0, dur = 0.7): Enter => ({ fx: 'rise', delay, dur, oy });
export const reach = (ox: number, delay = 0, dur = 0.7): Enter => ({ fx: 'reach', delay, dur, ox });
export const settle = (delay = 0, oy = -10, ox = 0, dur = 0.5): Enter => ({ fx: 'settle', delay, dur, ox, oy });
/** Delays for mark i of n spread across `total` seconds. */
export const wave = (i: number, n: number, total = 0.6, start = 0) => start + (n > 1 ? (i / (n - 1)) * total : 0);

/** Progress of a self-animated part at the current moment (0..1, eased). */
export function progress(ctx: DrawContext, delay: number, dur: number, ease: EaseFn = EFFECT_EASE.rise): number {
  if (ctx.time === Infinity) return 1;
  const p = (ctx.time - delay * ctx.stagger) / Math.max(1e-6, dur);
  return p <= 0 ? 0 : p >= 1 ? 1 : (ctx.ease ?? ease)(p);
}

// ── layout ──────────────────────────────────────────────────────────────────

export interface Area { x: number; y: number; w: number; h: number; r: number; b: number }
export const area = (x: number, y: number, r: number, b: number): Area => ({ x, y, r, b, w: Math.max(1, r - x), h: Math.max(1, b - y) });

/** Write the reading note under the chart (when shown) and return the space left above it. */
export function noted(ctx: DrawContext, auto: string): Area {
  if (!ctx.bool('showCaption')) return area(0, 0, ctx.w, ctx.h);
  const text = ctx.str('caption') || auto;
  label(ctx, ctx.root, 0, ctx.h - 2, clip(ctx, text, ctx.w, 10.5, 400), { size: 10.5, weight: 400, fill: ctx.c.faint, enter: fade(0.5, 0.6) });
  return area(0, 0, ctx.w, ctx.h - ctx.fs(10.5) - 14);
}

export interface Key { text: string; fill?: string; ring?: string; line?: string; dash?: string; opacity?: number; key?: string }
/** A legend. `place` is where it goes when the Legend setting is "As designed". Returns the space left. */
export function legend(ctx: DrawContext, box: Area, items: Key[], place: 'top' | 'right' | 'bottom' | 'none', size = 10.5): Area {
  const set = ctx.str('legend');
  const where = !set || set === 'auto' ? place : set === 'hidden' ? 'none' : (set as 'top' | 'right' | 'bottom');
  if (where === 'none' || !items.length) return box;
  const dot = ctx.fs(9), gap = 6, row = ctx.fs(size) + 8;
  const g = el(ctx.root, 'g');
  const one = (k: Key, x: number, y: number, i: number, room = Infinity) => {
    const e = fade(0.15 + i * 0.05);
    if (k.line) el(g, 'line', { x1: x, x2: x + dot + 3, y1: y, y2: y, stroke: k.line, 'stroke-width': ctx.sw(1.6), 'stroke-dasharray': k.dash }, e);
    else el(g, 'circle', { cx: x + dot / 2, cy: y, r: k.ring ? dot / 2 - 0.8 : dot / 2, fill: k.fill ?? 'none', stroke: k.ring, 'stroke-width': k.ring ? 1.6 : undefined, 'fill-opacity': k.opacity }, e);
    const t = label(ctx, g, x + dot + gap, y, clip(ctx, k.text, room, size), { size, v: 'mid', enter: e });
    if (k.key) keyed(t, k.key);
  };
  const widths = items.map((k) => dot + gap + textWidth(ctx, k.text, size));
  if (where === 'right') {
    const w = Math.min(box.w * 0.4, peak(widths));
    const top = box.y + Math.max(row / 2, (box.h - row * items.length) / 2);
    items.forEach((k, i) => one(k, box.r - w, top + i * row, i, w - dot - gap));
    return area(box.x, box.y, box.r - w - 20, box.b);
  }
  const lines: number[][] = [[]];
  let x = 0;
  items.forEach((_, i) => {
    if (x && x + widths[i] > box.w) {
      lines.push([]);
      x = 0;
    }
    lines[lines.length - 1].push(i);
    x += widths[i] + 18;
  });
  const tall = lines.length * row;
  const y0 = where === 'top' ? box.y + row / 2 - 2 : box.b - tall + row / 2;
  lines.forEach((ids, l) => {
    let at = box.x;
    for (const i of ids) {
      one(items[i], at, y0 + l * row, i);
      at += widths[i] + 18;
    }
  });
  return where === 'top' ? area(box.x, box.y + tall + 8, box.r, box.b) : area(box.x, box.y, box.r, box.b - tall - 8);
}

// ── axes ────────────────────────────────────────────────────────────────────

export const DOTS = '1 4';
/** A horizontal gridline with its number at the left end. */
export function gridY(ctx: DrawContext, parent: VNode, box: Area, y: number, text: string | null, o: { solid?: boolean; delay?: number } = {}): void {
  el(parent, 'line', { x1: box.x, x2: box.r, y1: y, y2: y, stroke: o.solid ? ctx.c.rule : ctx.c.rule, 'stroke-width': o.solid ? 1 : 0.9, 'stroke-dasharray': o.solid ? undefined : DOTS, 'stroke-linecap': 'round' }, fade(o.delay ?? 0));
  if (text !== null) label(ctx, parent, box.x - 8, y, text, { size: 10, weight: 400, fill: ctx.c.faint, at: 'end', v: 'mid', enter: fade(o.delay ?? 0) });
}
/** A vertical gridline with its number underneath. */
export function gridX(ctx: DrawContext, parent: VNode, box: Area, x: number, text: string | null, o: { solid?: boolean; delay?: number } = {}): void {
  el(parent, 'line', { x1: x, x2: x, y1: box.y, y2: box.b, stroke: ctx.c.rule, 'stroke-width': o.solid ? 1 : 0.9, 'stroke-dasharray': o.solid ? undefined : DOTS, 'stroke-linecap': 'round' }, fade(o.delay ?? 0));
  if (text !== null) label(ctx, parent, x, box.b + 8, text, { size: 10, weight: 400, fill: ctx.c.faint, at: 'middle', v: 'top', enter: fade(o.delay ?? 0) });
}
/** The ink line marks stand on. */
export const floor = (ctx: DrawContext, parent: VNode, x1: number, x2: number, y: number, enter: Enter = trace(0, 0.6)) => el(parent, 'line', { x1, x2, y1: y, y2: y, stroke: ctx.c.ink, 'stroke-width': ctx.sw(1) }, enter);

// ── colour ──────────────────────────────────────────────────────────────────

/** Step k of n on the quiet → strong ramp. */
export function shade(ctx: DrawContext, k: number, n: number): string {
  const s = ctx.c.seq, last = s.length - 1;
  if (n <= 1) return s[last];
  const at = clamp(k / (n - 1), 0, 1) * last, i = Math.floor(at);
  // a spotlight palette's last step is its accent: keep that jump crisp
  if (i >= last || (ctx.spot && i === last - 1)) return at >= last - 1e-6 ? s[last] : s[last - 1];
  return at === i ? s[i] : mix(s[i], s[i + 1], at - i);
}
/** The colour of category i. */
export const hue = (ctx: DrawContext, i: number) => ctx.c.series[((i % ctx.c.series.length) + ctx.c.series.length) % ctx.c.series.length];
/** Whether an "As the palette does / On / Off" option is on. */
export const wants = (ctx: DrawContext, key: string, palette: boolean) => (ctx.str(key) === 'auto' ? palette : ctx.str(key) === 'on');
/** A quiet companion of a colour (for the earlier period, the unfilled part…). */
export const hush = (ctx: DrawContext, c: string, t = 0.6) => mix(toHex(flatten(c, ctx.c.card)), ctx.c.card, t);

// ── paths ───────────────────────────────────────────────────────────────────

export type P = [number, number];
const f = (v: number) => Math.round(v * 100) / 100;
export const poly = (pts: P[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('');
/**
 * A smooth curve through points that never overshoots them (monotone cubic; `ease` 0 = straight
 * segments, 1 = fully smooth).
 */
export function smooth(pts: P[], ease = 1): string {
  if (pts.length < 3 || ease <= 0) return poly(pts);
  const n = pts.length, slope: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) slope.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0] || 1e-9));
  m.push(slope[0]);
  for (let i = 1; i < n - 1; i++) m.push(slope[i - 1] * slope[i] <= 0 ? 0 : (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i]));
  m.push(slope[n - 2]);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], dx = (x1 - x0) / 3;
    const s0 = slope[i] + (m[i] - slope[i]) * ease, s1 = slope[i] + (m[i + 1] - slope[i]) * ease;
    d += `C${f(x0 + dx)} ${f(y0 + dx * s0)} ${f(x1 - dx)} ${f(y1 - dx * s1)} ${f(x1)} ${f(y1)}`;
  }
  return d;
}
/** The same curve closed down to a base line. */
export const under = (pts: P[], base: number, ease = 1) => (pts.length ? `${smooth(pts, ease)}L${f(pts[pts.length - 1][0])} ${f(base)}L${f(pts[0][0])} ${f(base)}Z` : '');
/** A bar with only its far end rounded. dir: which way it points. */
export function tab(x: number, y: number, w: number, h: number, r: number, dir: 'up' | 'down' | 'right' | 'left'): string {
  w = Math.max(0, w);
  h = Math.max(0, h);
  const across = dir === 'up' || dir === 'down' ? w : h, along = dir === 'up' || dir === 'down' ? h : w;
  const q = Math.max(0, Math.min(r, across / 2, along));
  const R = x + w, B = y + h;
  if (dir === 'up') return `M${f(x)} ${f(B)}V${f(y + q)}Q${f(x)} ${f(y)} ${f(x + q)} ${f(y)}H${f(R - q)}Q${f(R)} ${f(y)} ${f(R)} ${f(y + q)}V${f(B)}Z`;
  if (dir === 'down') return `M${f(x)} ${f(y)}V${f(B - q)}Q${f(x)} ${f(B)} ${f(x + q)} ${f(B)}H${f(R - q)}Q${f(R)} ${f(B)} ${f(R)} ${f(B - q)}V${f(y)}Z`;
  if (dir === 'right') return `M${f(x)} ${f(y)}H${f(R - q)}Q${f(R)} ${f(y)} ${f(R)} ${f(y + q)}V${f(B - q)}Q${f(R)} ${f(B)} ${f(R - q)} ${f(B)}H${f(x)}Z`;
  return `M${f(R)} ${f(y)}H${f(x + q)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + q)}V${f(B - q)}Q${f(x)} ${f(B)} ${f(x + q)} ${f(B)}H${f(R)}Z`;
}
/** An S-shaped link between two points, leaving and arriving level. */
export const link = (x0: number, y0: number, x1: number, y1: number, bend = 0.5) => `M${f(x0)} ${f(y0)}C${f(x0 + (x1 - x0) * bend)} ${f(y0)} ${f(x1 - (x1 - x0) * bend)} ${f(y1)} ${f(x1)} ${f(y1)}`;

/** A top-to-bottom fade of one colour; returns the fill to use. Ids are per drawing, so stay stable. */
export function fadeFill(ctx: DrawContext, color: string, top: number, bottom = 0): string {
  const defs = ctx.root.children.find((n) => n.tag === 'defs') ?? el(ctx.root, 'defs');
  const id = `wash${defs.children.length}`;
  const g = el(defs, 'linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
  el(g, 'stop', { offset: '0%', 'stop-color': color, 'stop-opacity': top });
  el(g, 'stop', { offset: '100%', 'stop-color': color, 'stop-opacity': bottom });
  return `url(#${id})`;
}

/** Hover hooks: a tooltip and a highlight group on one mark. */
export function live<T extends VNode>(n: T, key: string | number, text?: string): T {
  keyed(n, `m${key}`);
  if (text) tip(n, text);
  return n;
}

/** Push labels apart so none sit closer than `gap`, moving each as little as possible. */
export function spread(ys: number[], gap: number, lo: number, hi: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y), out = order.map((o) => o.y);
  for (let pass = 0; pass < 60; pass++) {
    for (let k = 1; k < out.length; k++) if (out[k] - out[k - 1] < gap) {
      const m = (out[k] + out[k - 1]) / 2;
      out[k - 1] = m - gap / 2;
      out[k] = m + gap / 2;
    }
    if (out.length) {
      out[0] = Math.max(lo, out[0]);
      out[out.length - 1] = Math.min(hi, out[out.length - 1]);
    }
  }
  const back: number[] = [];
  order.forEach((o, k) => (back[o.i] = out[k]));
  return back;
}
