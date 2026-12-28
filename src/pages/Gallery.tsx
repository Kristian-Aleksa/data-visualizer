import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { analyticsAvailable, paletteName, track } from '../analytics';
import { CATALOG, FAMILY_LABEL, KIND_LABEL } from '../charts/catalog';
import { CHARTS, getChart } from '../charts/registry';
import { APP_NAME } from '../config';
import type { ChartDef } from '../core/chart';
import { buildScene } from '../core/scene';
import { serialize } from '../core/serialize';
import { PRESETS, PRESET_ORDER, resolveTheme, type Theme } from '../core/theme';
import type { Family, Kind } from '../core/types';
import { Player } from '../runtime/player';
import { useStore, type Doc } from '../state/store';
import { Swatch } from '../ui/ColourPanel';
import { IconMoon, IconReplay, IconSun } from '../ui/icons';

/**
 * Live thumbnail, rendered only once it scrolls into view. Each time `run` goes up it plays its
 * animation once: right away if it's on screen, otherwise when it's scrolled to.
 */
const Thumb = memo(function Thumb({ def, doc, theme, run }: { def: ChartDef; doc: Doc | undefined; theme: Theme; run: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        setVisible(true);
        io.disconnect();
      }
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const input = useMemo(() => ({ data: doc?.data, settings: { ...(doc?.settings ?? {}), artboard: 'original' }, theme }), [doc, theme]);
  const played = useRef(run);
  const markup = useMemo(() => {
    if (!visible) return '';
    try {
      let sc = buildScene(def, input);
      let frame = {};
      // about to play: draw the first frame, so the finished chart doesn't flash up before it starts
      if (played.current !== run && sc.timeline.enabled) {
        if (def.animation === 'self') sc = buildScene(def, input, 0);
        frame = { tau: 0, timing: sc.timing };
      }
      return serialize(sc.root, frame).replace(/^<svg([^>]*?) width="[^"]*" height="[^"]*"/, '<svg$1');
    } catch {
      return '';
    }
  }, [visible, def, input, run]);

  useEffect(() => {
    const svg = ref.current?.querySelector('svg');
    if (!svg || played.current === run) return;
    let player: Player | null = null;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      played.current = run;
      const box = e.boundingClientRect;
      const start = () => {
        player = new Player(svg, def, { ...input, settings: { ...input.settings, loop: false } }, { autoplay: 'visible' });
        // asked for with a click, so it also plays for people who prefer less motion
        if (onScreen(box) && !player.playing) player.replay();
      };
      // charts on screen start in a quick wave from the top left
      if (onScreen(box)) timer = window.setTimeout(start, Math.max(0, box.left + box.top) * 0.2);
      else start();
    }, { rootMargin: '200px' });
    io.observe(svg);
    return () => {
      io.disconnect();
      clearTimeout(timer);
      player?.destroy();
    };
  }, [run, markup, def, input]);
  return <div ref={ref} dangerouslySetInnerHTML={{ __html: markup }} />;
});

const onScreen = (r: DOMRectReadOnly) => r.bottom > 0 && r.top < window.innerHeight;

const FAMILIES: Family[] = ['story', 'headline', 'essentials', 'maps', 'networks', 'extras'];
const KINDS: Kind[] = ['bars', 'lines', 'part-to-whole', 'distribution', 'network', 'flow', 'map', 'heatmap', 'calendar'];

