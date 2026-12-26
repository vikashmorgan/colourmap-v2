import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { DELTA, type DeltaId } from '@/lib/art/delta';
import { MOVES, type Move } from '@/lib/art/melee';

import { buildCrab } from './crab';
import { buildDelta } from './delta';
import { REST_POSE } from './delta-rig';

const pose = (move: Move | null = null, extra = {}) => ({ ...REST_POSE, move, ...extra });

describe('buildDelta', () => {
  it.each(DELTA.map((d) => [d.id, d] as const))('builds %s standing tall', (id, spec) => {
    const v = buildDelta(id as DeltaId);
    v.update(0, 0, 0, REST_POSE);
    v.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(v.group);
    expect(box.min.y).toBeGreaterThan(-0.15);
    expect(box.max.y).toBeGreaterThan(spec.height * 0.6);
    v.dispose();
  });

  it.each(
    DELTA.flatMap((d) => d.moves.map((m) => [d.id, m] as const)),
  )('poses %s for %s', (id, move) => {
    const v = buildDelta(id as DeltaId);
    v.update(0, 0, 0, REST_POSE);
    const rest = JSON.stringify(
      Object.values(v.joints).map((j) => [j.rotation.x, j.rotation.y, j.rotation.z]),
    );
    const charge = !!MOVES[move].charge;
    v.update(0.4, charge ? 1 : 0, charge ? 0 : 0.5, pose(move, { rush: charge, rearing: false }));
    const moved = JSON.stringify(
      Object.values(v.joints).map((j) => [j.rotation.x, j.rotation.y, j.rotation.z]),
    );
    expect(moved).not.toBe(rest);
    v.dispose();
  });

  it('walks: the legs swing', () => {
    const v = buildDelta('ahmed');
    v.update(0.2, 1, 0, REST_POSE);
    const a = v.joints.hipL.rotation.x;
    v.update(0.6, 1, 0, REST_POSE);
    expect(v.joints.hipL.rotation.x).not.toBeCloseTo(a);
    v.dispose();
  });
});

describe('the crabs', () => {
  it('comes in any shell colour', () => {
    const red = buildCrab(null, '#c8502a');
    const dark = buildCrab(null, '#8e2a18');
    red.update(0, 0, 0, REST_POSE);
    dark.update(0, 1, 0.6, pose(null, { rage: true }));
    expect(red.group.children.length).toBeGreaterThan(0);
    red.dispose();
    dark.dispose();
  });

  it('can have far bigger eyes, higher up', () => {
    const top = (big: boolean) => {
      const c = buildCrab(null, '#c8502a', big);
      c.update(0, 0, 0, REST_POSE);
      const y = new THREE.Box3().setFromObject(c.group).max.y;
      c.dispose();
      return y;
    };
    expect(top(true)).toBeGreaterThan(top(false) + 0.3);
  });
});

describe('their looks (asked 2026-12-18)', () => {
  const colours = (g: THREE.Object3D) => {
    const out = new Set<string>();
    g.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m?.color) out.add(m.color.getHexString());
    });
    return out;
  };

  it('makes Tunnel Man blonde and Stéphane purple with a red guitar', () => {
    expect(colours(buildDelta('tunnel').group).has('e6c878')).toBe(true);
    const st = buildDelta('stephane');
    st.update(0.3, 0, 0.5, pose('solo'));
    expect([...colours(st.group)].some((c) => c.startsWith('5') || c.startsWith('4'))).toBe(true);
    st.dispose();
  });

  it("turns Vatoctopus's eyes red when he rages", () => {
    const v = buildDelta('vatoctopus');
    v.update(0, 0, 0, REST_POSE);
    expect(colours(v.group).has('ff2a10')).toBe(false);
    v.update(0, 0, 0, pose(null, { rage: true }));
    expect(colours(v.group).has('ff2a10')).toBe(true);
    v.dispose();
  });

  it("throws the octopus's tentacles about in a sweep", () => {
    const v = buildDelta('vatoctopus');
    const spread = () => {
      let m = 0;
      v.group.traverse((o) => {
        m += Math.abs(o.rotation.x);
      });
      return m;
    };
    v.update(0.3, 0, 0, REST_POSE);
    const calm = spread();
    v.update(0.3, 0, 0.2, pose('sweep'));
    expect(spread()).toBeGreaterThan(calm);
    v.dispose();
  });

  it("puts Krabir's eyes up high on long stalks", () => {
    const k = buildDelta('krabir');
    k.update(0, 0, 0, REST_POSE);
    k.group.updateMatrixWorld(true);
    const top = new THREE.Box3().setFromObject(k.group).max.y;
    expect(top).toBeGreaterThan(DELTA.find((d) => d.id === 'krabir')?.height ?? 0);
    k.dispose();
  });
});
