// The feature list of the Graphit this app replaces (data columns, options, interactions of its
// 65 charts), checked against the charts here, so nothing a person could do there is lost.
// features.json holds names only. The few that changed name or meaning are listed below.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHARTS, getChart } from '../../src/charts/registry';
import type { Interaction, Kind } from '../../src/core/types';

interface Feature { was: string; now: string; tables: Record<string, string[]>; options: string[]; supports: string[]; kinds: Kind[]; interactions: Interaction[]; dark: boolean; responsive: boolean }
const list: Feature[] = JSON.parse(readFileSync('tests/fixtures/features.json', 'utf8'));
const renamed: Record<string, string> = { 'S03 legend': 'legendText' };

describe('nothing got lost', () => {
  it('has a successor for every chart', () => {
    expect(list.length).toBe(65);
    expect(new Set(list.map((f) => f.now)).size).toBe(65);
    expect(CHARTS.length).toBe(73);
  });
  for (const f of list) it(`${f.was} → ${f.now}`, () => {
    const c = getChart(f.now)!;
    for (const [table, columns] of Object.entries(f.tables)) {
      const own = c.dataSchema.tables.find((t) => t.key === table)?.columns.map((x) => x.key) ?? [];
      expect(own, `${table} columns`).toEqual(expect.arrayContaining(columns));
    }
    const keys = c.settingsSchema.map((x) => x.key);
    expect(keys).toEqual(expect.arrayContaining(f.options.map((k) => renamed[`${f.now} ${k}`] ?? k.replace(/^rung/, 'plate'))));
    const can = Object.entries(c.supportsAll).filter(([, v]) => v).map(([k]) => k);
    expect(can).toEqual(expect.arrayContaining(f.supports));
    expect(c.interactions).toEqual(expect.arrayContaining(f.interactions));
    expect(c.kinds).toEqual(expect.arrayContaining(f.kinds));
    expect(!!c.card.dark).toBe(f.dark);
    if (f.responsive) expect(c.size.responsive).toBe(true);
  });
});
