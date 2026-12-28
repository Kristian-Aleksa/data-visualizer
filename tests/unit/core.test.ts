import { describe, expect, it } from 'vitest';
import E01 from '../../src/charts/essentials/E01';
import H01 from '../../src/charts/headline/H01';
import N01 from '../../src/charts/networks/N01';
import { buildGraph } from '../../src/charts/shared/forcegraph';
import { CATALOG } from '../../src/charts/catalog';
import { contrast } from '../../src/core/color';
import { validateData } from '../../src/core/data';
import { cubicBezier } from '../../src/core/ease';
import { formatNumber } from '../../src/core/format';
import { bell, mulberry32, noise, wiggle } from '../../src/core/rnd';
import { buildScene, timeAtProgress } from '../../src/core/scene';
import { serialize } from '../../src/core/serialize';
import { familyFromStack, FONT_CHOICES, FONTS, fontInfo, fontStack, weightFor, type Face } from '../../src/core/fonts';
import { TEXT_METRICS } from '../../src/core/text/all-metrics';
import { lineBox, measure, selectTextFont } from '../../src/core/text/metrics';
import { ALMANAC, DELFT, EMBER, LINEN, PRESETS, resolveTheme, themeFromPalette, paletteFromTheme } from '../../src/core/theme';
import type { ChartData } from '../../src/core/types';
import type { VNode } from '../../src/core/vnode';

const THEMES = [...Object.values(PRESETS)];

function find(root: VNode, pred: (n: VNode) => boolean): VNode[] {
  const out: VNode[] = [];
  const go = (n: VNode) => {
    if (pred(n)) out.push(n);
    n.children.forEach(go);
  };
  go(root);
  return out;
}

describe('deterministic helpers', () => {
  it('gives the same random numbers every time, in the range it promises', () => {
    const many = Array.from({ length: 2000 }, (_, i) => i);
    expect(many.every((i) => noise(i, 3) === noise(i, 3) && noise(i, 3) >= 0 && noise(i, 3) < 1)).toBe(true);
    expect(many.every((i) => Math.abs(wiggle(i, 3)) <= 1)).toBe(true);
    // spread evenly, centred where expected, and unrelated between purposes
    const mean = (f: (i: number) => number) => many.reduce((s, i) => s + f(i), 0) / many.length;
    expect(mean((i) => noise(i, 3))).toBeCloseTo(0.5, 1);
    expect(mean((i) => bell(i, 3))).toBeCloseTo(0, 0);
    expect(mean((i) => bell(i, 3) ** 2)).toBeCloseTo(1, 0);
    expect(noise(5, 1)).not.toBe(noise(5, 2));
    // the published mulberry32 reference value for seed 0
    expect(mulberry32(0)()).toBeCloseTo(0.26642920868471265, 12);
  });

  it('solves CSS cubic-bezier like a browser', () => {
    const ease = cubicBezier(0.25, 0.1, 0.25, 1);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBeCloseTo(0.8024, 3);
    const pop = cubicBezier(0.2, 0.7, 0.3, 1.3);
    expect(Math.max(...Array.from({ length: 99 }, (_, i) => pop((i + 1) / 100)))).toBeGreaterThan(1); // overshoots
  });

  it('measures Inter like Chrome lays out line boxes', () => {
    expect(lineBox(16.5).height).toBe(20);
    expect(lineBox(11.5).height).toBe(14);
    expect(lineBox(9.5).height).toBe(11);
    expect(measure('PRO', 9, 600)).toBeGreaterThan(measure('PRO', 9, 400));
  });

  it('formats numbers without locale surprises', () => {
    const f = { prefix: '$', suffix: 'K', decimals: -1, thousands: true, compact: false, percent: false };
    expect(formatNumber(486, f)).toBe('$486K');
    expect(formatNumber(1234567, { ...f, prefix: '', suffix: '' })).toBe('1,234,567');
    expect(formatNumber(1234567, { ...f, prefix: '', suffix: '', compact: true })).toBe('1.2M');
    expect(formatNumber(-12.345, { ...f, prefix: '', suffix: '', decimals: 1 })).toBe('−12.3');
  });

  it('computes WCAG contrast', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
  });
});

