import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { MONKS, PRAYER_PLACES } from '@/lib/art/monks';
import { TownMap } from '@/lib/art/town-walk';
import { candlelight, MonksOut } from './monks-out';

vi.setConfig({ testTimeout: 60_000 });

const away = new THREE.Vector3(0, 40, 0);
const [group, lone] = PRAYER_PLACES;

describe('the monks out in the Rebel town', () => {
  const to = new THREE.Group();
  const phone = new MonksOut((x) => x / 100, 1.2, true);
  beforeAll(() => {
    for (let i = 0; i < MonksOut.count; i++) phone.build(i, null, (v) => v, to);
  }, 120_000);
  afterAll(() => phone.dispose());
  const full = () => phone.near.map((v) => v.group.visible);
  const small = () => phone.far.map((m) => m.visible);

  it('are small shapes from far off, and on a phone at most two in full', () => {
    phone.draw(1, [-130, 0], away);
    expect(full()).toEqual([false, false, false, false]);
    expect(small()).toEqual([true, true, true, true]);
    phone.draw(1, [group.x, group.z - 6], away);
    expect(full().filter(Boolean)).toHaveLength(2);
    // Whoever is drawn in full is not drawn small as well.
    small().forEach((s, i) => {
      expect(s).toBe(!full()[i]);
    });
  });

  it('sit on their plates, on the sand as it lies there', () => {
    phone.near.forEach(({ group: g }, i) => {
      const { x, z } = MONKS[i];
      expect(g.position.toArray()).toEqual([x, x / 100 + 0.1, z]);
      expect(phone.far[i].position).toEqual(g.position);
    });
  });

  it('never sit between you and the camera', () => {
    phone.draw(1, [lone.x, lone.z + 4], new THREE.Vector3(lone.x, 2, lone.z + 1));
    expect(full()[3]).toBe(false);
    expect(small()[3]).toBe(false);
  });

  it('are walked round', () => {
    const map = new TownMap(200, () => 0);
    expect(map.free(lone.x, lone.z)).toBe(true);
    MonksOut.stand(map);
    for (const { x, z } of MONKS) expect(map.free(x, z)).toBe(false);
    expect(map.free(lone.x, lone.z + 4)).toBe(true);
  });
});

describe('the light of their candles', () => {
  it('comes from before the nearest place', () => {
    const { far, at } = candlelight([lone.x + 5, lone.z]);
    expect(far).toBeCloseTo(5);
    expect(Math.hypot(at[0] - lone.x, at[2] - lone.z)).toBeLessThan(5);
    const ahead = (at[0] - lone.x) * Math.sin(lone.yaw) + (at[2] - lone.z) * Math.cos(lone.yaw);
    expect(ahead).toBeGreaterThan(3);
    expect(candlelight([group.x, group.z]).far).toBe(0);
  });
});
