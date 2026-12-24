import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GATES } from '@/lib/art/mars-city';
import { GATE_NEON } from './amber';
import { marsArchGate, rockRing } from './mars-gates';
import { HOOP_SEGMENTS, spinHoop } from './props';

const neonOf = (g: THREE.Group) =>
  g.children.filter((c) => c.userData.segment !== undefined) as THREE.Mesh[];
const glowOf = (g: THREE.Group) => g.children.find((c) => c.userData.glow) as THREE.Mesh;
const opacity = (m: THREE.Mesh) => (m.material as THREE.MeshBasicMaterial).opacity;

describe('the great gates on Mars', () => {
  it('builds each make, with warm neon on both faces of its opening', () => {
    for (const plan of MARS_GATES) {
      const g = marsArchGate(plan);
      expect(g.userData.gate).toBe(plan.kind);
      const neon = neonOf(g);
      expect(neon).toHaveLength(HOOP_SEGMENTS * 2);
      const faces = new Set(neon.map((n) => Math.sign(n.position.z)));
      expect(faces).toEqual(new Set([-1, 1]));
      const colour = (neon[0].material as THREE.MeshBasicMaterial).color;
      // Warm: more red than green, more green than blue.
      expect(colour.r).toBeGreaterThan(colour.g);
      expect(colour.g).toBeGreaterThan(colour.b);
      expect(new THREE.Color(GATE_NEON).r).toBeGreaterThan(new THREE.Color(GATE_NEON).b);
      expect(g.children.filter((c) => c.userData.segment === undefined).length).toBeGreaterThan(1);
    }
  });

  it('keeps its opening clear of its own pieces', () => {
    for (const plan of MARS_GATES) {
      const g = marsArchGate(plan);
      for (const c of g.children) {
        if (c.userData.segment !== undefined || c.userData.glow || c.userData.halos) continue;
        const mesh = c as THREE.Mesh;
        const pos = mesh.geometry.attributes.position;
        let inside = 0;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i) + mesh.position.x;
          const y = pos.getY(i) + mesh.position.y;
          if (Math.hypot(x, y) < plan.r * 0.8) inside++;
        }
        expect(inside).toBe(0);
      }
    }
  });

  it('makes the stone gate one arch: no crack across it, its foot wide in the sand', () => {
    const plan = MARS_GATES[0];
    const { geo } = rockRing(plan, 5);
    const p = geo.attributes.position;
    const around = 30;
    const rings = p.count / around;
    // How thick the arch is, ring by ring: it swells slowly and never steps.
    const wide = Array.from({ length: rings }, (_, i) => {
      const far = Array.from({ length: around }, (_, j) =>
        Math.hypot(p.getX(i * around + j), p.getY(i * around + j)),
      );
      return Math.max(...far) - Math.min(...far);
    });
    for (let i = 0; i < rings; i++)
      if (p.getY(i * around) > 0)
        expect(Math.abs(wide[i] - wide[(i + 1) % rings])).toBeLessThan(plan.thick * 0.2);
    const spread = (test: (y: number) => boolean) => {
      let z = 0;
      for (let i = 0; i < p.count; i++) if (test(p.getY(i))) z = Math.max(z, Math.abs(p.getZ(i)));
      return z;
    };
    expect(spread((y) => y < -plan.r)).toBeGreaterThan(spread((y) => y > 0) * 1.5);
  });

  it('flares and chases like a hoop when you fly through', () => {
    const g = marsArchGate(MARS_GATES[2]);
    spinHoop(g, 3, 99);
    expect(opacity(glowOf(g))).toBeLessThan(0.01);
    const quiet = neonOf(g).map(opacity);
    spinHoop(g, 3, 0);
    expect(opacity(glowOf(g))).toBeGreaterThan(0.8);
    expect(
      neonOf(g)
        .map(opacity)
        .every((o, i) => o >= quiet[i]),
    ).toBe(true);
    spinHoop(g, 3.3, 99);
    expect(neonOf(g).map(opacity)).not.toEqual(quiet);
  });
});
