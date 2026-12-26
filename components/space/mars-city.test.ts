import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  MARS_BLOCKS,
  MARS_BUBBLES,
  MARS_COOLERS,
  MARS_DOMES,
  MARS_SKYWAYS,
  MARS_TOWERS,
} from '@/lib/art/mars-city';
import { CHIMNEYS, ROOF_PIPES, STACK_ROWS } from '@/lib/art/pulse-works';
import { GATE_NEON } from './amber';
import { marsCity } from './mars-city';

describe('the Mars city view', () => {
  it('draws the pulse factory, and every tower, dome and bubble of the plan on the floor', () => {
    const v = marsCity(-320);
    expect(v.group.position.y).toBe(-320);
    const count = (key: string) => {
      let n = 0;
      v.group.traverse((o) => {
        if (o.userData[key]) n++;
      });
      return n;
    };
    expect(count('pulseWorks')).toBe(1);
    expect(count('tower')).toBe(MARS_TOWERS.length);
    expect(count('goldDomes')).toBe(1);
    expect(count('goldBall')).toBe(MARS_BUBBLES.length);
    expect(count('tube')).toBeGreaterThan(MARS_DOMES.length);
    expect(count('bridge')).toBeGreaterThan(2);
  });

  it('gives every stack a plume and fills the streets with blocks', () => {
    const v = marsCity(0);
    const found: Record<string, number> = {};
    v.group.traverse((o) => {
      for (const k of ['plumes', 'lamps', 'traffic', 'searchlights', 'blocks'])
        if (o.userData[k]) found[k] = o.userData[k];
    });
    // The cooling towers steam, the chimneys smoke, and the smaller pipes round them breathe too.
    expect(found.plumes).toBeGreaterThan(
      MARS_COOLERS.length + CHIMNEYS.length + STACK_ROWS.flat().length + ROOF_PIPES.length,
    );
    expect(found.blocks).toBe(MARS_BLOCKS.length);
    expect(found.lamps).toBeGreaterThan(100);
    expect(found.traffic).toBeGreaterThan(200);
    expect(found.searchlights).toBeGreaterThan(2);
  });

  it('draws each block inside the box you bump into', () => {
    const v = marsCity(0);
    let blocks: THREE.InstancedMesh | null = null;
    v.group.traverse((o) => {
      if (o.userData.blocks) blocks = o as THREE.InstancedMesh;
    });
    const mesh = blocks as unknown as THREE.InstancedMesh;
    const m = new THREE.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      const box = new THREE.Box3(
        new THREE.Vector3(-0.5, -0.5, -0.5),
        new THREE.Vector3(0.5, 0.5, 0.5),
      ).applyMatrix4(m);
      const b = MARS_BLOCKS[Math.floor(i / 3)];
      expect(box.min.x).toBeGreaterThan(b.x - b.hx - 0.01);
      expect(box.max.x).toBeLessThan(b.x + b.hx + 0.01);
      expect(box.max.z).toBeLessThan(b.z + b.hz + 0.01);
      expect(box.max.y).toBeLessThan(b.h + 0.01);
    }
  });

  it('bobs the golden balls, and costs a phone few draws', () => {
    const v = marsCity(0);
    const bubbles: THREE.Object3D[] = [];
    let draws = 0;
    v.group.traverse((o) => {
      if (o.userData.goldBall) bubbles.push(o);
      // Only one of a far copy's two levels is ever drawn.
      for (let up = o; up.parent; up = up.parent)
        if (up.parent instanceof THREE.LOD && up.parent.levels[0].object !== up) return;
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) draws++;
    });
    expect(draws).toBeLessThan(90);
    v.update(1);
    const b1 = bubbles[0].position.y;
    v.update(4);
    expect(bubbles[0].position.y).not.toBe(b1);
  });

  it('grows the city: glass skyways, neon down the streets, a rock outcrop, all in warm orange', () => {
    const v = marsCity(0);
    const tagged = (key: string) => {
      const out: THREE.Object3D[] = [];
      v.group.traverse((o) => {
        if (o.userData[key]) out.push(o);
      });
      return out;
    };
    const skyways = tagged('skyway') as THREE.Mesh[];
    expect(skyways).toHaveLength(MARS_SKYWAYS.length);
    for (const w of skyways) expect((w.material as THREE.Material).transparent).toBe(true);
    const streets = tagged('streetNeon')[0] as THREE.InstancedMesh;
    expect(streets.count).toBeGreaterThan(200);
    expect(tagged('outcrop').length).toBeGreaterThanOrEqual(1);
    // The lit pieces burn the gates' warm orange, not yellow.
    const lit = streets.material as THREE.MeshBasicMaterial;
    const warm = new THREE.Color(GATE_NEON).multiplyScalar(1.3);
    expect(lit.color.r).toBeCloseTo(warm.r);
    expect(lit.color.g).toBeCloseTo(warm.g);
    expect(lit.color.r / lit.color.g).toBeGreaterThan(1.5);
  });
});
