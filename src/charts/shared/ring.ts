// Graph data shared by the two ring networks and the hub network: names, weights, clean links.
import { noise } from '../../core/rnd';
import type { ChartData, Issue } from '../../core/types';
import { N } from './kit';

export interface RingNode { id: string; group: string; value: number }
export interface RingLink { s: number; t: number; w: number }

export function readRing(data: ChartData): { nodes: RingNode[]; links: RingLink[]; issues: Issue[] } {
  const nodes: RingNode[] = [], at = new Map<string, number>(), issues: Issue[] = [];
  (data.nodes ?? []).forEach((r, row) => {
    const id = String(r.id ?? '').trim();
    if (at.has(id)) return issues.push({ table: 'nodes', row, column: 'id', message: `Nodes, row ${row + 1}: “${id}” is listed twice; the first one is used.` });
    at.set(id, nodes.length);
    return nodes.push({ id, group: String(r.group ?? '').trim(), value: Math.max(0, N(r.value)) });
  });
  const links: RingLink[] = [];
  (data.links ?? []).forEach((r, row) => {
    const s = at.get(String(r.source ?? '').trim()), t = at.get(String(r.target ?? '').trim());
    if (s === undefined || t === undefined) issues.push({ table: 'links', row, message: `Links, row ${row + 1}: “${s === undefined ? r.source : r.target}” isn’t in the Nodes table, so this link is left out.` });
    else if (s !== t) links.push({ s, t, w: Math.max(0, N(r.weight)) });
  });
  return { nodes, links, issues };
}

/** Repeatable demo links between numbered nodes. */
export const pick = (i: number, salt: number, n: number) => Math.floor(noise(i, salt) * n) % n;