describe('palettes', () => {
  it('opens work saved with a palette that was replaced in the closest one', () => {
    expect(resolveTheme('voltage', []).id).toBe('ember');
    expect(resolveTheme('no-such-palette', []).id).toBe('linen');
  });
  it('keeps titles, labels and values readable on both kinds of card', () => {
    for (const t of Object.values(PRESETS)) for (const tone of [t.light, t.dark]) {
      expect(contrast(tone.ink, tone.card), `${t.name} ink`).toBeGreaterThan(10);
      expect(contrast(tone.soft, tone.card), `${t.name} soft`).toBeGreaterThan(4.5);
      expect(tone.series.length).toBeGreaterThanOrEqual(6);
      expect(new Set(tone.series).size).toBe(tone.series.length);
      // the six steps really go from quiet to strong
      const steps = tone.seq.map((c) => contrast(c, tone.card));
      const climbing = t.spotlight ? steps.slice(0, 5) : steps;
      expect(climbing).toEqual([...climbing].sort((a, b) => a - b));
    }
  });
});

describe('E01 Plate Columns', () => {
  const marks = (theme = LINEN) => buildScene(E01, { theme });

  it('stacks one plate per unit', () => {
    // cups sold: 41 + 33 + 24 + 13 + 9 + 6, plus the ink line they stand on
    const sc = marks();
    const plates = find(sc.body, (n) => n.tag === 'rect');
    expect(plates.length).toBe(126);
    const values = find(sc.body, (n) => n.tag === 'text').map((n) => n.text);
    for (const v of ['41', '33', '24', '13', '9', '6', 'Espresso', 'Cocoa']) expect(values).toContain(v);
  });

  it('cuts the last plate to the part that is left over', () => {
    const sc = buildScene(E01, { theme: LINEN, data: { rows: [{ label: 'A', value: 4 }, { label: 'B', value: 2.5 }] }, settings: { widthJitter: 0, dotEvery: 0 } });
    const w = find(sc.body, (n) => n.tag === 'rect').map((n) => Number(n.attrs.width));
    expect(w.length).toBe(4 + 3);
    expect(w[6] / w[5]).toBeCloseTo(0.5, 1);
  });

  it('follows the palette: Ember lights up the largest column only, the others shade by rank', () => {
    const fills = (theme: typeof LINEN) => find(marks(theme).body, (n) => n.tag === 'rect').map((n) => n.attrs.fill);
    expect(fills(EMBER).filter((f) => f === EMBER.light.accent).length).toBe(41);
    expect(new Set(fills(EMBER)).size).toBe(2);
    expect(new Set(fills(ALMANAC)).size).toBeGreaterThan(3);
  });

  it('is a pure function: same input, same SVG', () => {
    expect(serialize(marks(DELFT).root)).toBe(serialize(marks(DELFT).root));
  });

  it('exports clean SVG at any frame', () => {
    const sc = marks();
    for (const t of [0, 0.3, 1]) {
      const svg = serialize(sc.root, { tau: timeAtProgress(t, sc.timeline), timing: sc.timing, idPrefix: 'x-' });
      expect(svg).toContain(`viewBox="0 0 ${sc.width} ${sc.height}"`);
      expect(svg).not.toContain('var(--');
      expect(svg).not.toContain('foreignObject');
      expect(svg).not.toContain('data-cs-hit');
      expect(svg).not.toContain('paint-order');
    }
    expect(serialize(sc.root, { tau: 0, timing: sc.timing })).not.toBe(serialize(sc.root, { tau: timeAtProgress(1, sc.timeline), timing: sc.timing }));
  });

  it('shows a friendly message instead of crashing on bad data', () => {
    const sc = buildScene(E01, { theme: LINEN, data: { rows: [{ label: 'A', value: 'lots' }] } });
    expect(sc.fatal).toBe(true);
    expect(sc.issues[0].message).toMatch(/at least 1 complete row/);
    expect(sc.issues.some((i) => /should be a number/.test(i.message))).toBe(true);
    const v = validateData(E01.dataSchema, { rows: [{ label: 'A', value: '1,200' }] });
    expect(v.data.rows[0].value).toBe(1200);
  });
});

