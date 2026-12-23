import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react';
import posthog from 'posthog-js';
import { PostHogErrorBoundary, PostHogProvider } from '@posthog/react';
import App from './App';
import { registerAllTextFonts } from './core/text/all-metrics';
import { appFontFaceCss } from './export/fonts';
import './styles/fonts.css';
import './styles/app.css';

// every chart font: its letter widths for measuring, and its files for the browser
registerAllTextFonts();
const chartFonts = document.createElement('style');
chartFonts.textContent = appFontFaceCss();
document.head.appendChild(chartFonts);

// Visit counts on the hosted site (Vercel Web Analytics; off in development). Share links carry the
// whole chart, data included, after the #, so only the page's path is sent: never the # or ? part.
const pathOnly = (e: BeforeSendEvent): BeforeSendEvent => ({ ...e, url: e.url.split(/[?#]/)[0] });

// Read the project token without a fallback: when it is missing the SDK stays uninitialized and the app
// renders without the PostHog provider.
const posthogToken = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();

if (posthogToken) {
  posthog.init(posthogToken, {
    api_host: import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
    defaults: '2026-08-30',
    // Structured logs go out only through posthog.logger calls; console output is not captured.
    logs: {
      serviceName: 'data-visualizer',
      environment: import.meta.env.MODE,
    },
  });
  posthog.logger.info('app started', { mode: import.meta.env.MODE });
} else if (import.meta.env.DEV) {
  console.error(
    'VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured',
  );
}

const app = (
  <BrowserRouter>
    <App />
  </BrowserRouter>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {posthogToken ? (
      <PostHogProvider client={posthog}>
        <PostHogErrorBoundary>{app}</PostHogErrorBoundary>
      </PostHogProvider>
    ) : (
      app
    )}
    {import.meta.env.PROD && <Analytics beforeSend={pathOnly} />}
  </StrictMode>,
);
