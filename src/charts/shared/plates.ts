// Countable columns: a value is drawn as a stack of thin plates, one per unit, the way coins
// stack. Every nth plate is longer, like the marks on a ruler, so tall stacks can be read
// without counting. The last plate is cut to the fraction that is left over.

import type { Settings } from '../../core/types';
import { noise, wiggle } from '../../core/rnd';
import { clamp, el, num, pop, reach, type DrawContext, type VNode } from './kit';

export interface Stack {
  /** middle of the column */
  x: number;
  /** y of the ground the first plate stands on */
  base: number;
  /** how many plates (may end in a fraction) */
  count: number;
  /** distance from one plate to the next */
  pitch: number;
  width: number;
  thick: number;
  /** random length differences, px */
  uneven?: number;
  /** random transparency, 0..1 */
  mottled?: number;
  /** every nth plate is longer (0 = none) */
  ruler?: number;
  fill: string;
  /** outlined plates instead of solid ones */
  hollow?: string;
  /** plates already stacked underneath (keeps the ruler marks in step) */
  from?: number;
  delay?: number;
  seed?: number;
}

/** Draw a stack; returns the y of its top edge. */
export function stack(ctx: DrawContext, parent: VNode, o: Stack): number {
  const whole = Math.min(600, Math.max(0, o.count)), n = Math.ceil(whole - 1e-6), from = o.from ?? 0;
  const thick = Math.min(ctx.sw(o.thick), Math.max(0.2, o.pitch * 0.92));
  for (let i = 0; i < n; i++) {
    const part = clamp(whole - i, 0, 1), k = from + i;
    const long = o.ruler && (k + 1) % o.ruler === 0 ? Math.min(6, o.width * 0.16) : 0;
    const full = Math.max(0.5, o.width - (o.uneven ?? 0) * noise(k + (o.seed ?? 0) * 97, 1)) + long * 2;
    const y = o.base - o.pitch * (i + 1) + (o.pitch - thick) / 2;
    const x = o.x - full / 2 + (o.uneven ?? 0) * 0.25 * wiggle(k + (o.seed ?? 0) * 97, 2);
    el(parent, 'rect', {
      x, y, width: full * part, height: thick, rx: Math.min(thick / 2, 1.6),
      fill: o.hollow ? 'none' : o.fill, stroke: o.hollow ? o.fill : undefined, 'stroke-width': o.hollow ? 0.9 : undefined, 'stroke-dasharray': o.hollow || undefined,
      'fill-opacity': o.mottled && !o.hollow ? 1 - o.mottled * noise(k + (o.seed ?? 0) * 97, 3) : undefined,
    }, i % 2 ? reach(x, (o.delay ?? 0) + i * 0.012, 0.35) : pop((o.delay ?? 0) + i * 0.012, 0.35, x + full, y + thick / 2));
  }
  return o.base - whole * o.pitch;
}

/** The options every plate chart shares. */
export const plateFields = (d: { value: number; pitch: number; width: number; thick: number; max?: number }) => [
  num('unitValue', 'Value per plate', 0.1, 1000, 0.1, d.value, { section: 'Plates' }),
  num('plateStep', 'Plate spacing', 2, 24, 0.5, d.pitch, { section: 'Plates', unit: 'px' }),
  num('plateLength', 'Plate length', 3, d.max ?? 90, 1, d.width, { section: 'Plates', unit: 'px' }),
  num('plateWidth', 'Plate thickness', 0.3, 16, 0.1, d.thick, { section: 'Plates', unit: 'px' }),
  num('widthJitter', 'Length variation', 0, 12, 0.5, 0, { section: 'Plates', unit: 'px', help: 'Uneven ends, like a hand-stacked pile.' }),
  num('opacityJitter', 'Opacity variation', 0, 0.9, 0.05, 0, { section: 'Plates' }),
];

/** Plate spacing that keeps the tallest stack inside `room`. */
export const fitPitch = (ctx: DrawContext, tallest: number, room: number) => {
  const want = ctx.num('plateStep');
  return ctx.bool('autoFit') ? Math.min(want, room / Math.max(1, tallest)) : want;
};
/** Plate length for a slot (never wider than the slot allows when fitting). */
export const fitLength = (ctx: DrawContext, slot: number) => (ctx.bool('autoFit') ? Math.min(ctx.num('plateLength'), slot * 0.78) : ctx.num('plateLength'));
export const affix = (ctx: DrawContext, v: number) => `${ctx.str('unitPrefix')}${ctx.fmt(v)}${ctx.str('unitSuffix')}`;
export const plural = (s: Settings, key: string) => String(s[key] ?? '');
