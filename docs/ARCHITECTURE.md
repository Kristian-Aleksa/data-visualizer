# How Graphit works

Notes for anyone changing the code. To run the app, see the [README](../README.md).

## One rule for every chart

A chart is a pure function of **data, settings, palette and time**. The preview, the gallery, SVG export, every video frame and the code exports all call the same function, so they always match.

- A chart is one file, `src/charts/<family>/<ID>.ts`, that calls `defineChart({...})` with its data tables, sample data, options, text and a `draw(ctx)` function. List it in `src/charts/registry.ts`; the gallery reads the rest from the chart.
- `draw` builds a small tree of SVG marks with `el()` and `label()`. It never touches the page.
- `src/core/scene.ts` cleans the settings, checks the data, lays out the card (`frame.ts`) and calls `draw`. Bad data becomes a message, never a crash.
- The tree is mounted in the page (`mount.ts`) or written to a file (`serialize.ts`).

## The drawing kit

`src/charts/shared/kit.ts` holds what charts share: option shorthands (`num`, `flag`, `menu`, `words`), scales and ticks, slots, labels, legends, gridlines, colour steps, curves and entrances.

| File | What it does |
|---|---|
| `shared/plates.ts` | stacks of countable plates (E01, E06, E07, E09, E14) |
| `shared/ring.ts` | who sits where on a ring (H04) |
| `shared/outline.ts` | blending one outline into another (H07) |
| `shared/forcegraph.ts` | seeded d3-force physics, recorded step by step, and live dragging (H09, N01) |
| `core/geom.ts` | dial angles, ring slices, pebbles, path flattening |

## Colour

`src/core/theme.ts` has seven palettes, each with a light and a dark tone. A tone has the same roles everywhere: card, ink, soft, faint, rule, grid, wash, accent, six category colours and six ordered steps. Charts ask for a role, never a colour. `spotlight` palettes (Voltage) keep everything neutral and light up one mark. Custom palettes derive the same roles from a few colours.

## Animation

A mark can carry an `Enter`: `fade`, `pop`, `draw`, `rise`, `reach` or `settle`, with a delay and a length. Charts with a story in time (H07, H14–H16, H09, N01…) read `ctx.time` and draw that moment themselves. Nothing is left to the browser's clock, so any frame can be exported.

## Live views

`src/runtime/interact.ts` works from attributes on the marks: `data-key` and `data-cs-rel` for highlights, `data-tip` for tooltips, `data-cs-viewport` for zoom, `data-cs-drag` for dragging, `data-cs-ui` for things that never appear in exports.

## Networks

Nodes start at seeded random spots and the settling is recorded, so the same "Layout variation" always gives the same picture. After a drag, every position is saved into the data and drawn exactly there. "Clear dragged positions" hands the layout back to the physics.

## Maps

`npm run geo` downloads Natural Earth countries and U.S. Census Bureau states, simplifies shared borders once and writes `geo-world.ts` and `geo-usa.ts`. `geo.ts` places them, `names.ts` understands names and codes, `atlas.ts` draws both maps.

## Text and fonts

Charts measure text from tables of letter widths (`src/core/text/`), made by `npm run gen:metrics`. Fonts are the files in `public/fonts/` (copied there by `scripts/import-fonts.py`, except Inter) and the `@fontsource` packages. All are under the Open Font License.

## Exports

- **SVG** (`src/export/svg.ts`): plain colours, safe IDs, text kept editable or turned into outlines.
- **Video** (`src/export/video.ts`): frames drawn to a canvas and encoded by Mediabunny.
- **Code** (`src/export/code.ts`): `scripts/vite-runtime-plugin.ts` bundles each chart into `/runtime/<ID>.js`. Exports define no global variables and draw in a shadow root. d3's notice is included where its code is.

## App

Vite, React and TypeScript; a static single-page app with the routes `/` (gallery), `/chart/:id` (editor) and `/embed/:id`. `serve.mjs` shows the built `dist` folder without installing anything. `vercel.json` sends every address to the app, so links like `/chart/e01` work when hosted.

## Analytics

- Vercel Web Analytics counts visits on the hosted site only (`src/main.tsx`). Its `beforeSend` keeps just the path, because share links carry the chart's data after the `#`. Exported code doesn't include it, and it never loads on localhost.
- PostHog (`src/analytics.ts`) adds clicks and heatmaps in its cookieless mode: nothing is stored in the browser, so there's no cookie banner, and the gallery's footer has a short privacy note. The same person counts as someone new each day. Session replays are off. It's off until `VITE_PUBLIC_POSTHOG_PROJECT_TOKEN` is set (see `.env.example`), and always off in development and embeds. **Before adding anything that stores cookies or records visits, bring back a consent banner.** **Anything that shows a person's own data or text needs the class `ph-no-capture`**, which keeps it out of clicks and replays; inputs are always masked, and addresses are cut at the `#`. Count an action with `track()`, sending only IDs and option names. Events:

  | Event | When | Properties |
  |---|---|---|
  | `chart_opened` | a chart opens in the editor | `chart_id`, `chart_name`, `family` |
  | `chart_customized` | a setting changes (once per setting per visit) | `chart_id`, `setting` |
  | `theme_changed` | a palette is picked | `theme` (`custom` for people's own), `chart_id` |
  | `data_added` | data is typed (once per chart per visit), pasted or uploaded | `chart_id`, `method` |
  | `chart_exported` | an export is downloaded or copied | `chart_id`, `format`, `method`, export options |
  | `export_failed` | an SVG or video export fails | `chart_id`, `format`, `error_type` |
  | `chart_share_link_copied`, `shared_chart_opened`, `chart_settings_file_opened` | sharing | `chart_id` |
