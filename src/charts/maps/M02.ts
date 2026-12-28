import { atlas } from './atlas';
import { WORLD_REGIONS, WORLD_SCALE } from './geo-world';
import { WORLD_NAMES } from './names';

export default atlas({
  id: 'M02',
  name: 'World Atlas',
  description: 'Countries in five shades, or as bubbles on a plain map, with the top ones named.',
  region: 'Country',
  regionHelp: 'A name or an ISO code: Norway, NO or NOR.',
  outlines: WORLD_REGIONS,
  scale: WORLD_SCALE,
  names: WORLD_NAMES,
  card: { width: 1100, chartHeight: 480 },
  size: { w: 1040, h: 480 },
  text: { title: 'Postcards on the office wall', subtitle: 'Everything our readers have mailed us since the first issue', source: 'Sample data' },
  rows: [
    ['Portugal', 164, -44, 6], ['Argentina', 142, 56, 14], ['Japan', 133, 34, 10], ['Norway', 127, -30, -14], ['Mexico', 109, -52, 14], ['Kenya', 96], ['Canada', 91], ['New Zealand', 87], ['Turkey', 81], ['Indonesia', 76], ['Peru', 72], ['Iceland', 69], ['Ireland', 66],
    ['India', 63], ['Croatia', 58], ['South Africa', 55], ['Vietnam', 52], ['Morocco', 49], ['Italy', 47], ['Greece', 45], ['Finland', 41], ['Chile', 38], ['Poland', 36], ['Australia', 34], ['Mongolia', 31], ['Spain', 29], ['Brazil', 28], ['France', 26], ['Tanzania', 24],
    ['Germany', 23], ['United Kingdom', 21], ['Thailand', 19], ['Colombia', 18], ['United States', 17], ['Egypt', 15], ['Kazakhstan', 13], ['Ghana', 12], ['Philippines', 11], ['Sweden', 9], ['Korea', 8], ['Namibia', 7], ['China', 6], ['Ethiopia', 5], ['Madagascar', 4], ['Cuba', 3], ['Nepal', 22], ['Ecuador', 27], ['Denmark', 14], ['Romania', 16], ['Bolivia', 20],
  ],
  steps: [15, 35, 65, 100],
  border: 0.8,
  labels: { count: 5, size: 11, text: '{name} {v}' },
  bubble: 22,
  tooltip: '{v} postcards',
  nothing: 'Still waiting for the first one',
  edges: [-168, 78, 190, -56],
});
