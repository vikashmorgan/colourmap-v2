import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Fighter, fighter } from '@/lib/art/blade-duel';
import { type AlienKind, buildAlien } from './alien';

const DT = 1 / 60;
const finite = (g: THREE.Object3D) => {
  let ok = true;
  g.traverse((o) => {
    if (![...o.position.toArray(), ...o.quaternion.toArray()].every(Number.isFinite)) ok = false;
  });
  return ok;
};
const box = (g: THREE.Object3D) => {
  g.updateMatrixWorld(true);
  const b = new THREE.Box3();
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) b.expandByObject(o);
  });
  return b;
};
function stand(kind: AlienKind, o: Partial<Fighter> = {}, secs = 0.5) {
  const v = buildAlien(kind);
  const f = { ...fighter(1, kind, [2, -3], 0), act: 'free' as const, ...o };
  for (let t = 0; t < secs; t += DT) v.update(t, f, DT);
  return { v, f };
}

describe('the aliens', () => {
  it.each(['mason', 'warden', 'queen'] as const)('stands the %s on its feet', (kind) => {
    const { v } = stand(kind);
    const b = box(v.group);
    expect(v.kind).toBe(kind);
    expect(b.min.y).toBeGreaterThan(-0.35);
    expect(b.min.y).toBeLessThan(0.2);
    expect(finite(v.group)).toBe(true);
    v.dispose();
  });

  it('comes in three sizes', () => {
    const high = (['mason', 'warden', 'queen'] as const).map((k) => box(stand(k).v.group).max.y);
    expect(high[1]).toBeGreaterThan(high[0]);
    expect(high[2]).toBeGreaterThan(high[1]);
  });

  it.each([
    'leap',
    'snap',
    'push',
    'guard',
    'open',
    'reel',
    'build',
    'drop',
  ] as const)('holds together through %s', (act) => {
    const v = buildAlien('warden');
    const f = fighter(1, 'warden', [0, 0], 1);
    for (let t = 0; t < 1.2; t += DT) {
      v.update(t, { ...f, act, t, vel: [Math.sin(t) * 5, 4], y: act === 'leap' ? t : 0 }, DT);
      expect(finite(v.group)).toBe(true);
    }
  });

  it('plants its feet: while it runs, most of them stay put from one moment to the next', () => {
    const v = buildAlien('mason');
    const f = fighter(1, 'mason', [0, 0], 0);
    const tips = () => {
      v.group.updateMatrixWorld(true);
      const out: THREE.Vector3[] = [];
      v.group.traverse((o) => {
        if (o.name === 'shin') out.push(o.localToWorld(new THREE.Vector3(0, 1, 0)));
      });
      return out;
    };
    let still = 0;
    let all = 0;
    let was: THREE.Vector3[] = [];
    for (let i = 0; i < 90; i++) {
      v.update(i * DT, { ...f, act: 'free', pos: [0, i * DT * 5], vel: [0, 5] }, DT);
      const now = tips();
      if (i > 20)
        now.forEach((p, k) => {
          all++;
          if (p.distanceTo(was[k]) < 0.02) still++;
        });
      was = now;
    }
    expect(all).toBeGreaterThan(0);
    expect(still / all).toBeGreaterThan(0.3);
  });

  it('can hold on to something that is not the ground', () => {
    const v = buildAlien('mason');
    for (const [rear, bite, tucked] of [
      [0, 0, 1],
      [1, 0, 0],
      [0, 1, 0],
    ]) {
      v.cling(1, rear, bite, tucked);
      expect(finite(v.group)).toBe(true);
    }
  });
});