describe('H01 Block Bars', () => {
  it('draws bars in proportion to their values', () => {
    const rows = [{ label: 'A', value: 10 }, { label: 'B', value: 40 }, { label: 'C', value: 20 }];
    const sc = buildScene(H01, { theme: LINEN, data: { rows } });
    const tall = find(sc.body, (n) => n.tag === 'path').map((n) => {
      const ys = [...String(n.attrs.d).matchAll(/V(-?[\d.]+)|M-?[\d.]+ (-?[\d.]+)|Q-?[\d.]+ (-?[\d.]+)/g)].map((m) => Number(m[1] ?? m[2] ?? m[3]));
      return Math.max(...ys) - Math.min(...ys);
    });
    expect(tall[1] / tall[0]).toBeCloseTo(4, 1);
    expect(tall[2] / tall[0]).toBeCloseTo(2, 1);
  });

  it('grows and counts up with time', () => {
    const at = (t?: number) => find(buildScene(H01, { theme: LINEN }, t).body, (n) => n.tag === 'text').map((n) => n.text).join();
    expect(at(0.3)).not.toBe(at());
    expect(at(99)).toBe(at());
  });

  it('renders in every palette without errors', () => {
    for (const theme of [...THEMES, themeFromPalette(paletteFromTheme(ALMANAC))]) expect(buildScene(H01, { theme }).fatal).toBe(false);
  });
});

describe('N01 Constellations', () => {
  it('builds the demo network from its seeded generator', () => {
    const { model, issues } = buildGraph(N01.defaultData);
    expect(issues).toEqual([]);
    expect(model.groups.length).toBe(8);
    expect(model.nodes.filter((n) => n.hub).length).toBe(8);
    const kinds = new Map<string, number>();
    model.links.forEach((l) => kinds.set(l.kind, (kinds.get(l.kind) ?? 0) + 1));
    expect(kinds.get('spoke')).toBe(model.nodes.length - 8); // every member hangs off their club
    expect(kinds.get('backbone')).toBeGreaterThan(0);
    expect(kinds.get('cross')).toBeGreaterThan(0);
  });

  it('is a pure function: seeded physics gives the same SVG every time', () => {
    const a = serialize(buildScene(N01, { theme: LINEN }).root);
    const b = serialize(buildScene(N01, { theme: LINEN }).root);
    expect(a).toBe(b);
    const mid1 = serialize(buildScene(N01, { theme: LINEN }, 1.2).root);
    const mid2 = serialize(buildScene(N01, { theme: LINEN }, 1.2).root);
    expect(mid1).toBe(mid2);
    expect(mid1).not.toBe(a);
    const other = serialize(buildScene(N01, { theme: LINEN, settings: { seed: 2 } }).root);
    expect(other).not.toBe(a);
  });

  it('explains duplicate IDs and links to missing nodes instead of crashing', () => {
    const data: ChartData = {
      nodes: [
        { id: 'a', group: 'g', value: 1, type: 'hub' },
        { id: 'a', group: 'g', value: 2 },
        { id: 'b', group: 'g', value: 1 },
      ],
      links: [{ source: 'a', target: 'zzz' }],
    };
    const sc = buildScene(N01, { theme: LINEN, data });
    const text = sc.issues.map((i) => i.message).join('\n');
    expect(text).toMatch(/“a” is used twice/);
    expect(text).toMatch(/no node with the ID “zzz”/);
    expect(find(sc.body, (n) => n.tag === 'circle').length).toBe(2);
  });

  it('draws saved positions exactly where they are (px from the centre), with no re-fit', () => {
    const data: ChartData = {
      nodes: [
        { id: 'hub', group: 'g', value: 9, type: 'hub', x: 0, y: 0 },
        { id: 'n1', group: 'g', value: 1, x: 400, y: -250 },
      ],
      links: [{ source: 'hub', target: 'n1' }],
    };
    const sc = buildScene(N01, { theme: LINEN, data });
    const { w, h } = sc.layout.body;
    const [hub, n1] = find(sc.body, (n) => n.tag === 'circle');
    expect(Number(hub.attrs.cx)).toBeCloseTo(w / 2, 6);
    expect(Number(hub.attrs.cy)).toBeCloseTo(h / 2, 6);
    expect(Number(n1.attrs.cx)).toBeCloseTo(w / 2 + 400, 6);
    expect(Number(n1.attrs.cy)).toBeCloseTo(h / 2 - 250, 6);
  });

  it('renders in every palette, and exports SVG without live-only parts', () => {
    for (const theme of [...THEMES, themeFromPalette(paletteFromTheme(EMBER))]) {
      const sc = buildScene(N01, { theme });
      expect(sc.fatal).toBe(false);
      const svg = serialize(sc.root, { idPrefix: 'n-' });
      expect(svg).not.toContain('data-cs-');
      expect(svg).not.toContain('cs-hover-label');
      expect(svg).not.toContain('var(--');
    }
  });
});

