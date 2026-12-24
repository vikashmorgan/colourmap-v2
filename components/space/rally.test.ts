import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { IDLE_PAD } from '@/lib/art/space';
import { newRally, stepRally } from '@/lib/art/space-rally';
import { GATES } from '@/lib/art/space-rally-land';
import { DUST, RallyView } from './rally';

const find = (v: RallyView, key: string) => {
  const out: THREE.Object3D[] = [];
  v.group.traverse((o) => {
    if (o.userData[key] !== undefined) out.push(o);
  });
  return out;
};
const dustOf = (v: RallyView) => find(v, 'dust')[0] as THREE.Points;
const puffs = (v: RallyView) => {
  const a = dustOf(v).geometry.getAttribute('aLook');
  let n = 0;
  for (let i = 0; i < a.count; i++) if (a.getX(i) > -1) n++;
  return n;
};

describe('the rally in the scene', () => {
  const v = new RallyView();

  it('stands two flags at every gate and parks three cars on the grid', () => {
    expect(find(v, 'flags')[0].userData.flags).toBe(GATES.length * 2);
    expect(find(v, 'car')).toHaveLength(3);
    expect(v.yourFlag.visible).toBe(false);
    for (const t of find(v, 'tracks')) expect(t.visible).toBe(false);
  });

  it('flies your flag, and throws dust once you all go', () => {
    const r = newRally();
    v.update(r, 0, 0.03, 800);
    expect(v.yourFlag.visible).toBe(true);
    expect(puffs(v)).toBe(0);
    for (let t = 0; t < 6; t += 0.03) {
      stepRally(r, IDLE_PAD, 0.03);
      v.update(r, t, 0.03, 800);
    }
    expect(puffs(v)).toBeGreaterThan(40);
    const rust = r.racers.find((c) => c.id === 'rust');
    const cars = find(v, 'car').map((c) => (c.parent === v.group ? c : (c.parent ?? c)));
    expect(cars.some((c) => Math.abs(c.position.x - (rust?.pos[0] ?? 0)) < 0.01)).toBe(true);
  });

  it('puts it all back on the grid when you leave', () => {
    v.update(null, 7, 0.03, 800);
    expect(v.yourFlag.visible).toBe(false);
    expect(puffs(v)).toBe(0);
  });

  it('is lighter on a phone', () => {
    const phone = new RallyView(true);
    expect(dustOf(phone).userData.dust).toBe(DUST.phone);
    expect(DUST.phone).toBeLessThan(DUST.desk);
    expect(find(phone, 'stones')[0].userData.stones).toBeLessThan(
      find(v, 'stones')[0].userData.stones,
    );
  });
});
