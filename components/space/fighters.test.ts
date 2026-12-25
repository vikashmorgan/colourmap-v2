import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HULL_MATERIAL } from '@/components/drive/vehicles';
import { EMBER_KINDS } from '@/lib/art/space';
import { DEFAULT_SHIP_LOOK } from '@/lib/art/space-paint';
import {
  BIG_SPUTNIK_WINGS,
  buildFighter,
  CRUISE_POSE,
  FRAME_OF,
  PIRATE_LIVERIES,
  REAVER_NEON,
  SPUTNIK_SCALE,
  WING_CLOSED,
  WING_OPEN,
  wingAngle,
} from './fighters';

const meshes = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) n++;
  });
  return n;
};

const size = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());

describe('the fighters', () => {
  it('builds every Ember ship on its racing frame, centred, nose along +z', () => {
    for (const kind of EMBER_KINDS) {
      const f = buildFighter(kind, null);
      const box = new THREE.Box3().setFromObject(f.group);
      const c = box.getCenter(new THREE.Vector3());
      expect(Math.abs(c.z)).toBeLessThan(2);
      expect(Math.abs(c.x)).toBeLessThan(0.5);
      expect(meshes(f.group)).toBeGreaterThan(10);
      if (kind !== 'saucer') expect(FRAME_OF[kind]).toBeDefined();
      f.update(1, 1 / 60, 1);
      f.update(2, 1 / 60, 0);
      f.dispose();
    }
  });

  it('gives the winged ships a wider span than the plain racing ships', () => {
    const manta = size(buildFighter('manta', null).group).x;
    expect(size(buildFighter('talon', null).group).x).toBeGreaterThan(manta + 3);
    expect(size(buildFighter('bracket', null).group).x).toBeGreaterThan(manta + 1);
    const cross = size(buildFighter('cross', null).group);
    expect(cross.x).toBeGreaterThan(manta + 3);
    // The X opens up and down too.
    expect(cross.y).toBeGreaterThan(size(buildFighter('manta', null).group).y);
  });

  it('gives each Ember ship two running lights at its widest points that blink', () => {
    const f = buildFighter('talon', null);
    const lights = f.group.children.filter((o) => o.userData.runLight);
    expect(lights).toHaveLength(2);
    const span = new THREE.Box3().setFromObject(f.group);
    expect(Math.max(...lights.map((l) => l.position.x))).toBeCloseTo(span.max.x, 0);
    const seen = new Set<boolean>();
    for (let t = 0; t < 2; t += 0.05) {
      f.update(t, 0.05, 0.5);
      seen.add(lights[0].visible);
    }
    expect(seen.size).toBe(2);
    f.dispose();
  });

  it('flies your own Garage frame when parts are given', () => {
    const dart = buildFighter('manta', null, { frame: 'dart' });
    expect(size(dart.group).z).toBeCloseTo(size(buildFighter('dart', null).group).z, 1);
  });

  it('builds the pirate gunship with four flaming pods on a solid body, no flags, and the Sputnik ball', () => {
    const g = buildFighter('gunship', null);
    const sprites: THREE.Sprite[] = [];
    const flames: THREE.ShaderMaterial[] = [];
    let skulls = 0;
    let body: THREE.Mesh | null = null;
    g.group.traverse((o) => {
      if (o instanceof THREE.Sprite && o.userData.glow) sprites.push(o);
      if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial)
        flames.push(o.material);
      if (o.userData.skull) skulls++;
      if (o instanceof THREE.Mesh && o.userData.loft && !o.userData.stripe && !body) body = o;
    });
    expect(sprites).toHaveLength(4);
    // The Drive game's flame: an outer and an inner cone out of each pod.
    expect(flames).toHaveLength(8);
    expect(skulls).toBe(0);
    // A solid body, not a flat plate: about as deep as half its width.
    const bb = new THREE.Box3()
      .setFromObject(body as unknown as THREE.Object3D)
      .getSize(new THREE.Vector3());
    expect(bb.y).toBeGreaterThan(bb.x * 0.45);
    // An arrow hull: pointed forward, the pods wider than the hull behind it.
    const box = new THREE.Box3().setFromObject(g.group);
    expect(box.max.z).toBeGreaterThan(5);
    expect(box.max.x).toBeGreaterThan(3.5);
    g.update(1, 1 / 60, 0.2);
    const slow = flames[0].uniforms.uLenK.value;
    g.update(1, 1 / 60, 1);
    // Faster flies on a longer flame.
    expect(flames[0].uniforms.uLenK.value).toBeGreaterThan(slow);
    expect(sprites[0].scale.x).toBeGreaterThan(2);
    g.dispose();

    // Dark pirate paint by number: black or dark red, painted stripes, squared pods.
    const names = [0, 1, 2, 3].map((n) => buildFighter('gunship', null, undefined, n).group);
    expect(names.map((x) => x.userData.livery)).toEqual([
      ...PIRATE_LIVERIES.map((l) => l.name),
      PIRATE_LIVERIES[0].name,
    ]);
    let stripes = 0;
    let angular = 0;
    names[1].traverse((o) => {
      if (o.userData.stripe) stripes++;
      if (o.userData.angular) angular++;
    });
    expect(stripes).toBeGreaterThanOrEqual(4);
    expect(angular).toBe(4);
    for (const l of PIRATE_LIVERIES) {
      const c = new THREE.Color(l.hull);
      expect(c.r + c.g + c.b).toBeLessThan(0.5);
    }

    const s = buildFighter('sputnik', null);
    const ball = s.group.children[0];
    s.update(1, 0.5, 0);
    expect(ball.rotation.z).toBeCloseTo(0.4);
    // The antennas sweep back behind the ball.
    expect(new THREE.Box3().setFromObject(s.group).min.z).toBeLessThan(-4);
    s.dispose();
  });
});

