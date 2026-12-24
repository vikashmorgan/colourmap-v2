import { describe, expect, it } from 'vitest';

import {
  ART_PILLS,
  ART_TABS,
  artTabOf,
  FEATURED_PRESETS,
  featuredFor,
  OIL_PALETTES,
  PRESETS,
  TRIP1_FLOW_SHAPES,
} from './GeometryField';

const SPEED = [
  'Monza Lap',
  'Monza Chase',
  'Peak Straight',
  'Mountain Pass',
  'Wind Corridor',
  'Neon Run',
  'Tunnel to Light',
  'Coast Road',
  'Salt Flat',
  'Night Rain',
  'Triangle Stream',
];

const MAGMA = ['Boiling Magma', 'Molten Core', 'Cracked Crust', 'Magma Currents', 'Eruptive Core'];
const FIRE = ['Match', 'Candle', 'Gas Ring', 'Campfire', 'Wildfire'];
const MANDALA = [
  'Circuit Mandala',
  'Cracked Mandala',
  'Living Mandala',
  'Lotus of Light',
  'Star Gate',
];

function featuredNames() {
  return FEATURED_PRESETS.flatMap((item) => ('name' in item ? [item.name] : []));
}

describe('GeometryField featured presets', () => {
  const under = (header: string) => {
    const stars = featuredFor('stars');
    const at = stars.findIndex((item) => 'header' in item && item.header === header);
    expect(at).toBeGreaterThan(-1);
    const out: string[] = [];
    for (const item of stars.slice(at + 1)) {
      if ('header' in item) break;
      out.push(item.name);
    }
    return out;
  };

  it('has Butterfly, Enlightenment, Eclipse and Mountains as categories in Stars, after the Big Bang', () => {
    const headers = featuredFor('stars').flatMap((item) => ('header' in item ? [item.header] : []));
    const at = headers.indexOf('Butterfly');
    expect(at).toBeGreaterThan(headers.indexOf('Big Bang'));
    expect(at).toBeGreaterThan(headers.indexOf('Tunnels'));
    expect(headers.slice(at, at + 5)).toEqual([
      'Butterfly',
      'Enlightenment',
      'Eclipse',
      'Mountains',
      'Liquid Forms',
    ]);
  });

  it('has every butterfly as a preset under Butterfly', () => {
    const names = under('Butterfly');
    expect(names).toEqual([
      'Thermal Monarch',
      'Neon Psyche',
      'Acid Morpho',
      'Pearl Moth',
      'Golden Swallowtail',
      'Deep Kaleido',
      'Eclipse Butterfly',
      'Opal Drop',
      'Lens Butterfly',
      'Prism Wings',
    ]);
    for (const n of names) {
      expect(PRESETS[n]?.mode).toBe('liquidbutterfly');
      expect(PRESETS[n]?.butterfly).toBeTruthy();
    }
    expect(PRESETS.Eclipse?.mode).toBe('eclipse');
  });

  it('puts the light figures and the liquid figures together under Enlightenment', () => {
    expect(under('Enlightenment')).toEqual([
      'Enlightenment',
      'Night Prayer',
      'Dance of Light',
      'Meditating Light',
      'Praying Light',
      'Standing Light',
      'Rainbow Body',
      'Golden Sphere',
    ]);
    expect(PRESETS['Night Prayer']).toMatchObject({ mode: 'lightdeity', symmetry: 1 });
    expect(PRESETS['Praying Light']?.mode).toBe('liquidbutterfly');
  });

  it('has the eclipses, each style, under Eclipse, and the bubbles under Light Bubble', () => {
    expect(under('Eclipse')).toEqual([
      'Burning Ring',
      'Blue Corona',
      'Blood Moon',
      'Twin Jets',
      'Sun Rays',
      'Colour Pillar',
      'Solar Beam',
      'Dark Sun',
      'Vortex',
    ]);
    expect(under('Light Bubble')).toEqual(['Opal Bubble', 'Night Bubble']);
    expect(PRESETS['Sun Rays']).toMatchObject({
      mode: 'lighteclipse',
      light: 'sun-rays',
      symmetry: 2,
    });
    expect(PRESETS['Colour Pillar']).toMatchObject({ mode: 'lighteclipse', symmetry: 4 });
    expect(PRESETS['Night Bubble']).toMatchObject({ mode: 'lightbubble', symmetry: 4 });
    for (const mode of ['lighteclipse', 'lightdeity', 'lightbubble'] as const) {
      expect(artTabOf(mode)).toBe('stars');
    }
  });

  it('has the volcanoes and peaks under Mountains, the other designs under Liquid Forms', () => {
    expect(under('Mountains')).toEqual([
      'Liquid Volcano',
      'Golden Peaks',
      'Floating Island',
      'Digital Peaks',
      'Data Peak',
      'Wire Peaks',
    ]);
    const forms = under('Liquid Forms');
    expect(forms.slice(0, 3)).toEqual(['Thermal Lotus', 'Opal Bloom', 'Liquid Heart']);
    expect(forms).toContain('Colour Brain');
    for (const n of forms) expect(PRESETS[n]?.mode).toBe('liquidbutterfly');
    expect(PRESETS.Volcano?.mode).not.toBe('liquidbutterfly');
  });

  it('has the three Wind presets in the Experiment tab after Magma, Fire and Speed, out of Stars', () => {
    const names = featuredFor('experiment').flatMap((i) => ('name' in i ? [i.name] : []));
    const at = MANDALA.length + MAGMA.length + FIRE.length + SPEED.length;
    expect(names.slice(at, at + 3)).toEqual(['Wind', 'Wind Wing', 'Wind Body']);
    expect(['Wind', 'Wind Wing', 'Wind Body'].map((n) => PRESETS[n]?.particles)).toEqual([0, 1, 2]);
    for (const n of ['Wind', 'Wind Wing', 'Wind Body']) {
      expect(PRESETS[n]?.mode).toBe('windtunnel');
    }
    expect(artTabOf('windtunnel')).toBe('experiment');
    const stars = featuredFor('stars').flatMap((i) => ('name' in i ? [i.name] : []));
    expect(stars).not.toContain('Wind');
  });

  it('puts the three new star trees and ADN in the Experiment tab, after Wind', () => {
    const names = featuredFor('experiment').flatMap((i) => ('name' in i ? [i.name] : []));
    expect(names).toEqual([
      ...MANDALA,
      ...MAGMA,
      ...FIRE,
      ...SPEED,
      'Wind',
      'Wind Wing',
      'Wind Body',
      'Star Willow',
      'Sea Wind Tree',
      'Star Banyan',
      'ADN',
      // 9 Nov 2026: Stars 30, 31, 32 and 34 moved to the bottom of Experiment, as lower quality.
      'Dot Brain Loop',
      'Neuron Web 1',
      'Neuron Web 2',
      'Neuron Web 4',
    ]);
    const stars = featuredFor('stars').flatMap((i) => ('name' in i ? [i.name] : []));
    expect(stars).toContain('Neuron Web 3');
    expect(stars).not.toContain('Neuron Web 1');
    // One Star Trees mode, the Tree slider picking the shape.
    expect(
      ['Star Willow', 'Sea Wind Tree', 'Star Banyan'].map((n) => PRESETS[n]?.particles),
    ).toEqual([0, 1, 2]);
    for (const n of ['Star Willow', 'Sea Wind Tree', 'Star Banyan']) {
      expect(PRESETS[n]?.mode).toBe('startrees');
    }
    expect(PRESETS.ADN?.mode).toBe('adn');
    // The Star Tree itself stays in Stars.
    expect(artTabOf(PRESETS['Star Tree'].mode)).toBe('stars');
  });

  it('opens Experiment with Mandala, then Magma, Fire, Speed, Wind and Life (newest on top)', () => {
    const headers = featuredFor('experiment').flatMap((i) => ('header' in i ? [i.header] : []));
    expect(headers.slice(0, 6)).toEqual(['Mandala', 'Magma', 'Fire', 'Speed', 'Wind', 'Life']);
  });

  it('opens the Experiment tab with the five Mandalas, one Mandala mode, the Scene slider picking each (27 Nov 2026)', () => {
    const exp = featuredFor('experiment');
    const names = exp.flatMap((i) => ('name' in i ? [i.name] : []));
    expect(exp[0]).toEqual({ header: 'Mandala' });
    expect(names.slice(0, MANDALA.length)).toEqual(MANDALA);
    MANDALA.forEach((n, i) => {
      expect(PRESETS[n]).toMatchObject({ mode: 'mandala', particles: i, stars: 0 });
    });
    expect(artTabOf('mandala')).toBe('experiment');
    for (const tab of ['stars', 'geometry', 'tunnels', 'oils'] as const) {
      const others = featuredFor(tab).flatMap((i) => ('name' in i ? [i.name] : []));
      for (const n of MANDALA) expect(others).not.toContain(n);
    }
  });

  it('lists the five Fire pieces after Magma in Experiment, small to big, one Flames mode, the Scene slider picking each', () => {
    const names = featuredFor('experiment').flatMap((i) => ('name' in i ? [i.name] : []));
    const fireAt = MANDALA.length + MAGMA.length;
    expect(names.slice(fireAt, fireAt + FIRE.length)).toEqual(FIRE);
    FIRE.forEach((n, i) => {
      expect(PRESETS[n]).toMatchObject({ mode: 'flames', particles: i });
    });
    expect(artTabOf('flames')).toBe('experiment');
    // The older Fire preset keeps its own mode, in its own tab.
    expect(PRESETS.Fire?.mode).toBe('fire');
    expect(artTabOf('fire')).not.toBe('experiment');
    for (const tab of ['stars', 'geometry', 'tunnels', 'oils'] as const) {
      const others = featuredFor(tab).flatMap((i) => ('name' in i ? [i.name] : []));
      for (const n of FIRE) expect(others).not.toContain(n);
    }
  });

  it('lists the Speed pieces right after Fire in Experiment, one Speed mode, the Scene slider picking each', () => {
    const names = featuredFor('experiment').flatMap((i) => ('name' in i ? [i.name] : []));
    const at = MANDALA.length + MAGMA.length + FIRE.length;
    expect(names.slice(at, at + SPEED.length)).toEqual(SPEED);
    SPEED.forEach((n, i) => {
      expect(PRESETS[n]).toMatchObject({ mode: 'speed', particles: i });
    });
    expect(artTabOf('speed')).toBe('experiment');
    // Speed lives only in Experiment.
    for (const tab of ['stars', 'geometry', 'tunnels', 'oils'] as const) {
      const others = featuredFor(tab).flatMap((i) => ('name' in i ? [i.name] : []));
      for (const n of SPEED) expect(others).not.toContain(n);
    }
  });

  it('lists the five Magma Cores right after the Mandalas, one Magma mode, the Method slider picking each', () => {
    const exp = featuredFor('experiment');
    const names = exp.flatMap((i) => ('name' in i ? [i.name] : []));
    expect(names.slice(MANDALA.length, MANDALA.length + MAGMA.length)).toEqual(MAGMA);
    // After the Mandala header and its five pieces.
    expect(exp[MANDALA.length + 1]).toEqual({ header: 'Magma' });
    expect(exp[MANDALA.length + 2]).toMatchObject({ name: 'Boiling Magma' });
    MAGMA.forEach((n, i) => {
      expect(PRESETS[n]).toMatchObject({ mode: 'magma', particles: i, stars: 0 });
    });
    expect(artTabOf('magma')).toBe('experiment');
    for (const tab of ['stars', 'geometry', 'tunnels', 'oils'] as const) {
      const others = featuredFor(tab).flatMap((i) => ('name' in i ? [i.name] : []));
      for (const n of MAGMA) expect(others).not.toContain(n);
    }
  });

  it('keeps weaker depth presets at the bottom of the good list and removes Volcano', () => {
    const names = featuredNames();

    expect(names).not.toContain('Volcano');
    expect(names.indexOf('Embrace')).toBeGreaterThan(names.indexOf('Entropy 3D'));
    expect(names.indexOf('Dot Tunnel')).toBeGreaterThan(names.indexOf('Entropy 3D'));
  });

  it('lists the unfinished Star Sand Lines last, under Work in Progress, not in Good Ones', () => {
    const names = featuredNames();
    const inProgress = FEATURED_PRESETS.findIndex(
      (item) => 'header' in item && item.header === 'Work in Progress',
    );
    const starSand = FEATURED_PRESETS.findIndex(
      (item) => 'name' in item && item.name === 'Star Sand Lines',
    );

    expect(names.filter((name) => name === 'Star Sand Lines')).toHaveLength(1);
    // Last of the Stars tab; only Experiment's lower-quality shelf comes after it.
    expect(featuredFor('stars').at(-1)).toEqual({ name: 'Star Sand Lines', tag: 'FLOW' });
    expect(starSand).toBeGreaterThan(inProgress);
  });

  it("puts the unclean new tests (Sauron's Eye and the 13 Oct batch) under Work in Progress, once each", () => {
    const names = featuredNames();
    const wip = FEATURED_PRESETS.findIndex(
      (item) => 'header' in item && item.header === 'Work in Progress',
    );
    for (const n of [
      "Sauron's Eye",
      'One Flame',
      'Sacred Figures',
      'Sacred Dancers',
      'Murmuration',
      'Fish School',
      'Flow Masks',
    ]) {
      expect(
        names.filter((x) => x === n),
        n,
      ).toHaveLength(1);
      expect(
        FEATURED_PRESETS.findIndex((item) => 'name' in item && item.name === n),
        n,
      ).toBeGreaterThan(wip);
    }
    // The stars tab shows the header above them.
    expect(
      featuredFor('stars').some((item) => 'header' in item && item.header === 'Work in Progress'),
    ).toBe(true);
    expect(names).toContain('Music Liquid Chaos');
    expect(names.indexOf('Music Liquid Chaos')).toBeLessThan(names.indexOf("Sauron's Eye"));
  });

  it('keeps Swirl Dot Tunnel bright enough for the good list', () => {
    expect(PRESETS['Swirl Dot Tunnel'].preset).toBe('Golden Source');
    expect(PRESETS['Swirl Dot Tunnel'].glow).toBeGreaterThanOrEqual(8);
    expect(PRESETS['Swirl Dot Tunnel'].luminous).toBeGreaterThanOrEqual(4);
  });

  it('keeps Atomic Explosion calm — fine points, not big blown-out dots', () => {
    expect(PRESETS['Atomic Explosion'].preset).toBe('Golden Source');
    // Toned down to match the other presets' light (was glow 8.2 / luminous 4.2).
    expect(PRESETS['Atomic Explosion'].glow).toBeLessThanOrEqual(6);
    expect(PRESETS['Atomic Explosion'].luminous).toBeLessThanOrEqual(3.2);
  });

  it('groups the math tunnels and the oils into their own categories', () => {
    const section = (header: string) => {
      const start = FEATURED_PRESETS.findIndex((i) => 'header' in i && i.header === header);
      const rest = FEATURED_PRESETS.slice(start + 1);
      const end = rest.findIndex((i) => 'header' in i);
      return rest
        .slice(0, end === -1 ? undefined : end)
        .flatMap((i) => ('name' in i ? [i.name] : []));
    };
    const tunnels = section('Tunnels');
    const oils = section('Oils');
    expect(tunnels).toContain('Golden Zoom');
    expect(tunnels).toContain('Shader Tunnel');
    expect(oils).toEqual(
      expect.arrayContaining(['Oil Warp', 'Two Oil Projector', 'Lava Lamp', 'Rorschach Oils']),
    );
    expect(oils.some((n) => tunnels.includes(n))).toBe(false);
    for (const name of [...tunnels, ...oils]) expect(PRESETS[name], name).toBeDefined();
  });

  it('Rorschach Oils is a two-mirror inkblot, Mirror Oils a kaleidoscope', () => {
    expect(PRESETS['Rorschach Oils'].mode).toBe('rorschach');
    expect(PRESETS['Rorschach Oils'].symmetry).toBe(2);
    expect(PRESETS['Mirror Oils'].symmetry).toBeGreaterThan(2);
  });

  it('Trip Number 1 Flow sits next to Trip Number 1 and drops the sliced shapes', () => {
    const names = featuredNames();
    expect(names.indexOf('Trip Number 1 Flow')).toBe(names.indexOf('Trip Number 1') + 1);
    expect(PRESETS['Trip Number 1 Flow'].mode).toBe('tripnumber1flow');
    // 6 = petals sliced into sectors, 7 = stacked ring slices.
    expect(TRIP1_FLOW_SHAPES).not.toContain(6);
    expect(TRIP1_FLOW_SHAPES).not.toContain(7);
    expect(TRIP1_FLOW_SHAPES).toHaveLength(8);
  });

  it('keeps Magnetic Sands and Waves as their own categories', () => {
    const names = (header: string) => {
      const start = FEATURED_PRESETS.findIndex((i) => 'header' in i && i.header === header);
      const rest = FEATURED_PRESETS.slice(start + 1);
      const end = rest.findIndex((i) => 'header' in i);
      return rest
        .slice(0, end === -1 ? undefined : end)
        .flatMap((i) => ('name' in i ? [i.name] : []));
    };
    expect(names('Magnetic Sands')).toEqual([
      'Cymatic Sands 1',
      'Cymatic Sands 2',
      'Cymatic Sands 3',
      'Cymatic Sands 4',
    ]);
    expect(names('Waves')).toEqual(['Rolling Wave', 'Fractal Wave']);
    expect(PRESETS['Rolling Wave'].mode).toBe('rollingwave');
    expect(PRESETS['Fractal Wave'].mode).toBe('fractalwave');
  });

  it('splits the Art programs into Stars, Geometry, Tunnels, Oils and Experiment', () => {
    expect(ART_TABS.map((t) => t.label)).toEqual([
      'Stars',
      'Geometry',
      'Tunnels',
      'Oils',
      'Experiment',
    ]);
    // The Journey follows the Big Bang, then the Vegetal, Ocean and City chapters and the
    // Hyper-speed city, the Drive game, Riverdust's desert town, then Experiment.
    expect(ART_PILLS.map((p) => p.label)).toEqual([
      'Stars',
      'Geometry',
      'Tunnels',
      'Oils',
      'Big Bang',
      'Journey',
      'Vegetal',
      'Ocean',
      'City',
      'Hyper-speed',
      'Space Race',
      'Riverdust',
      'Experiment',
    ]);
    const tabOf = (name: string) => artTabOf(PRESETS[name].mode);
    expect(tabOf('Magnetic Sand')).toBe('stars');
    expect(tabOf('Trip Number 1')).toBe('stars');
    expect(tabOf('Cymatic Sands 1')).toBe('stars');
    expect(tabOf('Yantra 3D')).toBe('geometry');
    expect(tabOf('Rolling Wave')).toBe('geometry');
    expect(tabOf('Dot Tunnel')).toBe('tunnels');
    expect(tabOf('Golden Zoom')).toBe('tunnels');
    expect(tabOf('Oil Warp')).toBe('oils');
    expect(tabOf('Rorschach Oils')).toBe('oils');
  });

  it('shows every featured preset in exactly one tab, keeping only headers that have presets', () => {
    const all = featuredNames().filter((n) => PRESETS[n]);
    const perTab = ART_TABS.map((t) =>
      featuredFor(t.id).flatMap((i) => ('name' in i ? [i.name] : [])),
    );
    expect(perTab.flat().sort()).toEqual([...all].sort());
    for (const list of perTab) expect(list.length).toBeGreaterThan(0);
    for (const t of ART_TABS) {
      const items = featuredFor(t.id);
      items.forEach((item, k) => {
        if ('header' in item) expect(items[k + 1] && 'name' in items[k + 1]).toBe(true);
      });
    }
  });

  it('puts the Thangka with the oils, each preset with its own design seed', () => {
    for (const name of ['Thangka', 'Thangka Lapis', 'Thangka Crimson']) {
      expect(PRESETS[name].mode).toBe('thangka');
      expect(artTabOf(PRESETS[name].mode)).toBe('oils');
    }
    const seeds = new Set(
      ['Thangka', 'Thangka Lapis', 'Thangka Crimson'].map((n) => PRESETS[n].seed),
    );
    expect(seeds.size).toBe(3);
  });

  it('offers oil palettes of four valid colours each, and the Lava Lamp starts in Lava', () => {
    expect(OIL_PALETTES.length).toBeGreaterThanOrEqual(8);
    for (const p of OIL_PALETTES) {
      expect(p.colors).toHaveLength(4);
      for (const c of p.colors) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
    }
    const lava = OIL_PALETTES.find((p) => p.name === 'Lava');
    expect(PRESETS['Lava Lamp'].oilColors).toEqual(lava?.colors);
  });
});
