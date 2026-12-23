// Product analytics (PostHog), only on the hosted site and only after the visitor answers the
// cookie banner. Nothing is loaded from or sent to PostHog before that.
//   Accept:  visits, clicks and heatmaps, remembered with cookies.
//   Decline: the same, but anonymous and without cookies.
// Session replays (recordings) are off. To use them, set disable_session_recording to false, turn them
// on in PostHog, and say so in the cookie banner.
// People's own work never leaves the browser: everything that shows it (data, chart text, charts,
// exported code) has the class "ph-no-capture", every input is masked, and `scrub` removes the part
// of an address after the #, because share links carry the whole chart there.

import type { CaptureResult, PostHog } from 'posthog-js';
import { create } from 'zustand';

/**
 * Set in Vercel (Settings → Environment Variables), then redeploy. The token is the project token from
 * PostHog; it starts with phc_ and is public by design. Without it, analytics and the banner are off.
 */
const POSTHOG_TOKEN: string = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim() ?? '';
const POSTHOG_HOST: string = import.meta.env.VITE_PUBLIC_POSTHOG_HOST?.trim() || 'https://eu.i.posthog.com';

export type Consent = 'accepted' | 'declined';

const KEY = 'cs:v1:analyticsConsent';

function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'accepted' || v === 'declined' ? v : null;
  } catch {
    return null;
  }
}

/** Off without a token, in development, and in embeds (those run inside other people's websites). */
export const analyticsAvailable = (): boolean =>
  POSTHOG_TOKEN !== '' && import.meta.env.PROD && !location.pathname.startsWith('/embed/');

interface ConsentState {
  consent: Consent | null;
  /** the banner was opened again from the "Cookie settings" link */
  reopened: boolean;
  choose(c: Consent): void;
  reopen(): void;
}

export const useConsent = create<ConsentState>((set) => ({
  consent: readConsent(),
  reopened: false,
  choose(consent) {
    try {
      localStorage.setItem(KEY, consent);
    } catch {
      /* storage blocked: the choice lasts until the page is closed */
    }
    set({ consent, reopened: false });
    void apply(consent);
  },
  reopen: () => set({ reopened: true }),
}));

/** Cuts everything after the # from every web address inside a value (keys too: heatmaps use them). */
export function scrub<T>(value: T): T {
  if (typeof value === 'string') return value.replace(/(https?:\/\/[^\s"'<>#]*)#[^\s"'<>]*/g, '$1') as T;
  if (Array.isArray(value)) return value.map(scrub) as T;
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const key = scrub(k);
      const next = scrub(v);
      const prev = out[key];
      out[key] = Array.isArray(prev) && Array.isArray(next) ? [...prev, ...next] : next;
    }
    return out as T;
  }
  return value;
}

let client: Promise<PostHog> | null = null;

function load(): Promise<PostHog> {
  client ??= import('posthog-js').then(({ default: posthog }) => {
    posthog.init(POSTHOG_TOKEN, {
      api_host: POSTHOG_HOST,
      defaults: '2026-08-30',
      cookieless_mode: 'on_reject',
      autocapture: { element_attribute_ignorelist: ['placeholder', 'value'] },
      capture_heatmaps: true,
      capture_dead_clicks: true,
      capture_performance: { web_vitals: true, network_timing: false },
      // error messages and console output can quote someone's data
      capture_exceptions: false,
      enable_recording_console_log: false,
      disable_surveys: true,
      disable_session_recording: true,
      session_recording: { maskAllInputs: true, blockClass: 'ph-no-capture', captureJsonLd: false },
      before_send: (e: CaptureResult | null) => scrub(e),
    });
    return posthog;
  });
  return client;
}

async function apply(consent: Consent): Promise<void> {
  if (!analyticsAvailable()) return;
  try {
    const posthog = await load();
    const want = consent === 'accepted' ? 'granted' : 'denied';
    if (posthog.get_explicit_consent_status() === want) return;
    if (consent === 'accepted') posthog.opt_in_capturing();
    else posthog.opt_out_capturing();
  } catch {
    client = null; // blocked (e.g. by an ad blocker): the site works the same without it
  }
}

/** Call once at start-up: carries on with the choice made on an earlier visit. */
export function startAnalytics(): void {
  const { consent } = useConsent.getState();
  if (consent) void apply(consent);
}

/**
 * Counts one action, e.g. track('chart_svg_copied', { chart_id: 'B01' }). Only send IDs and the names
 * of options, never anything a person typed or uploaded. Dropped unless the visitor has answered the banner.
 */
export function track(event: string, properties?: Record<string, string | number | boolean>): void {
  if (!analyticsAvailable() || !useConsent.getState().consent) return;
  void load().then((posthog) => posthog.capture(event, properties), () => {});
}

const counted = new Set<string>();

/** Like track, but counts the same event with the same properties once per visit (sliders fire constantly). */
export function trackOnce(event: string, properties: Record<string, string | number | boolean>): void {
  if (!useConsent.getState().consent) return;
  const key = event + JSON.stringify(properties);
  if (counted.has(key)) return;
  counted.add(key);
  track(event, properties);
}

/** A palette's ID if it's one of the presets; people's own palettes are all just "custom". */
export const paletteName = (themeId: string): string => (themeId.startsWith('custom:') ? 'custom' : themeId);
