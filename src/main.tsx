import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react';
import { startAnalytics } from './analytics';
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

// Visit counts, only on a hosted site (Vercel Web Analytics; never on your own computer). Share links carry the
// whole chart, data included, after the #, so only the page's path is sent: never the # or ? part.
const hosted = import.meta.env.PROD && !/^(localhost|127\.|\[::1\]|.*\.local$)/.test(location.hostname);
const pathOnly = (e: BeforeSendEvent): BeforeSendEvent => ({ ...e, url: e.url.split(/[?#]/)[0] });

startAnalytics();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
    {hosted && <Analytics beforeSend={pathOnly} />}
  </StrictMode>,
);
