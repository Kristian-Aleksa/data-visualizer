// A tiny virtual SVG tree. Charts build it with el()/txt()/tip(). The tree is then either
// mounted into a live <svg> (preview, embed, standalone HTML) or serialized (SVG/MP4 export).
//
// A mark that takes part in the entrance animation carries an Enter: which effect, when it
// starts and how long it takes. Every frame is computed from that, never left to the browser.

import type { EaseFn } from './ease';

export type AttrValue = string | number;
export type AttrInput = Record<string, AttrValue | undefined | null | false>;

/**
 * How a mark arrives:
 *  fade  – appears;  pop – scales up from its middle (or from `ox`, `oy`);
 *  draw  – a line draws itself;  rise – grows up from the line y = `oy`;
 *  reach – grows sideways from the line x = `ox`;  settle – drops into place from `oy` px away.
 */
export type Effect = 'fade' | 'pop' | 'draw' | 'rise' | 'reach' | 'settle';

export interface Enter {
  fx: Effect;
  /** seconds */
  delay: number;
  /** seconds */
  dur: number;
  ease?: EaseFn;
  ox?: number;
  oy?: number;
}

/** A text halo (a paper-coloured outline behind labels). */
export interface Halo {
  color: string;
  width: number;
}

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface VNode {
  tag: string;
  attrs: Record<string, AttrValue>;
  children: VNode[];
  text?: string;
  anim?: Enter;
  /** Tooltip text (shown as the element's <title>). */
  tip?: string;
  /** Hover-highlight group: marks sharing a key light up together. */
  key?: string;
  halo?: Halo;
  /** Cached geometry, filled lazily by the animation code. */
  _len?: number;
  _box?: Box | null;
}

export function vnode(tag: string, attrs: AttrInput = {}, enter?: Enter): VNode {
  const node: VNode = { tag, attrs: {}, children: [] };
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null && v !== false) node.attrs[k] = v;
  if (enter) node.anim = enter;
  return node;
}

/** Append a child element: el(parent, 'line', {...}, enter). */
export function el(parent: VNode, tag: string, attrs: AttrInput = {}, enter?: Enter): VNode {
  const n = vnode(tag, attrs, enter);
  parent.children.push(n);
  return n;
}

/** Append a <text>: txt(parent, {...}, 'label', enter). */
export function txt(parent: VNode, attrs: AttrInput, text: string | number, enter?: Enter): VNode {
  const n = el(parent, 'text', attrs, enter);
  n.text = String(text);
  return n;
}

/** Attach a tooltip: tip(node, 'text'). */
export function tip(node: VNode, text: string): void {
  node.tip = text;
}

/**
 * An invisible hover target. Only exists in interactive views (preview, embed, HTML export);
 * SVG and video exports leave it out.
 */
export function hit(parent: VNode, x: number, y: number, width: number, height: number): VNode {
  return el(parent, 'rect', { x, y, width, height, fill: 'transparent', 'data-cs-hit': 1 });
}

/** Mark nodes as one hover-highlight group. */
export function keyed<T extends VNode>(node: T, key: string): T {
  node.key = key;
  return node;
}

/** Visit every node depth-first. */
export function walk(node: VNode, fn: (n: VNode, parent: VNode | null) => void, parent: VNode | null = null): void {
  fn(node, parent);
  for (const c of node.children) walk(c, fn, node);
}
