import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { grown, LEDGES, launchGate, lipOf, mouthOf } from './launch-gate';

const SIZE = { half: 15, height: 22, long: 200 };
const parts = (g: THREE.Object3D) => {
  const out = new Map<string, THREE.Mesh[]>();
  g.traverse((o) => {
    const p = o.userData.gatePart;
    if (p) out.set(p, [...(out.get(p) ?? []), o as THREE.Mesh]);
  });
  return out;
};

describe('the triangle gate', () => {
  it('grows a triangle evenly on both slopes', () => {
    const g = grown(SIZE, 2);
    // The same slope, and two metres from the old one, measured square to it.
    expect(g.height / g.half).toBeCloseTo(SIZE.height / SIZE.half);
    expect((g.half - SIZE.half) * (SIZE.height / Math.hypot(SIZE.half, SIZE.height))).toBeCloseTo(
      2,
    );
  });

  it('steps back in ledges toward a tunnel that runs its whole length', () => {
    const v = launchGate(SIZE, { inside: { floor: 34 } });
    const p = parts(v.group);
    expect(p.get('ledge')).toHaveLength(LEDGES);
    const box = new THREE.Box3().setFromObject(p.get('walls')?.[0] as THREE.Mesh);
    expect([box.min.z, box.max.z]).toEqual([0, SIZE.long]);
    const mouth = new THREE.Box3();
    for (const l of p.get('ledge') ?? []) mouth.expandByObject(l);
    expect(mouth.max.x).toBeCloseTo(mouthOf(SIZE).half);
    expect(mouth.min.z).toBeCloseTo(lipOf(SIZE), 0);
    expect((p.get('frames')?.[0] as THREE.InstancedMesh).count).toBeGreaterThan(5);
  });

  it('adds the wall’s glow, the floor’s mirror and space beyond in the hangar only', () => {
    const inside = parts(launchGate(SIZE, { inside: { floor: 34 } }).group);
    for (const k of ['halo', 'shine', 'sky']) expect(inside.has(k)).toBe(true);
    expect(inside.has('shell')).toBe(false);
    const outside = parts(launchGate(SIZE, { shell: 60 }).group);
    for (const k of ['halo', 'shine', 'sky']) expect(outside.has(k)).toBe(false);
    for (const k of ['shell', 'ribs', 'core']) expect(outside.has(k)).toBe(true);
    // A mouth at each end.
    expect(outside.get('ledge')).toHaveLength(LEDGES * 2);
  });

  it('is filled with light from outside until a ship comes through', () => {
    const v = launchGate(SIZE, { shell: 60 });
    const core = parts(v.group).get('core')?.[0] as THREE.Mesh;
    v.open(true);
    expect(core.visible).toBe(false);
    v.open(false);
    expect(core.visible).toBe(true);
    launchGate(SIZE).open(true);
  });

  it('sends the light on ahead of you, on every part at once', () => {
    const v = launchGate(SIZE, { inside: { floor: 34 } });
    v.update(3, 0.5);
    for (const k of ['walls', 'floor', 'ledge', 'shine']) {
      const u = (parts(v.group).get(k)?.[0].material as THREE.ShaderMaterial).uniforms;
      expect([u.uT.value, u.uRush.value]).toEqual([3, 0.5]);
    }
    v.update(4);
    const u = (parts(v.group).get('walls')?.[0].material as THREE.ShaderMaterial).uniforms;
    expect(u.uRush.value).toBe(0);
  });
});
