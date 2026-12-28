// Palettes. Each one has two tones, light cards and dark cards, with the same twelve roles in
// both, so a chart asks for "ink" or "accent" and never cares which card it sits on.
// All colour values here were chosen for this app. Custom palettes derive the same roles from a
// few brand colours.

import { alpha, isChromatic, isLight, mix } from './color';
import type { PresetId } from './types';

export interface Tone {
  /** card background */
  card: string;
  /** titles, values, main marks */
  ink: string;
  /** labels */
  soft: string;
  /** hints, axis numbers, source line */
  faint: string;
  /** baselines and brackets */
  rule: string;
  /** gridlines */
  grid: string;
  /** empty tracks, blank cells */
  wash: string;
  /** the one thing to look at */
  accent: string;
  /** category colours, in order */
  series: string[];
  /** six ordered steps, quiet → strong */
  seq: string[];
}

export interface Theme {
  id: string;
  name: string;
  kind: 'preset' | 'custom';
  light: Tone;
  dark: Tone;
  /** thin lines are drawn a little heavier so they hold up in colour */
  boldLines: boolean;
  /** neutral marks with a single element in the accent colour */
  spotlight: boolean;
}

/** How much heavier lines get when `boldLines` is on. */
export const BOLD_LINE_SCALE = 1.45;

export const GRAPHITE: Theme = {
  id: 'graphite',
  name: 'Graphite',
  kind: 'preset',
  boldLines: false,
  spotlight: false,
  light: {
    card: '#FAFBFD', ink: '#12151E', soft: '#525A6E', faint: '#8D94A6', rule: '#C3C8D4', grid: '#E3E6ED', wash: '#E9ECF2', accent: '#12151E',
    series: ['#12151E', '#5A637A', '#969EB2', '#343B4D', '#B9BFCD', '#777F95'],
    seq: ['#E1E5EC', '#C0C7D4', '#99A2B5', '#6D7790', '#424A5F', '#12151E'],
  },
  dark: {
    card: '#12151E', ink: '#F5F7FB', soft: '#A9B0C2', faint: '#717A90', rule: '#3A4154', grid: '#242938', wash: '#222736', accent: '#FFFFFF',
    series: ['#F5F7FB', '#A9B0C2', '#6F788F', '#D3D8E3', '#50586D', '#8C95AB'],
    seq: ['#2A3041', '#434B60', '#646D84', '#8D96AB', '#BFC6D4', '#F5F7FB'],
  },
};

export const LAGOON: Theme = {
  id: 'lagoon',
  name: 'Lagoon',
  kind: 'preset',
  boldLines: true,
  spotlight: false,
  light: {
    card: '#F2F9F8', ink: '#08303A', soft: '#436972', faint: '#7E9CA2', rule: '#B5CFD0', grid: '#D8E8E7', wash: '#DDEBEA', accent: '#EE6547',
    series: ['#0D7380', '#F0A03C', '#55B8AE', '#EE6547', '#08303A', '#9CD3CB'],
    seq: ['#CFE9E5', '#A0D4CD', '#66B9B3', '#2F969A', '#0D6E7C', '#08414D'],
  },
  dark: {
    card: '#07272F', ink: '#EDF8F6', soft: '#95B9BC', faint: '#5F868C', rule: '#1E4C56', grid: '#103841', wash: '#113A44', accent: '#FF8A6C',
    series: ['#5BCDBF', '#F8C56C', '#FF8A6C', '#2E9FA6', '#C3EAE3', '#8AB4DC'],
    seq: ['#124049', '#17616B', '#24878D', '#48AFAB', '#8DD6CB', '#E0F6F1'],
  },
};

export const ORCHARD: Theme = {
  id: 'orchard',
  name: 'Orchard',
  kind: 'preset',
  boldLines: true,
  spotlight: false,
  light: {
    card: '#FEF8F1', ink: '#371A2D', soft: '#7A5A69', faint: '#AC929C', rule: '#DBC9C6', grid: '#F1E5DD', wash: '#F3E8E0', accent: '#D6452A',
    series: ['#7C2B52', '#E28D42', '#6B8E5B', '#C94D6C', '#EBC263', '#3D5A4A'],
    seq: ['#F7DCC9', '#EEB897', '#DC8970', '#C0595D', '#933459', '#5A1B43'],
  },
  dark: {
    card: '#2A1222', ink: '#FDF1E5', soft: '#C6A3AF', faint: '#8C6777', rule: '#4D2B3F', grid: '#3A1C30', wash: '#3B1D31', accent: '#FF7B58',
    series: ['#F4A558', '#E96D88', '#A8C587', '#FCD388', '#C78ABF', '#F7E6D6'],
    seq: ['#4A223F', '#75305B', '#A4456B', '#D06969', '#EE9F7C', '#FDE1C1'],
  },
};

