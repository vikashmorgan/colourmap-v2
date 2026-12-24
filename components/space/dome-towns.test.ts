import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CRATER_SPIRE, MARS_CRATER, MARS_MESAS, marsTownSolids } from '@/lib/art/mars-towns';
import { craterCity, mesaTowns } from './dome-towns';

function read(group: THREE.Group) {
  const meshes: THREE.Mesh[] = [];
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) meshes.push(o);
  });
  const works = group.children.find((c) => c instanceof THREE.LOD) as THREE.LOD;
  return { meshes, works, rock: meshes.find((m) => m.userData.rock) as THREE.Mesh };
}

const towns = { crater: read(craterCity()), mesas: read(mesaTowns()) };

describe('the crater city and the mesa towns', () => {
  it('are copper, light, the pulse, rock and halos, with a lighter copy for far away', () => {
    for (const { meshes, works, rock } of Object.values(towns)) {
      expect(rock).toBeDefined();
      expect(meshes.some((m) => m.userData.pulse)).toBe(true);
      expect(meshes.some((m) => m.userData.light)).toBe(true);
      expect(meshes.some((m) => m.userData.halos > 20)).toBe(true);
      const [near, far] = works.levels.map(({ object }) => {
        let n = 0;
        object.traverse((o) => {
          if (o instanceof THREE.Mesh) n += (o.geometry.index?.count ?? 0) / 3;
        });
        return n;
      });
      expect(far).toBeLessThan(near / 5);
      for (const m of meshes.filter((q) => !q.userData.halos))
        expect((m.material as THREE.Material).userData.air).toBe(true);
    }
  });

  it('keeps the crater’s tunnel open between two walls that glow', () => {
    const c = MARS_CRATER;
    const [p, b] = [
      towns.crater.rock.geometry.attributes.position,
      towns.crater.rock.geometry.attributes.aBake,
    ];
    const sides = new Set<number>();
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i) - c.x, p.getY(i), p.getZ(i) - c.z];
      const out = x * Math.cos(c.gate) + z * Math.sin(c.gate);
      const across = z * Math.cos(c.gate) - x * Math.sin(c.gate);
      if (out < c.rim - 40) continue;
      if (y > 60 && out < c.rim + c.thick) expect(Math.abs(across)).toBeGreaterThan(30);
      if (b.getW(i) > 0.6) sides.add(Math.sign(across));
    }
    expect(sides).toEqual(new Set([-1, 1]));
  });

  it('draws what you bump into: the tower in the lake, the rock of each mesa', () => {
    const tall = new THREE.Box3().setFromObject(towns.crater.works.levels[0].object).max.y;
    expect(tall).toBeGreaterThan(CRATER_SPIRE.high);
    const p = towns.mesas.rock.geometry.attributes.position;
    const solids = marsTownSolids(0).filter((s) => s.tag === 'mesa');
    MARS_MESAS.forEach((m, k) => {
      const s = solids[k];
      if (s.kind !== 'column') throw new Error('a mesa is a column');
      let reach = 0;
      for (let i = 0; i < p.count; i++)
        if (Math.abs(p.getY(i) - m.h / 2) < 12) {
          const d = Math.hypot(p.getX(i) - m.x, p.getZ(i) - m.z);
          if (d < m.r * 1.5) reach = Math.max(reach, d);
        }
      expect(Math.abs(reach - s.r)).toBeLessThan(45);
    });
  });
});
