import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ball } from '@/components/dali/solids';
import { afro, afroShape, type Swing, swing } from './alien-hair';

const head = ball([0, 0.03, 0], 0.09);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

describe('the afro of the alien', () => {
  it('is a big round cloud that leaves the face free', () => {
    const g = afroShape(head, false);
    const p = g.attributes.position;
    g.computeBoundingBox();
    const size = (g.boundingBox as THREE.Box3).getSize(V());
    expect(size.x).toBeGreaterThan(0.36);
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      expect(z > 0.06 && Math.abs(x) < 0.05 && y < 0.05, `${x} ${y} ${z}`).toBe(false);
    }
  });

  it('is much lighter on a phone', () => {
    const count = (fine: boolean) => (afroShape(head, fine).index?.count ?? 0) / 3;
    expect(count(false)).toBeLessThan(15_000);
    expect(count(true)).toBeLessThan(70_000);
  });

  it('gives at the ends and holds at the roots', () => {
    const own = afroShape(head, false).attributes.aOwn;
    const gives = Array.from({ length: own.count }, (_, i) => own.getX(i));
    expect(Math.min(...gives)).toBe(0);
    expect(Math.max(...gives)).toBeGreaterThan(0.08);
  });

  it('stays behind when the head starts, swings past, and comes to rest', () => {
    const s: Swing = { at: V(), speed: V() };
    swing(s, V(1), 0.016);
    expect(s.at.x).toBeLessThan(0);
    let far = 0;
    for (let i = 0; i < 200; i++) {
      swing(s, V(), 0.016);
      far = Math.max(far, s.at.x);
    }
    expect(far).toBeGreaterThan(0.01);
    expect(s.at.length()).toBeLessThan(0.001);
  });

  it('never flies further than hair can, however hard he is thrown', () => {
    const s: Swing = { at: V(), speed: V() };
    swing(s, V(0, 60), 0.1);
    expect(s.at.length()).toBeLessThanOrEqual(0.4201);
  });

  it('puts its swing into the shader', () => {
    const m = afro(head, null, false);
    const s = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <begin_vertex>',
      fragmentShader: '#include <emissivemap_fragment>',
    };
    const skin = m.material as THREE.MeshStandardMaterial;
    skin.onBeforeCompile(s as never, null as never);
    expect(s.uniforms.uSway).toBe(m.userData.sway);
    expect(s.vertexShader).toContain('uSway * turn');
    expect(s.fragmentShader).toContain('vLit');
  });
});
