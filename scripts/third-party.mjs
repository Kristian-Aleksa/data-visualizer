// Collects the licence text of every package that ends up in the built app, and of the fonts and
// map data, into public/THIRD-PARTY-LICENSES.txt. Run with: npm run licenses
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')).packages;
const parts = [`Graphit uses the open-source software, fonts and data listed here. Each keeps its own licence.\n`];
for (const [path, info] of Object.entries(lock).sort()) {
  if (!path || info.dev || path.includes('@types/')) continue;
  const name = path.split('node_modules/').pop();
  const file = existsSync(path) ? readdirSync(path).find((f) => /^(licen[cs]e|copying)/i.test(f)) : undefined;
  parts.push(`${'='.repeat(78)}\n${name} ${info.version} (${info.license})\n${'='.repeat(78)}\n\n${file ? readFileSync(join(path, file), 'utf8').trim() : `Licence: ${info.license}. The package ships no separate licence file; see https://www.npmjs.com/package/${name}`}\n`);
}
for (const dir of readdirSync('public/fonts').sort()) {
  const faces = readdirSync(join('public/fonts', dir)).filter((f) => f.endsWith('.woff2')).length;
  parts.push(`${'='.repeat(78)}\n${dir} font (OFL-1.1), ${faces} files in fonts/${dir}\n${'='.repeat(78)}\n\n${readFileSync(join('public/fonts', dir, 'LICENSE.txt'), 'utf8').trim()}\n`);
}
parts.push(`${'='.repeat(78)}\nMap outlines\n${'='.repeat(78)}\n\nCountries: Natural Earth (naturalearthdata.com), public domain.\nUS states: U.S. Census Bureau cartographic boundary files, public domain.\nBoth were read from the world-atlas and us-atlas packages by Mike Bostock (ISC licence) and then simplified.\n`);
writeFileSync('public/THIRD-PARTY-LICENSES.txt', parts.join('\n'));
console.log(`Wrote ${parts.length - 1} entries.`);
