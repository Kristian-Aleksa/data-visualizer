import { expect, test, type Page } from '@playwright/test';
import { transform } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Three charts, one per family style, tested in depth through the editor and every export. */
const DEEP = ['E01', 'H01', 'N01'];
const PRESETS = ['linen', 'walnut', 'clay', 'almanac', 'delft', 'fern', 'ember'] as const;

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** Run an export function inside the app (Vite serves the TS modules). */
async function inApp<T>(page: Page, fn: string, ...args: unknown[]): Promise<T> {
  return page.evaluate(
    async ([src, a]) => {
      // These paths are served by the Vite dev server inside the browser.
      const paths = ['/src/charts/registry.ts', '/src/core/theme.ts', '/src/export/svg.ts', '/src/export/code.ts', '/src/export/video.ts', '/src/state/share.ts'];
      const [reg, theme, svg, code, video, share] = await Promise.all(paths.map((p) => import(/* @vite-ignore */ p)));
      const f = new Function('ctx', `return (${src})(ctx, ...ctx.args)`);
      return f({ reg, theme, svg, code, video, share, args: a });
    },
    [fn, args] as const,
  ) as Promise<T>;
}

test('gallery lists all 73 charts and recolours with the palette switcher', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  await expect(page.locator('.g-card')).toHaveCount(73);
  const thumb = page.locator('a.g-card').first().locator('svg');
  await expect(thumb).toBeVisible();
  const before = await thumb.innerHTML();
  await page.getByRole('button', { name: 'Ember' }).click();
  await expect.poll(async () => thumb.innerHTML()).not.toBe(before);
  await page.getByRole('button', { name: 'Headline' }).click();
  await expect(page.locator('.g-card')).toHaveCount(22);
  expect(errors).toEqual([]);
});

test('home page filters wrap under the first option, never under the label', async ({ page }) => {
  for (const width of [360, 500, 760]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    for (const name of ['Palette', 'Family', 'Kind']) {
      const lefts = await page.getByRole('group', { name, exact: true }).locator('button').evaluateAll((bs) => {
        const rows = new Map<number, number>();
        for (const b of bs) {
          const r = b.getBoundingClientRect();
          rows.set(Math.round(r.top), Math.min(rows.get(Math.round(r.top)) ?? Infinity, Math.round(r.left)));
        }
        return [...rows.values()];
      });
      if (width === 360) expect(lefts.length, name).toBeGreaterThan(1);
      expect(new Set(lefts).size, `${name} at ${width}`).toBe(1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `sideways at ${width}`).toBeLessThanOrEqual(0);
  }
});

/** How many different frames card n of the home page shows within about half a second. */
const framesOf = async (page: Page, n: number) => {
  const svg = page.locator('a.g-card').nth(n).locator('svg');
  const seen = new Set<string>();
  for (let i = 0; i < 12; i++) {
    seen.add(await svg.innerHTML());
    await page.waitForTimeout(40);
  }
  return seen.size;
};

test('the search box and Replay animations share a row at every width, up to the right edge of the charts', async ({ page }) => {
  await page.goto('/');
  const box = async (sel: string) => (await page.locator(sel).boundingBox())!;
  for (const width of [320, 360, 380, 390, 430, 460, 470, 500, 620, 760, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const [search, replay, grid] = [await box('.search'), await box('.g-replay'), await box('.g-grid')];
    expect(Math.abs(search.y + search.height / 2 - (replay.y + replay.height / 2)), `same row at ${width}`).toBeLessThanOrEqual(1);
    expect(search.x + search.width, `no overlap at ${width}`).toBeLessThan(replay.x);
    expect(search.width, `room to type at ${width}`).toBeGreaterThan(125);
    expect(Math.abs(replay.x + replay.width - (grid.x + grid.width)), `right edge at ${width}`).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `sideways at ${width}`).toBeLessThanOrEqual(0);
  }
});

test('home page animations play on every load, when scrolled to, and with Replay animations', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  expect(await framesOf(page, 0), 'on load').toBeGreaterThan(3);
  await page.reload();
  expect(await framesOf(page, 1), 'on reload').toBeGreaterThan(3);
  await page.locator('a.g-card').nth(30).scrollIntoViewIfNeeded();
  expect(await framesOf(page, 30), 'when scrolled to').toBeGreaterThan(3);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(3500);
  expect(await framesOf(page, 0), 'at rest').toBe(1);
  // a palette or filter change shows finished charts, without playing them again
  await page.getByRole('button', { name: 'Delft' }).click();
  expect(await framesOf(page, 0), 'after a palette change').toBe(1);
  await page.getByRole('button', { name: 'Maps', exact: true }).click();
  await page.getByRole('button', { name: 'Story', exact: true }).click();
  await expect(page.locator('a.g-card svg').first()).toBeVisible();
  expect(await framesOf(page, 0), 'after a filter change').toBe(1);
  await page.getByRole('button', { name: 'Replay animations' }).click();
  expect(await framesOf(page, 0), 'with the button').toBeGreaterThan(3);
  expect(errors).toEqual([]);
});

