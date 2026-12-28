// The artboard card: background, title, subtitle, chart area, a hairline and the source line.
// At the "Default card" size everything is at 1x; at other sizes everything scales by
// k = sqrt(area / default area), so a story or a slide keeps the same proportions.

import type { ChartDef } from './chart';
import { ARTBOARD_PRESETS, fontStack } from './settings';
import { lineBox, wrap } from './text/metrics';
import { toneOf, type Theme } from './theme';
import type { Settings } from './types';
import { el, txt, type VNode } from './vnode';

export interface TextBlock {
  /** left edge */
  x: number;
  lines: string[];
  size: number;
  weight: number;
  letterSpacing: number;
  /** y of the first line's top */
  top: number;
  ascent: number;
  lineHeight: number;
  height: number;
}

export interface FrameLayout {
  width: number;
  height: number;
  k: number;
  pad: number;
  title: TextBlock;
  sub: TextBlock;
  src: TextBlock;
  region: { x: number; y: number; w: number; h: number };
  body: { x: number; y: number; scale: number; w: number; h: number };
}

/** The card's type: size and weight of each line, and the space after it. */
const TYPE = {
  title: { size: 20, weight: 600, tracking: -0.015, leading: 1.22, after: 5 },
  sub: { size: 13, weight: 400, tracking: 0, leading: 1.4, after: 18 },
  src: { size: 10.5, weight: 400, tracking: 0, leading: 1.35, before: 22 },
};

function block(text: string, t: { size: number; weight: number; tracking: number; leading: number }, scale: number, maxW: number, top: number, x: number): TextBlock {
  const size = t.size * scale;
  const lb = lineBox(size);
  const letterSpacing = t.tracking * size;
  const lh = size * t.leading;
  const lines = text.trim() ? text.trim().split('\n').flatMap((para) => (para.trim() ? wrap(para.trim(), maxW, size, t.weight, { letterSpacing }) : [''])) : [];
  return { x, lines, size, weight: t.weight, letterSpacing, top, ascent: lb.ascent + (lh - lb.height) / 2, lineHeight: lh, height: lines.length * lh };
}

function computeLayout(def: ChartDef, s: Settings, W: number, H: number | null, k: number): FrameLayout {
  const pad = Number(s.padding ?? 30) * k;
  const innerW = Math.max(40, W - 2 * pad);
  const pct = (key: string) => (Number(s[key] ?? 100) / 100) * k;
  let y = pad;
  const title = block(String(s.title ?? ''), TYPE.title, pct('titleSize'), innerW, y, pad);
  if (title.lines.length) y += title.height + TYPE.title.after * k;
  const sub = block(String(s.subtitle ?? ''), TYPE.sub, pct('subtitleSize'), innerW, y, pad);
  if (sub.lines.length) y += sub.height;
  if (title.lines.length || sub.lines.length) y += TYPE.sub.after * k;
  const src = block(String(s.source ?? ''), TYPE.src, pct('sourceSize'), innerW, 0, pad);
  const foot = (src.lines.length ? TYPE.src.before * k + src.height : 0) + pad * (src.lines.length ? 0.72 : 1);
  const regionH = H === null ? def.card.chartHeight * k : Math.max(40, H - y - foot);
  const height = H === null ? Math.round(y + regionH + foot) : H;
  const region = { x: pad, y, w: innerW, h: regionH };
  src.top = region.y + region.h + TYPE.src.before * k;
  let body: FrameLayout['body'];
  if (def.size.responsive) body = { x: region.x, y: region.y, scale: k, w: region.w / k, h: region.h / k };
  else {
    const scale = Math.min(region.w / def.size.w, region.h / def.size.h);
    body = { x: region.x + (region.w - def.size.w * scale) / 2, y: region.y + (region.h - def.size.h * scale) / 2, scale, w: def.size.w, h: def.size.h };
  }
  return { width: W, height, k, pad, title, sub, src, region, body };
}

/** Artboard size for the current settings: [width, height | null (auto)]. */
export function artboardSize(def: ChartDef, s: Settings): [number, number | null] {
  const preset = String(s.artboard ?? 'original');
  if (preset === 'custom') return [Number(s.width) || 1200, Number(s.height) || 800];
  const p = ARTBOARD_PRESETS.find((a) => a.value === preset);
  if (p && p.w) return [p.w, p.h];
  return [def.card.width, null];
}

export function layoutFrame(def: ChartDef, s: Settings): FrameLayout {
  const [W, H] = artboardSize(def, s);
  if (H === null) return computeLayout(def, s, W, null, 1);
  const base = computeLayout(def, s, def.card.width, null, 1);
  const k = Math.sqrt((W * H) / (base.width * base.height));
  return computeLayout(def, s, W, H, k);
}

/** The card's background in this palette. */
export const cardColor = (def: ChartDef, theme: Theme): string => toneOf(theme, def.card.dark).card;

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Build the root <svg> with background and text; returns the root and the chart body group. */
export function buildFrame(def: ChartDef, s: Settings, theme: Theme, L: FrameLayout): { root: VNode; body: VNode } {
  const c = toneOf(theme, def.card.dark);
  const root: VNode = {
    tag: 'svg',
    attrs: {
      xmlns: 'http://www.w3.org/2000/svg',
      width: L.width,
      height: L.height,
      viewBox: `0 0 ${L.width} ${L.height}`,
      'font-family': fontStack(s.fontFamily),
    },
    children: [],
  };
  if (s.background !== 'transparent') {
    const r = Math.min(Math.max(0, Number(s.cornerRadius) || 0), L.width / 2, L.height / 2);
    el(root, 'rect', { x: 0, y: 0, width: L.width, height: L.height, rx: r || undefined, fill: String(s.bgColor || '') || c.card });
  }
  const write = (b: TextBlock, fill: string) =>
    b.lines.forEach((line, i) =>
      txt(root, {
        x: r2(b.x),
        y: r2(b.top + i * b.lineHeight + b.ascent),
        'font-size': r2(b.size),
        'font-weight': b.weight,
        'letter-spacing': b.letterSpacing ? r2(b.letterSpacing) : undefined,
        fill,
      }, line),
    );
  write(L.title, c.ink);
  write(L.sub, c.soft);
  if (L.src.lines.length) {
    const y = r2(L.src.top - 9 * L.k);
    el(root, 'line', { x1: r2(L.pad), x2: r2(L.width - L.pad), y1: y, y2: y, stroke: c.grid, 'stroke-width': r2(L.k) });
    write(L.src, c.faint);
  }
  const body = el(root, 'g', {
    transform: `translate(${r2(L.body.x)} ${r2(L.body.y)}) scale(${Math.round(L.body.scale * 10000) / 10000})`,
    'data-cs-body': 1,
  });
  return { root, body };
}