describe('the Reaver', () => {
  it('is a solid angular body in plain black, grey metal edges, red neon, no flags', () => {
    const v = buildFighter('reaver', null);
    expect(v.group.userData.reaver).toBe(true);
    let paint = 0;
    let worn = 0;
    let neon = 0;
    let skulls = 0;
    let dents = 0;
    let body: THREE.Mesh | null = null;
    v.group.traverse((o) => {
      if (o.userData.dent) dents++;
      if (o.userData.skull) skulls++;
      if (o instanceof THREE.Mesh) {
        if (o.userData.loft) body = o;
        const m = o.material as THREE.MeshStandardMaterial;
        if (m.userData.paint === 'black') {
          paint++;
          expect(m.map).toBeNull();
          const c = m.color;
          expect(c.r + c.g + c.b).toBeLessThan(0.15);
        }
        if (m.userData.worn) worn++;
        if (o.userData.neon) {
          neon++;
          const c = (m as unknown as THREE.MeshBasicMaterial).color;
          expect(c.r).toBeGreaterThan(c.g * 3);
        }
      }
    });
    expect(paint).toBeGreaterThan(3);
    expect(worn).toBeGreaterThan(8);
    expect(neon).toBeGreaterThanOrEqual(5);
    expect(dents).toBeGreaterThanOrEqual(2);
    expect(skulls).toBe(0);
    const bb = new THREE.Box3()
      .setFromObject(body as unknown as THREE.Object3D)
      .getSize(new THREE.Vector3());
    expect(bb.y).toBeGreaterThan(bb.x * 0.5);
    // Two wings that can break, nose forward.
    v.breakWing();
    let hidden = 0;
    v.group.traverse((o) => {
      if (o.userData.wing && !o.visible) hidden++;
    });
    expect(hidden).toBe(1);
    v.mend();
    const box = new THREE.Box3().setFromObject(v.group);
    expect(box.max.z).toBeGreaterThan(6);
    expect(box.max.x - box.min.x).toBeGreaterThan(10);
    v.update(1, 0.1, 0.5);
    v.dispose();
    expect(new THREE.Color(REAVER_NEON).r).toBeGreaterThan(0.5);
  });
});

describe('the Sputnik drones', () => {
  it('are drawn bigger than their model, so they read at a distance', () => {
    const box = new THREE.Box3().setFromObject(buildFighter('sputnik', null).group);
    // The ball alone is 2.8 across in the model.
    expect(box.max.x - box.min.x).toBeGreaterThanOrEqual(2.8 * SPUTNIK_SCALE - 0.01);
    expect(SPUTNIK_SCALE).toBeGreaterThan(1);
  });
});

describe('the big Sputniks', () => {
  it('are the ball grown big, with ( ) wings, delta wings or none, by number', () => {
    const small = new THREE.Box3().setFromObject(buildFighter('sputnik', null).group);
    const kits = [0, 1, 2, 3].map((n) => buildFighter('bigsputnik', null, undefined, n));
    expect(kits.map((k) => k.group.userData.sputnikWings)).toEqual([
      ...BIG_SPUTNIK_WINGS,
      BIG_SPUTNIK_WINGS[0],
    ]);
    const big = new THREE.Box3().setFromObject(kits[2].group);
    expect(big.max.y - big.min.y).toBeGreaterThan((small.max.y - small.min.y) * 2);
    for (const k of kits.slice(0, 2)) {
      let wings = 0;
      k.group.traverse((o) => {
        if (o.userData.wing) wings++;
      });
      expect(wings).toBe(2);
    }
    // Winged ones fly level; the plain one turns.
    const before = kits[0].group.children[0].rotation.z;
    kits[0].update(1, 0.5, 0);
    expect(kits[0].group.children[0].rotation.z).toBe(before);
    kits[2].update(1, 0.5, 0);
    expect(kits[2].group.children[0].rotation.z).toBeGreaterThan(0);
    for (const k of kits) k.dispose();
  });
});

