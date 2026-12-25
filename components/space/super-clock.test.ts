import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CLOCK_RINGS } from '@/lib/art/super-clock';
import {
  type ClockCut,
  MARS_CLOCK_DIR,
  marsClock,
  SPACE_CLOCK_DIR,
  spaceClock,
  superClock,
} from './super-clock';

type Ring = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
const NOON = 3600 * 490000;
const camera = () => {
  const c = new THREE.PerspectiveCamera();
  c.position.set(0, 0, 5);
  c.updateMatrixWorld();
  return c;
};
const part = (g: THREE.Group, name: string) => g.getObjectByName(name) as Ring;

/** The nearest and farthest a ring's corners come to the middle. */
function reach(m: Ring): [number, number] {
  const p = m.geometry.attributes.position;
  let [near, far] = [9, 0];
  for (let i = 0; i < p.count; i++) {
    const d = Math.hypot(p.getX(i), p.getY(i), p.getZ(i));
    near = Math.min(near, d);
    far = Math.max(far, d);
  }
  return [near, far];
}

describe('the super clock', () => {
  it.each<ClockCut>(['clock', 'planet'])('hangs seven rings that never touch (%s)', (cut) => {
    const { group } = superClock({ cut, coarse: true });
    const all = CLOCK_RINGS.map((r) => reach(part(group, r.id)));
    expect(all[6][1]).toBeLessThan(1.06);
    for (let i = 1; i < 7; i++) {
      // An axle reaches just to the ring that holds it; nothing on that ring comes in to meet it
      // but its own towers and trees, which keep clear of the axles.
      expect(all[i - 1][1]).toBeLessThanOrEqual(
        CLOCK_RINGS[i].r - CLOCK_RINGS[i].thick / 2 + 0.002,
      );
      expect(all[i][0]).toBeGreaterThan(CLOCK_RINGS[i - 1].r + CLOCK_RINGS[i - 1].thick / 2);
    }
  });

  it('lays them flat on the hour and shows the beam only then', () => {
    const clock = superClock({ coarse: true });
    const flat = () =>
      CLOCK_RINGS.every((r) => Math.abs(part(clock.group, r.id).quaternion.w) > 0.99999);
    clock.update(NOON, camera());
    expect(flat()).toBe(true);
    expect(part(clock.group, 'beam').visible).toBe(true);
    clock.update(NOON + 1000, camera());
    expect(flat()).toBe(false);
    expect(part(clock.group, 'beam').visible).toBe(false);
  });

  it('draws its light from outside, and from inside once you are in it', () => {
    const clock = superClock({ coarse: true });
    const c = camera();
    clock.update(NOON, c);
    expect(part(clock.group, 'light').material.side).toBe(THREE.FrontSide);
    c.position.set(0, 0, 0.6);
    c.updateMatrixWorld();
    clock.update(NOON, c);
    expect(part(clock.group, 'light').material.side).toBe(THREE.BackSide);
  });

  it('takes the sun from any side, and dims with it', () => {
    const clock = superClock({ coarse: true, sunPower: 2 });
    const u = part(clock.group, 'planet').material.uniforms;
    const before = u.uSunCol.value.r;
    clock.sunlight(new THREE.Vector3(0, 1, 0), 0.5);
    clock.update(NOON, camera());
    expect(u.uSunCol.value.r).toBeCloseTo(before / 2, 6);
    expect(u.uSunC.value.y).toBeCloseTo(1, 6);
  });

  it('has all seven rings edged in gold, never in dark iron', () => {
    const { group } = superClock({ cut: 'planet', coarse: true });
    for (const r of CLOCK_RINGS) {
      const own = part(group, r.id).geometry.attributes.aOwn;
      const edge = new Set<number>();
      for (let i = 0; i < own.count; i++)
        if (own.getZ(i) === 2 && Math.abs(own.getY(i)) > 0.99) edge.add(own.getW(i));
      expect([...edge], r.id).toEqual([1]);
    }
  });

  it('is lighter for a phone', () => {
    const size = (coarse: boolean) => {
      const { group } = superClock({ coarse });
      return CLOCK_RINGS.reduce((n, r) => n + (part(group, r.id).geometry.index?.count ?? 0), 0);
    };
    expect(size(true)).toBeLessThan(size(false) / 3);
  });

  it.each([
    ['space', spaceClock, SPACE_CLOCK_DIR],
    ['mars', marsClock, MARS_CLOCK_DIR],
  ] as const)('stays out of reach in the sky (%s)', (_, make, dir) => {
    const clock = make(true);
    const c = camera();
    c.position.set(900, -200, 1500);
    c.updateMatrixWorld();
    clock.follow(NOON, c);
    const off = clock.group.position.clone().sub(c.position);
    expect(off.clone().normalize().dot(dir)).toBeCloseTo(1, 6);
    expect(off.length()).toBeGreaterThan(clock.group.scale.x * 3);
    clock.dispose();
  });
});
