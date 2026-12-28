// Every font's letter widths, for the app (the gallery, editor, SVG and video exports). Code
// exports carry only the table for the font they use (see src/export/code.ts), so this file is
// kept out of the export runtime.

import type { FamilyName } from '../fonts';
import ALLO from './allo-metrics.json';
import CASCADIA_MONO from './cascadia-mono-metrics.json';
import FIRA_SANS from './fira-sans-metrics.json';
import GEIST from './geist-metrics.json';
import GEIST_SERIF from './geist-serif-metrics.json';
import GOOGLE_SANS_FLEX from './google-sans-flex-metrics.json';
import IBM_PLEX_SERIF from './ibm-plex-serif-metrics.json';
import JETBRAINS_MONO from './jetbrains-mono-metrics.json';
import KATAGAMI_SANS from './katagami-sans-metrics.json';
import MONTSERRAT from './montserrat-metrics.json';
import PAPER_MONO from './paper-mono-metrics.json';
import PT_SERIF from './pt-serif-metrics.json';
import ROBOTO from './roboto-metrics.json';
import SIXROW from './sixrow-metrics.json';
import STACK_SANS_HEADLINE from './stack-sans-headline-metrics.json';
import STACK_SANS_NOTCH from './stack-sans-notch-metrics.json';
import STACK_SANS_TEXT from './stack-sans-text-metrics.json';
import { registerTextFont, type FontMetrics } from './metrics';

/** Widths for every font except Inter (which is built into the measurer). */
export const TEXT_METRICS: Partial<Record<FamilyName, FontMetrics>> = {
  Allo: ALLO as FontMetrics,
  'Google Sans Flex': GOOGLE_SANS_FLEX as FontMetrics,
  'Katagami Sans': KATAGAMI_SANS as FontMetrics,
  'Stack Sans Text': STACK_SANS_TEXT as FontMetrics,
  'Stack Sans Headline': STACK_SANS_HEADLINE as FontMetrics,
  'Stack Sans Notch': STACK_SANS_NOTCH as FontMetrics,
  'Geist Serif': GEIST_SERIF as FontMetrics,
  'Paper Mono': PAPER_MONO as FontMetrics,
  Sixrow: SIXROW as FontMetrics,
  Geist: GEIST as FontMetrics,
  Roboto: ROBOTO as FontMetrics,
  'Fira Sans': FIRA_SANS as FontMetrics,
  Montserrat: MONTSERRAT as FontMetrics,
  'IBM Plex Serif': IBM_PLEX_SERIF as FontMetrics,
  'PT Serif': PT_SERIF as FontMetrics,
  'JetBrains Mono': JETBRAINS_MONO as FontMetrics,
  'Cascadia Mono': CASCADIA_MONO as FontMetrics,
};

/** Make every font's widths available for measuring. */
export function registerAllTextFonts(): void {
  for (const [family, m] of Object.entries(TEXT_METRICS)) if (m) registerTextFont(family, m);
}
