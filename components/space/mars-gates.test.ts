import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GATES } from '@/lib/art/mars-city';
import { GATE_NEON, marsArchGate } from './mars-gates';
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
      // Solid pieces too: rock for stone and forged, steel for forged and metal.
      expect(g.children.filter((c) => c.userData.segment === undefined).length).toBeGreaterThan(1);
    }
  });

  it('keeps its opening clear of its own pieces', () => {
    for (const plan of MARS_GATES) {
      const g = marsArchGate(plan);
      for (const c of g.children) {
        if (c.userData.segment !== undefined || c.userData.glow) continue;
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
