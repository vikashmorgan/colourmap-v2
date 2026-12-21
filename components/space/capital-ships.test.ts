import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fireById } from '@/lib/art/drive-design';
import { HULL_HALF, RAIDER_HALF } from '@/lib/art/space';
import { CRUISER_HALF } from '@/lib/art/space-mission';
import { TRENCH, TRENCH_GUNS } from '@/lib/art/space-trench';
import {
  carrier,
  cruiser,
  dreadnought,
  EMBLEM_STAR,
  neonEmblem,
  ORBIT_METAL,
  orbitPulse,
  plume,
  rebelEmblem,
  SIDE_FIRE,
  skullDecal,
} from './capital-ships';

const size = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());

const flames = (g: THREE.Object3D) => {
  const out: THREE.ShaderMaterial[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial) out.push(o.material);
  });
  return out;
};

const skulls = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o.userData.skull) n++;
  });
  return n;
};

describe('the Drive flame on big engines', () => {
  it('burns longer and hotter as asked', () => {
    const p = plume(fireById(SIDE_FIRE.raider), 10, 1);
    expect(p.group.scale.x).toBe(10);
    const [outer] = flames(p.group);
    p.update(1, 2, 1);
    const short = outer.uniforms.uLenK.value;
    p.update(2, 5, 1.5);
    expect(outer.uniforms.uLenK.value).toBeGreaterThan(short);
    expect(outer.uniforms.uPower.value).toBe(1.5);
    expect(outer.uniforms.uTime.value).toBe(2);
  });

  it('gives your side the warm red fire and the pirates the white-hot one', () => {
    expect(SIDE_FIRE.ember).toBe('blaze');
    expect(SIDE_FIRE.raider).toBe('whiteHot');
  });
});

describe('the pirate skull', () => {
  it('lies flat, facing up, about the size asked', () => {
    const s = skullDecal(10);
    const box = size(s);
    expect(s.userData.skull).toBe(true);
    expect(box.y).toBeLessThan(0.5);
    expect(box.x).toBeGreaterThan(9);
    expect(box.z).toBeGreaterThan(8);
  });
});