test('home page shows finished charts to people who prefer less motion, until they ask', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('a.g-card svg').first()).toBeVisible();
  expect(await framesOf(page, 0)).toBe(1);
  await page.getByRole('button', { name: 'Replay animations' }).click();
  expect(await framesOf(page, 0)).toBeGreaterThan(3);
});

for (const device of ['light', 'dark'] as const) {
  test(`every click on the light and dark button switches the look, on a ${device} device`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: device });
    const look = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    const other = device === 'light' ? 'dark' : 'light';
    const button = page.getByRole('button', { name: /^Switch to (light|dark) mode$/ });
    for (const path of ['/', '/chart/e01']) {
      await page.goto(path);
      await expect(button).toBeVisible();
      expect(await look()).toBe(device);
      for (const want of [other, device, other, device]) {
        await expect(button).toHaveAccessibleName(`Switch to ${want} mode`);
        await button.click();
        await expect.poll(look).toBe(want);
      }
    }
    // the choice is kept after a reload
    await button.click();
    await page.reload();
    await expect.poll(look).toBe(other);
    await button.click();
    await expect.poll(look).toBe(device);
    // back on the device's own mode, the app follows the device
    await page.emulateMedia({ colorScheme: other });
    await expect.poll(look).toBe(other);
    await expect(button).toHaveAccessibleName(`Switch to ${device} mode`);
    await button.click();
    await expect.poll(look).toBe(device);
  });
}