describe('the Cross’s moving wings and breaking wings', () => {
  const arms = (g: THREE.Object3D) => {
    const out: THREE.Object3D[] = [];
    g.traverse((o) => {
      if (o.userData.xArm) out.push(o);
    });
    return out;
  };

  it('opens the wings in a fight, closes them at cruise, leans them into turns', () => {
    expect(wingAngle(CRUISE_POSE, 1)).toBeCloseTo(WING_CLOSED);
    expect(wingAngle({ turn: 0, fight: 1, boost: false }, 1)).toBeCloseTo(WING_OPEN);
    const right = { turn: 1, fight: 1, boost: false };
    // Turning right: one side folds in, the other spreads.
    expect(wingAngle(right, 1)).not.toBeCloseTo(wingAngle(right, -1));
    expect(Math.min(wingAngle(right, 1), wingAngle(right, -1))).toBeGreaterThanOrEqual(0);
  });

  it('eases the four arms toward the pose, sweeps them and lights fire at the tips on boost', () => {
    const f = buildFighter('cross', null);
    const a = arms(f.group);
    expect(a).toHaveLength(4);
    for (let i = 0; i < 60; i++) f.update(i / 60, 1 / 60, 0.2, CRUISE_POSE);
    expect(Math.abs(a[0].rotation.z)).toBeCloseTo(WING_CLOSED, 2);
    for (let i = 0; i < 60; i++)
      f.update(1 + i / 60, 1 / 60, 1, { turn: 0, fight: 1, boost: true });
    expect(Math.abs(a[0].rotation.z)).toBeCloseTo(WING_OPEN, 2);
    expect(Math.abs(a[0].rotation.y)).toBeGreaterThan(0.2);
    const fire = a[0].children.find((c) => c.userData.tipFire) as THREE.Object3D;
    expect(fire.visible).toBe(true);
    expect(a[0].children.some((c) => c.userData.tipLight)).toBe(true);
    f.update(3, 1 / 60, 0.2, CRUISE_POSE);
    expect(fire.visible).toBe(false);
    f.dispose();
  });

  it('breaks a wing when downed and mends it for the next launch', () => {
    for (const kind of ['cross', 'talon', 'gunship'] as const) {
      const f = buildFighter(kind, null);
      const before = size(f.group);
      f.breakWing();
      let hidden = 0;
      f.group.traverse((o) => {
        if (!o.visible) hidden++;
      });
      expect(hidden).toBeGreaterThan(0);
      f.mend();
      let still = 0;
      f.group.traverse((o) => {
        if ((o.userData.wing || o.userData.angular) && !o.visible) still++;
      });
      expect(still).toBe(0);
      expect(size(f.group).x).toBeCloseTo(before.x);
      f.dispose();
    }
  });
});

describe('the back of your ship', () => {
  const boxOf = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);
  const all = (g: THREE.Object3D, key: string) => {
    const out: THREE.Mesh[] = [];
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (o instanceof THREE.Mesh && o.userData[key] !== undefined) out.push(o);
    });
    return out;
  };

  it('stands two upright fins in the ship’s own colour on every Rebel ship', () => {
    for (const kind of EMBER_KINDS) {
      const g = buildFighter(kind, null, undefined, 0, {
        ...DEFAULT_SHIP_LOOK,
        colour: 'rust',
      }).group;
      const fins = all(g, 'fin');
      expect(fins, kind).toHaveLength(2);
      for (const f of fins) {
        const m = f.material as THREE.MeshStandardMaterial;
        expect(m.color.getHexString(), kind).toBe('85452a');
        const size = boxOf(f).getSize(new THREE.Vector3());
        expect(size.y, kind).toBeGreaterThan(size.x * 3);
      }
    }
  });

  it('leaves only fire behind the reactors, with a hull or without', () => {
    for (const glass of ['black', 'none'] as const)
      for (const kind of EMBER_KINDS) {
        const g = buildFighter(kind, null, undefined, 0, { ...DEFAULT_SHIP_LOOK, glass }).group;
        const flames = all(g, 'lenK');
        const mouth = Math.max(...flames.map((f) => f.getWorldPosition(new THREE.Vector3()).z));
        g.traverse((o) => {
          if (!(o instanceof THREE.Mesh) || o.material.transparent) return;
          if (o.material.name !== HULL_MATERIAL) return;
          expect(boxOf(o).min.z, kind).toBeGreaterThan(mouth - 0.15);
        });
      }
  });

  it('takes the hull and its windows off when you choose No hull, and keeps the wings', () => {
    for (const kind of EMBER_KINDS) {
      const look = { ...DEFAULT_SHIP_LOOK, glass: 'none' as const };
      const whole = buildFighter(kind, null);
      const bare = buildFighter(kind, null, undefined, 0, look);
      expect(all(whole.group, 'canopy').length, kind).toBeGreaterThan(0);
      expect(all(bare.group, 'canopy'), kind).toHaveLength(0);
      expect(bare.half, kind).toBeCloseTo(whole.half, 1);
    }
  });
});
