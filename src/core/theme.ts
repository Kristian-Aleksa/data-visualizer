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

export const LINEN: Theme = {
  id: 'linen',
  name: 'Linen',
  kind: 'preset',
  boldLines: false,
  spotlight: false,
  light: {
    card: '#F4F2EC', ink: '#1F1D1A', soft: '#57524A', faint: '#8F897F', rule: '#C6C0B5', grid: '#E3DFD6', wash: '#E7E3DA', accent: '#1F1D1A',
    series: ['#1F1D1A', '#665F55', '#A09A8E', '#403B34', '#C0BAAE', '#837C70'],
    seq: ['#E2DDD3', '#C5BEB1', '#A29A8C', '#787064', '#4B453C', '#1F1D1A'],
  },
  dark: {
    card: '#1B1916', ink: '#F5F2EC', soft: '#B3ACA1', faint: '#7D766B', rule: '#423D36', grid: '#2A2723', wash: '#292622', accent: '#FFFFFF',
    series: ['#F5F2EC', '#B3ACA1', '#7B7469', '#D8D3C9', '#595349', '#968F83'],
    seq: ['#322E29', '#4E4941', '#706A5F', '#989184', '#C9C3B7', '#F5F2EC'],
  },
};

// ── made to go with the warm paper of the app itself ──

/** Browns, from espresso to camel. */
export const WALNUT: Theme = {
  id: 'walnut',
  name: 'Walnut',
  kind: 'preset',
  boldLines: true,
  spotlight: false,
  light: {
    card: '#F4F1E9', ink: '#2A1F15', soft: '#655444', faint: '#988876', rule: '#CDC2B1', grid: '#E6DFD2', wash: '#E9E2D5', accent: '#7A4E22',
    series: ['#6B4526', '#C39A68', '#35241A', '#97714A', '#D3B98E', '#857767'],
    seq: ['#EADFCB', '#D8C09B', '#BB9666', '#956D45', '#694628', '#35241A'],
  },
  dark: {
    card: '#261B13', ink: '#F6EFE2', soft: '#C6B097', faint: '#8E7962', rule: '#55432F', grid: '#36291D', wash: '#372A1E', accent: '#EBB877',
    series: ['#D9AC74', '#F6EFE2', '#A1774A', '#C6B097', '#6F5033', '#EDD5AC'],
    seq: ['#3E2F21', '#5E462F', '#866342', '#B0875A', '#D9B482', '#F6E8CE'],
  },
};

/** Terracotta and baked earth. */
export const CLAY: Theme = {
  id: 'clay',
  name: 'Clay',
  kind: 'preset',
  boldLines: true,
  spotlight: false,
  light: {
    card: '#F6F1E9', ink: '#331B12', soft: '#725449', faint: '#A38A7E', rule: '#D6C5B9', grid: '#EBE1D6', wash: '#EEE3D8', accent: '#B54A20',
    series: ['#B8582F', '#4E2417', '#E0A37C', '#8F7566', '#E8BE9F', '#86391F'],
    seq: ['#F3DDCA', '#E8BD9D', '#D99770', '#BE6B42', '#923F22', '#4E2417'],
  },
  dark: {
    card: '#2F1811', ink: '#F9EFE4', soft: '#D0AE9A', faint: '#977262', rule: '#5E3A2C', grid: '#40251B', wash: '#42261C', accent: '#F6925F',
    series: ['#E98C5F', '#F7DCC5', '#B25834', '#CFAA95', '#87462F', '#F5B892'],
    seq: ['#4A2A1F', '#703B28', '#9C5033', '#CB7148', '#EDA279', '#FBE0CB'],
  },
};

/** Faded print colours, for when every category needs a hue of its own. */
export const ALMANAC: Theme = {
  id: 'almanac',
  name: 'Almanac',
  kind: 'preset',
  boldLines: true,
  spotlight: false,
  light: {
    card: '#F4F2EB', ink: '#26211C', soft: '#605850', faint: '#948B80', rule: '#CBC3B6', grid: '#E5E0D6', wash: '#E8E3D9', accent: '#B24B27',
    series: ['#B0532E', '#3C5D74', '#D7A640', '#6D3F52', '#87915C', '#A8C0C9'],
    seq: ['#F0E2C6', '#E4C68F', '#D09A54', '#B26B39', '#84402A', '#45211A'],
  },
  dark: {
    card: '#211C18', ink: '#F6F1E7', soft: '#BDB2A3', faint: '#83786B', rule: '#4B433A', grid: '#302A24', wash: '#312B25', accent: '#F18E5C',
    series: ['#E08758', '#8DB3C9', '#ECC469', '#C78FA2', '#5F7F93', '#AAB67C'],
    seq: ['#382E25', '#5F4430', '#8F5E37', '#C0823F', '#E5B263', '#F9E5B8'],
  },
};

// ── in the spirit of the first Graphit, with colours of their own ──