for (const id of DEEP) {
  test.describe(id, () => {
    test('renders in every palette without errors', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(`/chart/${id.toLowerCase()}`);
      const svg = page.locator('.artboard svg');
      await expect(svg.locator('text').first()).toBeVisible();
      for (const [i, p] of PRESETS.entries()) {
        await page.keyboard.press(String(i + 1));
        await expect(page.locator(`.pal[aria-pressed="true"]`)).toContainText(p, { ignoreCase: true });
        await expect(svg.locator('text').first()).toBeVisible();
      }
      expect(errors).toEqual([]);
    });

    test('SVG export is clean (final, scrubbed, transparent and outlined)', async ({ page }) => {
      await page.goto('/');
      for (const preset of PRESETS) {
        for (const opts of [
          { frame: 'final', progress: 1, background: 'fill', text: 'editable' },
          { frame: 'current', progress: 0.4, background: 'transparent', text: 'editable' },
          { frame: 'final', progress: 1, background: 'fill', text: 'outlined' },
        ]) {
          const out = await inApp<{ ok: boolean; viewBox: string | null; texts: number; paths: number; markup: string }>(
            page,
            `async ({ reg, theme, svg }, id, preset, opts) => {
              const def = reg.getChart(id);
              const markup = await svg.exportSvg(def, { theme: theme.PRESETS[preset] }, opts);
              const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
              const root = doc.documentElement;
              return { ok: !doc.querySelector('parsererror') && root.tagName === 'svg', viewBox: root.getAttribute('viewBox'),
                texts: doc.querySelectorAll('text').length, paths: doc.querySelectorAll('path').length, markup };
            }`,
            id, preset, opts,
          );
          expect(out.ok).toBe(true);
          expect(out.viewBox).toMatch(/^0 0 \d+ \d+$/);
          expect(out.markup).not.toContain('var(--');
          expect(out.markup).not.toContain('<foreignObject');
          expect(out.markup).not.toMatch(/href="(?!#)/);
          if (opts.text === 'outlined') {
            expect(out.texts).toBe(0);
            expect(out.paths).toBeGreaterThan(5);
          } else expect(out.texts).toBeGreaterThan(3);
        }
      }
    });

    test('standalone HTML export opens by itself and draws the chart', async ({ page, context }) => {
      await page.goto('/');
      const html = await inApp<string>(
        page,
        `async ({ reg, theme, code }, id) => code.htmlPage({ def: reg.getChart(id), data: undefined, settings: { title: 'Exported title' }, theme: theme.PRESETS.almanac }, 'embed')`,
        id,
      );
      expect(html.startsWith('<!--')).toBe(true);
      expect(html).toContain('Made with Graphit.');
      expect(html).not.toContain('polyform');
      const file = test.info().outputPath(`${id}.html`);
      writeFileSync(file, html);
      const p2 = await context.newPage();
      const errors = trackErrors(p2);
      await p2.goto(pathToFileURL(file).href);
      await expect.poll(() => p2.evaluate(() => document.querySelector('[data-cs-chart]')?.shadowRoot?.querySelectorAll('svg text').length ?? 0)).toBeGreaterThan(3);
      expect(await p2.evaluate(() => document.querySelector('[data-cs-chart]')!.shadowRoot!.textContent)).toContain('Exported title');
      expect(errors).toEqual([]);
    });

    test('React export is valid TSX and says where it was made', async ({ page }) => {
      await page.goto('/');
      const tsx = await inApp<string>(page, `async ({ reg, theme, code }, id) => code.reactExport({ def: reg.getChart(id), data: undefined, settings: {}, theme: theme.PRESETS.linen }, 'google', 'tsx')`, id);
      expect(tsx.startsWith('// ')).toBe(true);
      expect(tsx).toContain('// Made with Graphit.');
      expect(tsx).not.toContain('polyform');
      const out = await transform(tsx, { loader: 'tsx', jsx: 'automatic', format: 'esm' });
      expect(out.code).toContain('GraphitRuntime');
      expect(tsx).toContain("'use client';");
    });

    test('embed page and settings file round-trip', async ({ page, context }) => {
      await page.goto('/');
      const r = await inApp<{ hash: string; json: string; back: { id: string; doc: { settings: Record<string, unknown> } } }>(
        page,
        `async ({ reg, share }, id) => {
          const def = reg.getChart(id);
          const doc = { settings: { title: 'Shared title', animEnabled: false }, themeId: 'delft' };
          const json = share.settingsFile(id, def.name, doc, def.defaultData, { ...def.defaultSettings, ...doc.settings });
          return { hash: share.encodeState(id, doc), json, back: share.parseSettingsFile(json) };
        }`,
        id,
      );
      expect(r.json).not.toContain('polyform');
      expect(r.back.id).toBe(id);
      expect(r.back.doc.settings.title).toBe('Shared title');
      const embed = await context.newPage();
      const errors = trackErrors(embed);
      await embed.goto(`/embed/${id.toLowerCase()}#s=${r.hash}`);
      await expect(embed.locator('svg')).toContainText('Shared title');
      expect(errors).toEqual([]);
    });

    test('bad data shows a friendly message instead of crashing', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(`/chart/${id.toLowerCase()}`);
      const cell = page.getByLabel('Row 1, Value');
      await cell.fill('lots');
      await expect(page.locator('.notice').first()).toContainText('should be a number');
      for (let r = 2; r <= 4; r++) await page.getByLabel(`Row ${r}, Value`).fill('');
      await expect(page.locator('.artboard svg')).toBeVisible();
      await page.getByRole('button', { name: 'Demo data' }).click();
      await expect(page.getByLabel('Row 1, Value')).not.toHaveValue('lots');
      expect(errors).toEqual([]);
    });

    test('undo/redo and single-key shortcuts', async ({ page }) => {
      await page.goto(`/chart/${id.toLowerCase()}`);
      const title = page.getByLabel('Title', { exact: true });
      const original = await title.inputValue();
      await title.fill('Changed');
      await expect(page.locator('.artboard svg')).toContainText('Changed');
      await page.locator('.stage-view').click({ position: { x: 5, y: 5 } });
      await page.keyboard.press('Control+z');
      await expect(title).toHaveValue(original);
      await page.keyboard.press('Control+Shift+z');
      await expect(title).toHaveValue('Changed');
      await page.keyboard.press('7');
      await expect(page.locator('.pal[aria-pressed="true"]')).toContainText('Ember');
      // typing in a box must not trigger shortcuts
      await title.fill('');
      await title.type('R1');
      await expect(page.locator('.pal[aria-pressed="true"]')).toContainText('Ember');
      await page.getByRole('button', { name: 'Reset to defaults' }).click();
    });
  });
}