export const VOLTAGE: Theme = {
  id: 'voltage',
  name: 'Voltage',
  kind: 'preset',
  boldLines: true,
  spotlight: true,
  light: {
    card: '#F6F6FC', ink: '#16133A', soft: '#5E5B88', faint: '#918EB4', rule: '#C9C7E0', grid: '#E4E3F2', wash: '#E6E5F3', accent: '#EA2A78',
    series: ['#29265A', '#8885B4', '#5D5A8F', '#BBB9DA', '#413E77', '#A19ECA'],
    seq: ['#DEDCEF', '#BFBDDD', '#9996C5', '#6E6BA4', '#3F3C77', '#EA2A78'],
  },
  dark: {
    card: '#131030', ink: '#F5F4FF', soft: '#A8A5D1', faint: '#716EA2', rule: '#37346A', grid: '#23204B', wash: '#24214C', accent: '#FF4E95',
    series: ['#DDDBF4', '#8F8CC4', '#B9B7E2', '#6663A0', '#F5F4FF', '#4D4A84'],
    seq: ['#2B2858', '#464379', '#6966A5', '#928FC9', '#C4C2E9', '#FF4E95'],
  },
};

export const PRESETS: Record<PresetId, Theme> = { graphite: GRAPHITE, lagoon: LAGOON, orchard: ORCHARD, voltage: VOLTAGE };
export const PRESET_ORDER: PresetId[] = ['graphite', 'lagoon', 'orchard', 'voltage'];
export const DEFAULT_THEME = GRAPHITE;

/** The tone a chart draws with. */
export const toneOf = (t: Theme, dark: boolean | undefined): Tone => (dark ? t.dark : t.light);

// ── custom palettes ─────────────────────────────────────────────────────────

export interface CustomPalette {
  id: string;
  name: string;
  bg: string;
  ink: string;
  /** '' = derived from ink */
  grid: string;
  series: string[];
  highlight: string;
  /** Background for dark cards; '' = derived */
  darkBg: string;
  boldLines: boolean;
  spotlight: boolean;
}

/** A starting point for the custom palette editor, taken from any theme. */
export function paletteFromTheme(t: Theme, id = 'draft', name = `${t.name} copy`): CustomPalette {
  return {
    id,
    name,
    bg: t.light.card,
    ink: t.light.ink,
    grid: '',
    series: t.light.series.slice(0, 4),
    highlight: t.light.accent,
    darkBg: t.dark.card,
    boldLines: t.boldLines || t.light.series.some(isChromatic),
    spotlight: t.spotlight,
  };
}

function toneFrom(card: string, ink: string, series: string[], accent: string, grid: string, spotlight: boolean): Tone {
  const lead = series[0] ?? ink;
  const full = [...series];
  // too few brand colours: repeat them as softer tints
  for (let i = 0; full.length < 6; i++) full.push(mix(series[i % Math.max(1, series.length)] ?? ink, card, 0.35 + 0.2 * Math.floor(i / Math.max(1, series.length))));
  const strong = spotlight ? accent : mix(lead, ink, 0.35);
  return {
    card,
    ink,
    soft: alpha(ink, 0.7),
    faint: alpha(ink, 0.46),
    rule: alpha(ink, 0.26),
    grid: grid || alpha(ink, 0.12),
    wash: alpha(ink, 0.09),
    accent,
    series: full.slice(0, 8),
    seq: [mix(lead, card, 0.82), mix(lead, card, 0.62), mix(lead, card, 0.42), mix(lead, card, 0.2), lead, strong],
  };
}

export function themeFromPalette(p: CustomPalette): Theme {
  const card = p.bg || '#FFFFFF';
  const ink = p.ink || '#111111';
  const series = p.series.filter(Boolean);
  const accent = p.highlight || series[0] || ink;
  const darkCard = p.darkBg || (isLight(ink) ? mix(card, '#000000', 0.85) : ink);
  const darkInk = isLight(darkCard) ? ink : isLight(card) ? card : '#FFFFFF';
  // colours too close to a dark card are lifted towards its text colour
  const lifted = series.map((c) => (isLight(darkCard) || isLight(c) ? c : mix(c, darkInk, 0.45)));
  return {
    id: `custom:${p.id}`,
    name: p.name || 'Custom',
    kind: 'custom',
    light: toneFrom(card, ink, series, accent, p.grid, p.spotlight),
    dark: toneFrom(darkCard, darkInk, lifted, isLight(darkCard) || isLight(accent) ? accent : mix(accent, darkInk, 0.3), '', p.spotlight),
    boldLines: p.boldLines,
    spotlight: p.spotlight,
  };
}

export function resolveTheme(id: string, palettes: CustomPalette[]): Theme {
  if (Object.prototype.hasOwnProperty.call(PRESETS, id)) return PRESETS[id as PresetId];
  if (id.startsWith('custom:')) {
    const p = palettes.find((x) => `custom:${x.id}` === id);
    if (p) return themeFromPalette(p);
  }
  return DEFAULT_THEME;
}