/** Blue glaze on cream. */
export const DELFT: Theme = {
  id: 'delft',
  name: 'Delft',
  kind: 'preset',
  boldLines: true,
  spotlight: false,
  light: {
    card: '#F6F3EB', ink: '#11244E', soft: '#4F5E80', faint: '#8C97AF', rule: '#C3C9D5', grid: '#E1E2E3', wash: '#E3E5E7', accent: '#17398E',
    series: ['#2F56A6', '#11244E', '#82A4D6', '#4C6E9F', '#A9C4E7', '#737C8C'],
    seq: ['#DAE5F2', '#B8CFEA', '#8AABDB', '#5880C1', '#2F56A6', '#11244E'],
  },
  dark: {
    card: '#11244E', ink: '#F6F3EB', soft: '#ABBCD9', faint: '#6F85AF', rule: '#364C7C', grid: '#1F3463', wash: '#203564', accent: '#A6C7F1',
    series: ['#8FB3E7', '#F6F3EB', '#5A84C8', '#C3D8F1', '#3E64A6', '#A0AFCB'],
    seq: ['#1E3769', '#2F4F8B', '#4B73B6', '#7A9FDA', '#AECAEF', '#F2F4F3'],
  },
};

/** Leaf greens with a little straw yellow. */
export const FERN: Theme = {
  id: 'fern',
  name: 'Fern',
  kind: 'preset',
  boldLines: true,
  spotlight: false,
  light: {
    card: '#F4F2E9', ink: '#2B2A19', soft: '#5C5B43', faint: '#918F74', rule: '#C9C7AF', grid: '#E4E2D2', wash: '#E6E4D4', accent: '#C08A15',
    series: ['#3D5B38', '#D3A02B', '#6C844E', '#E4C66C', '#4F3B28', '#A9B177'],
    seq: ['#ECE6C6', '#D2D09B', '#A8B377', '#7A9058', '#4D6E44', '#243D23'],
  },
  dark: {
    card: '#242E1D', ink: '#F4F2E9', soft: '#BCC59F', faint: '#808E67', rule: '#4A583B', grid: '#313C28', wash: '#323E29', accent: '#F1CC68',
    series: ['#8FAC64', '#F1CC68', '#5F804B', '#E3E4C6', '#BF8430', '#B4C692'],
    seq: ['#33422A', '#4B603A', '#6B854C', '#95AD66', '#C4D08F', '#F3EDBE'],
  },
};

/** Greys with one hot orange thing to look at. */
export const EMBER: Theme = {
  id: 'ember',
  name: 'Ember',
  kind: 'preset',
  boldLines: true,
  spotlight: true,
  light: {
    card: '#F5F3EF', ink: '#1E1B19', soft: '#5E5954', faint: '#96908A', rule: '#CBC6C0', grid: '#E6E3DE', wash: '#E9E5E0', accent: '#EB5024',
    series: ['#2C2927', '#918B85', '#5F5A55', '#C4BEB7', '#403C39', '#AAA49D'],
    seq: ['#E1DDD7', '#C4BEB7', '#9A948D', '#6C6661', '#3B3734', '#EB5024'],
  },
  dark: {
    card: '#1D1A18', ink: '#F5F3EF', soft: '#B7B0A9', faint: '#7D7670', rule: '#46413D', grid: '#2D2926', wash: '#2D2926', accent: '#FF6D3F',
    series: ['#E0DBD5', '#857E77', '#C4BDB6', '#625C57', '#F5F3EF', '#4D4844'],
    seq: ['#332F2B', '#504A46', '#746D67', '#9E968F', '#CFC8C1', '#FF6D3F'],
  },
};

export const PRESETS: Record<PresetId, Theme> = { linen: LINEN, walnut: WALNUT, clay: CLAY, almanac: ALMANAC, delft: DELFT, fern: FERN, ember: EMBER };
export const PRESET_ORDER: PresetId[] = ['linen', 'walnut', 'clay', 'almanac', 'delft', 'fern', 'ember'];
export const DEFAULT_THEME = LINEN;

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

/** Palettes that were replaced, and the closest one now, so saved work and share links keep a fitting look. */
const REPLACED: Record<string, PresetId> = { graphite: 'linen', lagoon: 'delft', orchard: 'clay', voltage: 'ember' };
export const currentThemeId = (id: string): string => (Object.prototype.hasOwnProperty.call(REPLACED, id) ? REPLACED[id] : id);

export function resolveTheme(saved: string, palettes: CustomPalette[]): Theme {
  const id = currentThemeId(saved);
  if (Object.prototype.hasOwnProperty.call(PRESETS, id)) return PRESETS[id as PresetId];
  if (id.startsWith('custom:')) {
    const p = palettes.find((x) => `custom:${x.id}` === id);
    if (p) return themeFromPalette(p);
  }
  return DEFAULT_THEME;
}