describe('fonts', () => {
  it('offers eighteen fonts, each with letter widths', () => {
    expect(FONT_CHOICES.map((c) => c.value)).toEqual(['Inter', 'Allo', 'Geist', 'Google Sans Flex', 'Katagami Sans', 'Stack Sans Text', 'Stack Sans Headline', 'Stack Sans Notch', 'Roboto', 'Fira Sans', 'Montserrat', 'Geist Serif', 'IBM Plex Serif', 'PT Serif', 'JetBrains Mono', 'Cascadia Mono', 'Paper Mono', 'Sixrow']);
    for (const f of FONTS) if (f.name !== 'Inter') expect(TEXT_METRICS[f.name], f.name).toBeTruthy();
  });

  it('sets the chosen font on the chart, falling back to Inter', () => {
    expect(fontStack('Inter')).toBe('Inter, sans-serif');
    expect(fontStack('Allo')).toBe("'Allo', Inter, sans-serif");
    // a font Graphit no longer has, in work saved earlier
    expect(fontStack('Aeonik')).toBe('Inter, sans-serif');
    expect(fontStack('Geist')).toBe("'Geist', Inter, sans-serif");
    expect(fontStack('PT Serif')).toBe("'PT Serif', Inter, serif");
    expect(fontStack('Cascadia Mono')).toBe("'Cascadia Mono', Inter, monospace");
    expect(fontStack('Comic Sans')).toBe('Inter, sans-serif');
    expect(familyFromStack(fontStack('IBM Plex Serif'))).toBe('IBM Plex Serif');
    expect(buildScene(E01, { theme: LINEN, settings: { fontFamily: 'Montserrat' } }).root.attrs['font-family']).toBe("'Montserrat', Inter, sans-serif");
  });

  it('draws a missing weight with the one a browser would pick', () => {
    const pt = fontInfo('PT Serif');
    expect(['400', '500', '600', '700', '800', '400i'].map((f) => weightFor(pt, f as Face))).toEqual([400, 400, 700, 700, 700, 400]);
    const plex = fontInfo('IBM Plex Serif');
    expect(weightFor(plex, '800')).toBe(700);
    expect(weightFor(fontInfo('Geist'), '600')).toBe(600);
    expect(weightFor(fontInfo('Stack Sans Text'), '800')).toBe(700);
    expect(weightFor(fontInfo('Geist Serif'), '700')).toBe(400);
  });

  it('measures text with the chosen font’s widths while its chart is drawn, then goes back to Inter', () => {
    const inter = measure('Revenue by plan', 16, 700);
    const widths = (family: string) => {
      const restore = selectTextFont(family);
      const w = measure('Revenue by plan', 16, 700);
      restore();
      return w;
    };
    // Montserrat runs wide, PT Serif narrow; monospaced fonts give every letter the same room
    expect(widths('Montserrat')).toBeGreaterThan(inter);
    expect(widths('PT Serif')).toBeLessThan(inter);
    expect(widths('Cascadia Mono')).toBeCloseTo(15 * 16 * (1200 / 2048), 9);
    expect(widths('JetBrains Mono')).toBeCloseTo(15 * 16 * 0.6, 9);
    // a character a font lacks is measured as Inter draws it
    const restore = selectTextFont('Geist');
    const circled = measure('①', 16, 400);
    restore();
    expect(circled).toBeCloseTo(measure('①', 16, 400), 9);
    expect(measure('Revenue by plan', 16, 700)).toBe(inter);
    buildScene(E01, { theme: LINEN, settings: { fontFamily: 'Roboto' } });
    expect(measure('Revenue by plan', 16, 700)).toBe(inter);
  });

  it('wraps a long title earlier in a wide font', () => {
    const title = 'Revenue by plan for every region we sell in, quarter by quarter, before and after the price change';
    const lines = (fontFamily: string) => buildScene(E01, { theme: LINEN, settings: { fontFamily, title } }).layout.title.lines.length;
    expect(lines('Montserrat')).toBeGreaterThanOrEqual(lines('Inter'));
    expect(lines('Cascadia Mono')).toBeGreaterThan(lines('PT Serif'));
  });
});

describe('catalog', () => {
  it('lists all 73 charts once', () => {
    expect(CATALOG.length).toBe(73);
    expect(new Set(CATALOG.map((c) => c.id)).size).toBe(73);
  });
});
