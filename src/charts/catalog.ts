// What the gallery lists: one card per chart, read straight from the charts so the two can never
// disagree, plus the words used for families and filters.

import type { Family, Kind } from '../core/types';
import { CHARTS } from './registry';

export interface CatalogEntry {
  id: string;
  name: string;
  family: Family;
  title: string;
  kinds: Kind[];
}

export const CATALOG: CatalogEntry[] = CHARTS.map((c) => ({ id: c.id, name: c.name, family: c.family, title: c.text.title, kinds: c.kinds }));

export const FAMILY_LABEL: Record<Family, string> = { story: 'Story', headline: 'Headline', essentials: 'Essentials', maps: 'Maps', networks: 'Networks', extras: 'Extras' };

/** The filters above the gallery. Kinds without a word here have no filter of their own. */
export const KIND_LABEL: Partial<Record<Kind, string>> = { bars: 'Bars', lines: 'Lines', 'part-to-whole': 'Part-to-whole', distribution: 'Distribution', network: 'Network', flow: 'Flow', map: 'Map', calendar: 'Calendar', heatmap: 'Heatmap' };