describe('the capital ships', () => {
  it('builds the pirate dreadnought to its rule size, winged, with a skull and many engines', () => {
    const d = dreadnought(null);
    const box = size(d.group);
    expect(box.z).toBeGreaterThan(RAIDER_HALF * 1.8);
    expect(box.z).toBeLessThan(RAIDER_HALF * 2.4);
    // The wings reach far out to each side.
    expect(box.x).toBeGreaterThan(RAIDER_HALF);
    expect(skulls(d.group)).toBe(1);
    expect(flames(d.group).length).toBeGreaterThanOrEqual(16);
    d.update(1.5);
  });

  it('builds an escort cruiser with its own skull', () => {
    const c = cruiser(null);
    expect(size(c.group).z).toBeGreaterThan(CRUISER_HALF * 1.6);
    let projector = 0;
    c.group.traverse((o) => {
      if (o.userData.projector) projector++;
    });
    expect(projector).toBe(1);
    expect(skulls(c.group)).toBe(1);
    c.update(1);
  });

  it('builds your carrier as the Wing carrier or the Ark, both about your hull size', () => {
    for (const id of ['wing', 'ark'] as const) {
      const v = carrier(id, null);
      const box = size(v.group);
      expect(box.z).toBeGreaterThan(HULL_HALF * 1.6);
      expect(box.z).toBeLessThan(HULL_HALF * 2.6);
      expect(flames(v.group).length).toBeGreaterThan(0);
      expect(skulls(v.group)).toBe(0);
      v.update(1);
    }
    expect(size(carrier('wing', null).group).x).not.toBe(size(carrier('ark', null).group).x);
  });

  it('builds the white Halo carrier, about your hull size, with the Rebel emblem', () => {
    const v = carrier('halo', null);
    const box = size(v.group);
    expect(box.z).toBeGreaterThan(HULL_HALF * 1.4);
    expect(box.z).toBeLessThan(HULL_HALF * 2.8);
    expect(skulls(v.group)).toBe(0);
    let emblems = 0;
    v.group.traverse((o) => {
      if (o.userData.emblem) emblems++;
    });
    expect(emblems).toBeGreaterThan(0);
    v.update(1);
  });

  it('puts our own emblem on the deck of the Wing carrier and the Ark', () => {
    for (const id of ['wing', 'ark'] as const) {
      let emblems = 0;
      carrier(id, null).group.traverse((o) => {
        if (o.userData.emblem) emblems++;
      });
      expect(emblems).toBe(1);
    }
  });

  it('builds the white Ring-drive carrier: stacked lit decks, swoops and a ring engine', () => {
    const v = carrier('ring', null);
    const box = size(v.group);
    expect(box.z).toBeGreaterThan(HULL_HALF * 1.6);
    expect(box.z).toBeLessThan(HULL_HALF * 2.8);
    // Taller than wide: the swoops rise over and under the stack.
    expect(box.y).toBeGreaterThan(HULL_HALF * 0.7);
    expect(skulls(v.group)).toBe(0);
    let windows = 0;
    let swoops = 0;
    let rings = 0;
    let neon = 0;
    v.group.traverse((o) => {
      if (o.userData.windows) windows += o.userData.windows;
      if (o.userData.swoop) swoops++;
      if (o.userData.ringEngine) rings++;
      if (o.userData.neonEmblem) neon++;
    });
    expect(windows).toBeGreaterThan(200);
    expect(swoops).toBe(2);
    expect(rings).toBe(1);
    expect(neon).toBe(4);
    // Wings either side, reaching well out past the stack.
    let wings = 0;
    v.group.traverse((o) => {
      if (o.userData.wing) wings++;
    });
    expect(wings).toBe(2);
    expect(box.x).toBeGreaterThan(HULL_HALF * 1.1);
    expect(flames(v.group).length).toBeGreaterThan(0);
    // The ring engine sits at the stern.
    let ringZ = 0;
    v.group.traverse((o) => {
      if (o.userData.ringEngine) ringZ = o.position.z;
    });
    expect(ringZ).toBeLessThan(-HULL_HALF * 0.8);
    v.update(1);
  });

  it('builds the Orbit ship: the emblem grown into a great winged ring', () => {
    const v = carrier('orbit', null);
    const box = size(v.group);
    // Wide and tall, a ring across your path, with wings reaching past it.
    expect(box.x).toBeGreaterThan(HULL_HALF * 2.4);
    expect(box.y).toBeGreaterThan(HULL_HALF * 1.2);
    const found: Record<string, number> = {};
    v.group.traverse((o) => {
      for (const key of ['orbitRing', 'sun', 'band', 'wing', 'fin', 'windows'])
        if (o.userData[key]) found[key] = (found[key] ?? 0) + 1;
    });
    expect(found).toMatchObject({ orbitRing: 1, sun: 1, band: 1, wing: 2, fin: 2, windows: 1 });
    // His play-test: deep dark metal, no cross of spokes and no engines.
    let ring: THREE.Mesh | null = null;
    v.group.traverse((o) => {
      if (o.userData.orbitRing) ring = o as THREE.Mesh;
    });
    const metal = (ring as unknown as THREE.Mesh).material as THREE.MeshStandardMaterial;
    expect(metal.color.getHex()).toBe(new THREE.Color(ORBIT_METAL.hull).getHex());
    expect(metal.metalness).toBeGreaterThan(0.8);
    expect(flames(v.group)).toHaveLength(0);
    expect(skulls(v.group)).toBe(0);
    v.update(2);
  });

  it("beats the Orbit core warm and slow, its circle lights in the core's gold with it", () => {
    const v = carrier('orbit', null);
    let sun: THREE.Mesh | null = null;
    let windows: THREE.InstancedMesh | null = null;
    v.group.traverse((o) => {
      if (o.userData.sun) sun = o as THREE.Mesh;
      if (o.userData.windows) windows = o as THREE.InstancedMesh;
    });
    const core = (sun as unknown as THREE.Mesh).material as THREE.MeshBasicMaterial;
    const lamp = (windows as unknown as THREE.InstancedMesh).material as THREE.MeshBasicMaterial;
    expect(lamp.userData.coreLamp).toBe(true);
    // Low and high in the beat.
    const low = (Math.PI * 1.5) / 1.6;
    const high = (Math.PI * 0.5) / 1.6;
    expect(orbitPulse(low)).toBeLessThan(0.01);
    expect(orbitPulse(high)).toBeGreaterThan(0.99);
    v.update(low);
    const dim = {
      core: core.color.r,
      lamp: lamp.color.r,
      scale: (sun as unknown as THREE.Mesh).scale.x,
    };
    v.update(high);
    expect(core.color.r).toBeGreaterThan(dim.core);
    expect(lamp.color.r).toBeGreaterThan(dim.lamp);
    expect((sun as unknown as THREE.Mesh).scale.x).toBeGreaterThan(dim.scale);
    // Warm: more red than blue, gold not white.
    expect(core.color.r).toBeGreaterThan(core.color.b * 2);
    expect(lamp.color.g).toBeLessThan(lamp.color.r);
  });

  it('keeps the emblem star clear of the ring (it never touches the outer line)', () => {
    // The star reaches 0.19 from its middle; the ring's outer edge is at about 1.
    expect(Math.hypot(...EMBLEM_STAR) - 0.19).toBeGreaterThan(1.1);
  });

  it('draws the Rebel emblem in neon, upright and about the size asked', () => {
    const e = neonEmblem(10);
    expect(e.userData.emblem).toBe(true);
    let glow = 0;
    e.traverse((o) => {
      if (o instanceof THREE.Sprite) glow++;
    });
    expect(glow).toBe(1);
    const box = new THREE.Box3();
    e.updateMatrixWorld(true);
    e.traverse((o) => {
      if (o instanceof THREE.Mesh) box.expandByObject(o, true);
    });
    const s = box.getSize(new THREE.Vector3());
    expect(s.x).toBeGreaterThan(8);
    expect(s.x).toBeLessThan(16);
    expect(s.z).toBeLessThan(2);
  });

  it('draws the Rebel emblem flat, about the size asked', () => {
    const e = rebelEmblem(20);
    const box = size(e);
    expect(box.x).toBeGreaterThan(14);
    expect(box.x).toBeLessThan(30);
    expect(box.y).toBeLessThan(2);
  });
});

