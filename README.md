# Graphit

Design a chart, then export it as **SVG**, **MP4/WebM video** or **code** for a website or app. There are 73 designs.

Everything runs in your browser. Your data and charts are never uploaded to a server. The hosted site measures visits with Vercel Web Analytics and, if a project token is set, PostHog (anonymous, without cookies); neither receives your data or charts.

![The gallery](docs/screenshots/gallery.png)

## Open it on your computer

You need [Node](https://nodejs.org), version 20.19 or newer. In Terminal, inside this folder:

```
npm install          # once
npm run build        # makes the dist folder
npm start            # opens http://localhost:5180
```

Leave the Terminal window open while you use the app. Press Ctrl+C to stop. If port 5180 is taken, the app uses the next free one and prints the address. A copy that already has a `dist` folder only needs `npm start`.

## Change the code

```
npm run dev          # http://localhost:5180, updates as you save
npm test             # unit tests
npm run test:e2e     # browser tests (CHROME=/path/to/chrome to use your own Chrome)
```

## What's inside

| Family | Charts |
|---|---|
| Story (S01–S20) | Rainbow Timeline, Bead Curtain, Season of Pins, Swell Grid, Dandelions, Archipelago, Character Line, Little Cities, Field Notebook, Day Rings, Life Lines, Name Wings, Strand Funnel, Full House, Abacus Rows, Pair Pyramid, Pocket Calendars, Hill Range, Loom, Tide Table |
| Headline (H01–H22) | Block Bars, Waffle Block, Icon Count, Segment Ring, Bracket Tree, Shoreline, Three-way Morph, Tug Bars, Hub & Orbit, Pulse Bars, Two-way Pie, Sunrise Lanes, Scatter Rows, Overtake, Live Trace, Climb & Count, Drift Shapes, Heat Table, Rank Film, Two-bank Flow, Relay Lanes, Departure Board |
| Essentials (E01–E22) | Plate Columns, Daily Line, Day Fence, Petal Ring, Tally Rows, Twin Plates, Layered Plates, Drop-line Scatter, Plate Waterfall, Punch Tiles, Stroke Gauge, Beaded Shift, Grouped Treemap, Plate Histogram, Lying Box Plot, River Bands, Wick Sticks, Ski Slopes, Garden Beds, Tree Rings, Fir Tree, Seesaw Survey |
| Maps (M01–M02) | State Atlas, World Atlas |
| Networks (N01–N03) | Constellations, Round Table, Three Shelves |
| Extras (X01–X04) | Picket Fence, Lamp Posts, Class Photo, Little Suns |

- **Seven palettes:** Linen, Walnut, Clay, Almanac, Delft, Fern and Ember, each for light and dark cards, plus your own.
- **Eighteen fonts, all open source:** Inter, Allo, Geist, Google Sans Flex, Katagami Sans, Stack Sans (Text, Headline and Notch), Roboto, Fira Sans, Montserrat, Geist Serif, IBM Plex Serif, PT Serif, JetBrains Mono, Cascadia Mono, Paper Mono and Sixrow (capitals only).
- **Editor:** data table with paste, upload and CSV, text, number format, artboard sizes, animation, interactivity, undo, share links and settings files.
- **Exports:** SVG (editable or outlined text), MP4/WebM, HTML, React, JavaScript module, embed.

![The editor](docs/screenshots/editor.png)

## Read next

- [docs/CHARTS.md](docs/CHARTS.md): what each chart draws.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code works.
- [public/THIRD-PARTY-LICENSES.txt](public/THIRD-PARTY-LICENSES.txt): licences of the packages, fonts and map data.
