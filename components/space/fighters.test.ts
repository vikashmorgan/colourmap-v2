import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EMBER_KINDS } from '@/lib/art/space';
import {
  buildFighter,
  CRUISE_POSE,
  FRAME_OF,
  PIRATE_LIVERIES,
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

  it('builds the pirate gunship with four flaming pods and a skull, and the Sputnik ball', () => {
    const g = buildFighter('gunship', null);
    const sprites: THREE.Sprite[] = [];
    const flames: THREE.ShaderMaterial[] = [];
    let skulls = 0;
    g.group.traverse((o) => {
      if (o instanceof THREE.Sprite && o.userData.glow) sprites.push(o);
      if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial)
        flames.push(o.material);
      if (o.userData.skull) skulls++;
    });
    expect(sprites).toHaveLength(4);
    // The Drive game's flame: an outer and an inner cone out of each pod.
    expect(flames).toHaveLength(8);
    expect(skulls).toBe(1);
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