describe('the dreadnought’s trench', () => {
  it('cuts a walled channel down its spine with a lamp line, wall guns, vents and a deck kit', () => {
    const v = dreadnought(null);
    const tagged = (key: string) => {
      const out: THREE.Object3D[] = [];
      v.group.traverse((o) => {
        if (o.userData[key] !== undefined) out.push(o);
      });
      return out;
    };
    expect(tagged('trench').filter((o) => o.userData.trench === 'wall')).toHaveLength(2);
    expect(tagged('trenchLamp').length).toBeGreaterThan(20);
    expect(tagged('trenchGun')).toHaveLength(TRENCH_GUNS);
    expect(tagged('vent')).toHaveLength(1);
    expect(tagged('greebles')).toHaveLength(1);
    // The channel between the walls stays clear: nothing of the ship stands in it.
    const H = RAIDER_HALF;
    const box = new THREE.Box3();
    const inner = new THREE.Box3(
      new THREE.Vector3(-TRENCH.half * H + 4, TRENCH.floor * H + 1, TRENCH.z1 * H + 30),
      new THREE.Vector3(TRENCH.half * H - 4, TRENCH.top * H, TRENCH.z0 * H),
    );
    for (const c of v.group.children) {
      if (!(c instanceof THREE.Mesh) || c.userData.trenchLamp || c.userData.trench) continue;
      if (c.geometry.type !== 'BoxGeometry') continue;
      box.setFromObject(c);
      expect(box.intersectsBox(inner)).toBe(false);
    }
  });
});
