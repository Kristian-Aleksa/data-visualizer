// Product analytics (PostHog), only on the hosted site. It runs in PostHog's cookieless mode: nothing is
// stored in the visitor's browser, so there's no cookie banner. Visits, clicks and heatmaps are counted
// anonymously, and the same person counts as someone new each day. The gallery's footer says so.
// Session replays (recordings) are off; they don't work without cookies and consent.
// People's own work never leaves the browser: everything that shows it (data, chart text, charts,
// exported code) has the class "ph-no-capture", every input is masked, and `scrub` removes the part
// of an address after the #, because share links carry the whole chart there.

import type { CaptureResult, PostHog } from 'posthog-js';

/**
 * Set in Vercel (Settings → Environment Variables), then redeploy. The token is the project token from
 * PostHog; it starts with phc_ and is public by design. Without it, PostHog is off.
 */
const POSTHOG_TOKEN: string = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim() ?? '';
const POSTHOG_HOST: string = import.meta.env.VITE_PUBLIC_POSTHOG_HOST?.trim() || 'https://eu.i.posthog.com';

/** Off without a token, in development, and in embeds (those run inside other people's websites). */
export const analyticsAvailable = (): boolean =>
  POSTHOG_TOKEN !== '' && import.meta.env.PROD && !location.pathname.startsWith('/embed/');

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
      cookieless_mode: 'always',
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

/** Clears what the earlier cookie banner stored: its answer, and PostHog's cookies if it was accepted. */
function clearOldCookies(): void {
  try {
    for (const k of Object.keys(localStorage)) if (/^(ph_|__ph_)/.test(k) || k === 'cs:v1:analyticsConsent') localStorage.removeItem(k);
    for (const c of document.cookie.split(';')) {
      const name = c.split('=')[0].trim();
      if (!name.startsWith('ph_')) continue;
      for (const domain of ['', `; domain=${location.hostname}`]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
    }
  } catch {
    /* storage blocked: nothing was stored */
  }
}

/** Call once at start-up. If PostHog is blocked (e.g. by an ad blocker), the site works the same without it. */
export function startAnalytics(): void {
  if (!analyticsAvailable()) return;
  clearOldCookies();
  void load().catch(() => {});
}

/**
 * Counts one action, e.g. track('chart_svg_copied', { chart_id: 'B01' }). Only send IDs and the names
 * of options, never anything a person typed or uploaded.
 */
export function track(event: string, properties?: Record<string, string | number | boolean>): void {
  if (!analyticsAvailable()) return;
  void load().then((posthog) => posthog.capture(event, properties), () => {});
}

const counted = new Set<string>();

/** Like track, but counts the same event with the same properties once per visit (sliders fire constantly). */
export function trackOnce(event: string, properties: Record<string, string | number | boolean>): void {
  const key = event + JSON.stringify(properties);
  if (counted.has(key)) return;
  counted.add(key);
  track(event, properties);
}

/** A palette's ID if it's one of the presets; people's own palettes are all just "custom". */
export const paletteName = (themeId: string): string => (themeId.startsWith('custom:') ? 'custom' : themeId);