test.describe('N01 network interactions', () => {
  const node = (page: Page, i: number) => page.locator(`.artboard svg circle[data-cs-node="${i}"]`);
  const centre = async (page: Page, i: number) => {
    const b = (await node(page, i).boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };

  test('hovering a node lights up its neighbours and links', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/chart/n01');
    await expect(node(page, 0)).toBeVisible();
    await page.waitForTimeout(3800); // let the layout settle
    const c = await centre(page, 0);
    await page.mouse.move(c.x, c.y);
    const svg = page.locator('.artboard svg');
    await expect(svg).toHaveClass(/cs-focus/);
    const hot = await page.evaluate(() => {
      const s = document.querySelector('.artboard svg')!;
      return {
        nodes: s.querySelectorAll('circle[data-cs-node].cs-hot').length,
        links: s.querySelectorAll('[data-cs-link].cs-hot').length,
        label: [...s.querySelectorAll('[data-cs-label].cs-hot:not(.cs-hover-label)')].length,
      };
    });
    expect(hot.nodes).toBeGreaterThan(5); // a hub and its services
    expect(hot.links).toBeGreaterThan(4);
    expect(hot.label).toBe(4); // its own name and those of the three clubs it is tied to
    await page.mouse.move(5, 5);
    await expect(svg).not.toHaveClass(/cs-focus/);
    expect(errors).toEqual([]);
  });

  test('dragging a node saves every position into the data, and Clear brings the physics back', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/chart/n01');
    await expect(node(page, 0)).toBeVisible();
    await expect(page.getByLabel('Row 1, X')).toHaveValue('');
    const clear = page.getByRole('button', { name: 'Clear dragged positions' });
    await expect(clear).toBeDisabled();
    await page.waitForTimeout(3800); // nodes are small and moving until the layout settles
    const c = await centre(page, 3);
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    for (let k = 1; k <= 12; k++) await page.mouse.move(c.x + k * 6, c.y + k * 4);
    await page.mouse.up();
    await expect(page.locator('[role="status"]')).toContainText('Positions saved', { timeout: 10_000 });
    await expect(page.getByLabel('Row 1, X')).not.toHaveValue('');
    await expect(page.getByLabel('Row 4, Y')).not.toHaveValue('');
    // the dragged node stays where it was dropped
    const after = await centre(page, 3);
    expect(Math.hypot(after.x - (c.x + 72), after.y - (c.y + 48))).toBeLessThan(6);
    // undo puts the automatic layout back
    await page.keyboard.press('Control+z');
    await expect(page.getByLabel('Row 1, X')).toHaveValue('');
    await page.keyboard.press('Control+Shift+z');
    await expect(page.getByLabel('Row 1, X')).not.toHaveValue('');
    await expect(clear).toBeEnabled();
    await clear.click();
    await expect(page.getByLabel('Row 1, X')).toHaveValue('');
    expect(errors).toEqual([]);
  });

  test('zoom works after clicking into the chart; double-click resets', async ({ page }) => {
    await page.goto('/chart/n01');
    await expect(node(page, 0)).toBeVisible();
    const viewport = page.locator('.artboard svg [data-cs-viewport]');
    const box = (await page.locator('.artboard svg').boundingBox())!;
    const spot = { x: box.x + box.width * 0.08, y: box.y + box.height * 0.5 }; // empty space
    await page.mouse.move(spot.x, spot.y);
    await page.mouse.wheel(0, -300);
    await expect(viewport).not.toHaveAttribute('transform', /.+/); // page scroll, not zoom
    await page.mouse.click(spot.x, spot.y);
    await page.mouse.wheel(0, -300);
    await expect(viewport).toHaveAttribute('transform', /scale\(/);
    await page.mouse.dblclick(spot.x, spot.y);
    await expect(viewport).not.toHaveAttribute('transform', /.+/);
  });
});

