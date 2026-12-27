import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GANG, gangster } from '@/components/tower/gang';
import { crocodileJack, idle, JACK_BODY, JACK_POSES } from './jack';

const light = crocodileJack(null, 0.4);
const skin = light.group.children[0] as THREE.SkinnedMesh;

describe('Crocodile Jack', () => {
  it('is light enough for a phone, and whole', () => {
    expect(light.triangles).toBeGreaterThan(30000);
    expect(light.triangles).toBeLessThan(100000);
    for (const name of ['position', 'normal', 'color']) {
      const p = skin.geometry.getAttribute(name);
      for (let i = 0; i < p.count; i += 53)
        expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)), name).toBe(true);
    }
  });

  it('is as big a boss as the Don', () => {
    const don = gangster('don', null, 0.4);
    expect(JACK_BODY.frame.scale).toBe(GANG.don.frame.scale);
    expect(light.bones).toHaveLength(don.bones.length);
    don.dispose();
  });

  it('goes out further ahead at the belly than at the chest', () => {
    const p = skin.geometry.getAttribute('position');
    const bone = skin.geometry.getAttribute('skinIndex');
    const look = skin.geometry.getAttribute('aLook');
    let [belly, chest] = [0, 0];
    for (let i = 0; i < p.count; i++) {
      if (bone.getX(i) !== 1 || look.getX(i) !== 2 || Math.abs(p.getX(i)) > 0.1) continue;
      if (Math.abs(p.getY(i) - 0.08) < 0.05) belly = Math.max(belly, p.getZ(i));
      if (Math.abs(p.getY(i) - 0.42) < 0.05) chest = Math.max(chest, p.getZ(i));
    }
    expect(chest).toBeGreaterThan(0.1);
    expect(belly).toBeGreaterThan(chest + 0.15);
  });

  it('wears gold, scales, fur, flowers and a lit cigar', () => {
    const look = skin.geometry.getAttribute('aLook');
    const worn = new Set(Array.from({ length: look.count }, (_, i) => look.getX(i)));
    for (const kind of [0, 1, 2, 5, 7, 10, 11]) expect(worn.has(kind), `${kind}`).toBe(true);
  });

  it('is made richer for a computer than for a phone, and still not too heavy', () => {
    const cost = [light.triangles, crocodileJack(null, 0.7).triangles];
    expect(cost[0]).toBeLessThan(100_000);
    expect(cost[1]).toBeGreaterThan(cost[0] * 2);
    expect(cost[1]).toBeLessThan(300_000);
  }, 60_000);

  it('stands on the floor in every pose', () => {
    for (const [name, pose] of Object.entries(JACK_POSES)) {
      expect(pose.hands, name).toHaveLength(2);
      for (const f of pose.feet) expect(f.at.y, name).toBeCloseTo(0.05);
    }
  });

  it('breathes, and never lifts his feet for it', () => {
    const [a, b] = [idle(JACK_POSES.toast, 0), idle(JACK_POSES.toast, 1.2)];
    expect(a.chest).not.toEqual(b.chest);
    expect(b.feet).toEqual(JACK_POSES.toast.feet);
    expect(b.hands[0].at.distanceTo(JACK_POSES.toast.hands[0].at)).toBeLessThan(0.03);
  });
});
