import { atlas } from './atlas';
import { USA_REGIONS, USA_SCALE } from './geo-usa';
import { US_NAMES } from './names';

export default atlas({
  id: 'M01',
  name: 'State Atlas',
  description: 'The fifty states, DC and Puerto Rico in five shades, or as bubbles on a plain map.',
  region: 'State',
  regionHelp: 'A name or a postal code: Oregon or OR.',
  outlines: USA_REGIONS,
  scale: USA_SCALE,
  // the far-away ones sit under the south-west and beside Florida
  insets: { Alaska: { left: -127.5, top: 24.2, width: 14 }, Hawaii: { left: -111.5, top: 25, width: 5.5 }, 'Puerto Rico': { left: -76.5, top: 27.6, width: 2.6 } },
  names: US_NAMES,
  card: { width: 740, chartHeight: 400 },
  size: { w: 680, h: 400 },
  text: { title: 'Where the travelling library stopped', subtitle: 'Books lent per stop on last year’s tour of the bus', source: 'Sample data' },
  rows: [
    ['Montana', 118], ['Vermont', 104], ['New Mexico', 97], ['Kentucky', 91], ['Maine', 88], ['Oregon', 82], ['Idaho', 76], ['Wisconsin', 71], ['West Virginia', 69], ['Nebraska', 64], ['Colorado', 61], ['Minnesota', 58],
    ['Arkansas', 55], ['Washington', 53], ['Iowa', 49], ['Missouri', 47], ['North Carolina', 44], ['Tennessee', 42], ['Michigan', 40], ['South Dakota', 38], ['Pennsylvania', 35], ['Utah', 33], ['Kansas', 31], ['Virginia', 29], ['Alabama', 27],
    ['New York', 25], ['Ohio', 23], ['Arizona', 22], ['Oklahoma', 20], ['Georgia', 19], ['Indiana', 17], ['Texas', 16], ['Illinois', 14], ['Louisiana', 13], ['Massachusetts', 12], ['Nevada', 10], ['South Carolina', 9], ['California', 8], ['Alaska', 7], ['Florida', 5], ['New Hampshire', 36], ['Maryland', 11],
  ],
  steps: [15, 35, 60, 85],
  border: 1.1,
  labels: { count: 3, size: 11, text: '{v}' },
  bubble: 22,
  tooltip: '{v} books lent per stop',
  nothing: 'The bus didn’t stop here',
});