test('every font loads, outlines in SVG exports, and links to Google Fonts or embeds in code exports', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/chart/e01');
  const embedded = ['Allo', 'Katagami Sans', 'Geist Serif', 'Paper Mono', 'Sixrow']; // not on Google Fonts
  for (const family of ['Geist', 'Google Sans Flex', 'Stack Sans Text', 'Stack Sans Headline', 'Stack Sans Notch', 'Roboto', 'Fira Sans', 'Montserrat', 'IBM Plex Serif', 'PT Serif', 'JetBrains Mono', 'Cascadia Mono', ...embedded]) {
    await page.getByLabel('Font', { exact: true }).selectOption(family);
    await expect(page.locator('.artboard svg').first()).toHaveAttribute('font-family', new RegExp(`^'${family}'`));
    await expect.poll(() => page.evaluate((f) => document.fonts.load(`700 16px '${f}'`).then((l) => l.length), family), family).toBeGreaterThan(0);
    const out = await inApp<{ texts: number; paths: number; google: boolean; embedded: boolean; widths: boolean }>(
      page,
      `async ({ reg, theme, svg, code }, id, family) => {
        const def = reg.getChart(id);
        const input = { theme: theme.PRESETS.linen, settings: { fontFamily: family } };
        const markup = await svg.exportSvg(def, input, { frame: 'final', progress: 1, background: 'fill', text: 'outlined' });
        const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
        const snippet = await code.htmlSnippet({ def, data: undefined, settings: { fontFamily: family }, theme: theme.PRESETS.linen }, 'google');
        return { texts: doc.querySelectorAll('text').length, paths: doc.querySelectorAll('path').length,
          google: snippet.includes('fonts.googleapis.com/css2?family=' + family.replace(/ /g, '+')),
          embedded: snippet.includes("font-family:'" + family + "'") && snippet.includes('font/woff2;base64'),
          widths: snippet.includes('addTextFont(' + JSON.stringify(family)) };
      }`,
      'E01',
      family,
    );
    expect(out.texts, family).toBe(0);
    expect(out.paths, family).toBeGreaterThan(5);
    expect(out.google, family).toBe(!embedded.includes(family));
    expect(out.embedded, family).toBe(embedded.includes(family));
    expect(out.widths, family).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('video export writes real MP4 and WebM files with the requested settings', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/');
  for (const [id, format, fps, scale] of [['E01', 'mp4', 30, 1], ['H01', 'mp4', 60, 1], ['H01', 'webm', 30, 2]] as const) {
    const r = await inApp<{ probe: { duration: number; width: number; height: number; fps: number; codec: string }; expect: { seconds: number; width: number; height: number } }>(
      page,
      `async ({ reg, theme, video }, id, format, fps, scale) => {
        const def = reg.getChart(id);
        const res = await video.exportVideo(def, { theme: theme.PRESETS.ember }, { scale, fps, duration: 0, hold: 0.5, loops: 1, background: '', format }, () => {});
        const probe = await video.probeVideo(res.blob);
        return { probe, expect: { seconds: res.seconds, width: res.width, height: res.height } };
      }`,
      id, format, fps, scale,
    );
    expect(r.probe.width).toBe(r.expect.width);
    expect(r.probe.height).toBe(r.expect.height);
    expect(Math.abs(r.probe.duration - r.expect.seconds)).toBeLessThan(1.5 / fps);
    expect(Math.abs(r.probe.fps - fps)).toBeLessThan(1);
    expect(r.probe.codec).toBe(format === 'mp4' ? 'avc' : 'vp9');
  }
});