export default function Gallery() {
  const galleryTheme = useStore((s) => s.galleryTheme);
  const pickTheme = (themeId: string) => {
    useStore.getState().setGalleryTheme(themeId);
    track('theme_changed', { theme: paletteName(themeId) });
  };
  const palettes = useStore((s) => s.palettes);
  const docs = useStore((s) => s.docs);
  const ui = useStore((s) => s.uiTheme);
  const setUi = useStore((s) => s.setUiTheme);
  const [q, setQ] = useState('');
  const [fam, setFam] = useState<Family | null>(null);
  const [kind, setKind] = useState<Kind | null>(null);
  const [run, setRun] = useState(0);
  // every chart plays once when the page opens; ones that a filter brings back later don't
  useEffect(() => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setRun(1);
  }, []);
  const theme = useMemo(() => resolveTheme(galleryTheme, palettes), [galleryTheme, palettes]);

  useEffect(() => {
    document.title = `${APP_NAME} · customizable charts`;
  }, []);

  const items = CATALOG.filter((c) => {
    if (fam && c.family !== fam) return false;
    if (kind && !(getChart(c.id)?.kinds ?? c.kinds).includes(kind)) return false;
    if (q) {
      const hay = `${c.id} ${c.name} ${c.title} ${FAMILY_LABEL[c.family]}`.toLowerCase();
      if (!q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });

  return (
    <div className="gallery">
      <header className="g-head">
        <div style={{ flex: 1, minWidth: 260 }}>
          <h1>{APP_NAME}</h1>
          <p>{CHARTS.length} chart designs, ready to customize and export as SVG, video or code.</p>
        </div>
        <button className="icon-btn" onClick={() => setUi(ui === 'system' ? 'light' : ui === 'light' ? 'dark' : 'system')} title={`App theme: ${ui}`} aria-label="Switch light or dark mode">
          {ui === 'dark' ? <IconMoon /> : <IconSun />}
        </button>
      </header>

      <div className="g-tools">
        <div className="g-row" role="group" aria-label="Palette">
          <span className="label">Palette</span>
          <div className="g-opts">
            {PRESET_ORDER.map((id) => (
              <button key={id} className="chip" aria-pressed={galleryTheme === id} onClick={() => pickTheme(id)} style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span className="pal" style={{ padding: 0, border: 0, background: 'none', width: 34 }}>
                  <Swatch theme={PRESETS[id]} />
                </span>
                {PRESETS[id].name}
              </button>
            ))}
            {palettes.map((p) => (
              <button key={p.id} className="chip ph-no-capture" aria-pressed={galleryTheme === `custom:${p.id}`} onClick={() => pickTheme(`custom:${p.id}`)}>
                {p.name}
              </button>
            ))}
          </div>
        </div>
        <div className="g-row" role="group" aria-label="Family">
          <span className="label">Family</span>
          <div className="g-opts">
            <button className="chip" aria-pressed={fam === null} onClick={() => setFam(null)}>All</button>
            {FAMILIES.map((f) => (
              <button key={f} className="chip" aria-pressed={fam === f} onClick={() => setFam(fam === f ? null : f)}>{FAMILY_LABEL[f]}</button>
            ))}
          </div>
        </div>
        <div className="g-row" role="group" aria-label="Kind">
          <span className="label">Kind</span>
          <div className="g-opts">
            <button className="chip" aria-pressed={kind === null} onClick={() => setKind(null)}>All</button>
            {KINDS.map((k) => (
              <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>{KIND_LABEL[k]}</button>
            ))}
          </div>
        </div>
        <div className="g-row">
          <span className="label">Search</span>
          <div className="g-opts">
            <input className="search" type="search" placeholder="Name, ID or title…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search charts" />
            <span className="muted" style={{ fontSize: 12 }}>{items.length} shown</span>
            <button className="chip with-icon" onClick={() => setRun((n) => n + 1)} title="Play every chart’s animation again">
              <IconReplay />
              Replay animations
            </button>
          </div>
        </div>
      </div>

      <div className="g-grid">
        {items.map((c) => {
          const def = getChart(c.id);
          if (!def) return null;
          const doc = docs[def.id];
          const t = doc?.themeId ? resolveTheme(doc.themeId, palettes) : theme;
          return (
            <Link key={c.id} to={`/chart/${def.id.toLowerCase()}`} className="g-card">
              <div className="g-thumb ph-no-capture" style={{ background: def.card.dark ? t.dark.card : t.light.card }}>
                <Thumb def={def} doc={doc} theme={t} run={run} />
              </div>
              <div className="g-meta">
                <span className="id">{def.id} · {FAMILY_LABEL[def.family]}</span>
                <span className="name">{def.name}</span>
                <span className="t ph-no-capture">{String(doc?.settings.title ?? def.text.title)}</span>
              </div>
            </Link>
          );
        })}
      </div>

      <footer className="g-foot">
        <span>Everything runs in your browser. Your data and charts are never uploaded.</span>
        {analyticsAvailable() && <span>We count visits and clicks anonymously with PostHog and Vercel, without cookies.</span>}
      </footer>
    </div>
  );
}
