import { analyticsAvailable, useConsent } from '../analytics';

/** Asks once whether analytics cookies are OK. Both answers are equally easy to give. */
export function CookieBanner() {
  const consent = useConsent((s) => s.consent);
  const reopened = useConsent((s) => s.reopened);
  const choose = useConsent((s) => s.choose);
  if (!analyticsAvailable() || (consent && !reopened)) return null;
  return (
    <section className="cookies" aria-label="Cookie choice">
      <p>
        <b>Can we use analytics cookies?</b> They show us how people use the site, with recordings of visits. Your data and charts are never included. If you decline, we only count visits anonymously, without cookies.
      </p>
      <div className="actions">
        <button className="btn" onClick={() => choose('declined')}>Decline</button>
        <button className="btn" onClick={() => choose('accepted')}>Accept</button>
      </div>
    </section>
  );
}

/** Reopens the banner, so a choice can be changed at any time. */
export function CookieSettingsLink() {
  const reopen = useConsent((s) => s.reopen);
  if (!analyticsAvailable()) return null;
  return <button className="link" onClick={reopen}>Cookie settings</button>;
}
