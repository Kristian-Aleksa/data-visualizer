import { describe, expect, it } from 'vitest';
import { scrub } from '../../src/analytics';

describe('analytics scrub', () => {
  it('removes the chart a share link carries, wherever the address appears', () => {
    const link = 'https://graphit.test/chart/b01?utm_source=hn#s=N4IgSecret+data-$';
    const clean = 'https://graphit.test/chart/b01?utm_source=hn';
    const out = scrub({
      event: '$pageview',
      properties: {
        $current_url: link,
        $set_once: { $initial_current_url: link },
        $snapshot_data: [{ type: 4, data: { href: link, width: 10 } }],
        $heatmap_data: { [link]: [{ x: 1 }], [clean]: [{ x: 2 }] },
      },
    });
    expect(JSON.stringify(out)).not.toContain('Secret');
    expect(out.properties.$current_url).toBe(clean);
    expect(out.properties.$heatmap_data).toEqual({ [clean]: [{ x: 1 }, { x: 2 }] });
  });

  it('leaves everything else alone', () => {
    const at = new Date(0);
    const e = { n: 1, ok: true, none: null, colour: '#1C1C1A', at };
    expect(scrub(e)).toEqual(e);
    expect(scrub(null)).toBeNull();
  });
});
