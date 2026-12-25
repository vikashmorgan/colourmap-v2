import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  COURSE_LENGTH,
  courseAt,
  GATES,
  HOT,
  HOT_OFF,
  PLAIN,
  WAY_HALF,
} from '@/lib/art/space-rally-land';
import { ARCH, WAVES, wayMap, wayPicture, wayView } from './rally-way';

const find = (g: THREE.Object3D, key: string) => {
  const out: THREE.Object3D[] = [];
  g.traverse((o) => {
    if (o.userData[key] !== undefined) out.push(o);
  });
  return out;
};

describe('the picture the sand reads', () => {
  const map = wayMap();
  const { width: w, height: h } = map.image;
  const data = wayPicture();
  /** The texel under a spot this far along and to the side. */
  const read = (s: number, off: number) => {
    const c = courseAt(s);
    const x = c.x + Math.cos(c.yaw) * off;
    const z = c.z - Math.sin(c.yaw) * off;
    const i = Math.floor(((x - PLAIN.x0) / (PLAIN.x1 - PLAIN.x0)) * w);
    const j = Math.floor(((z - PLAIN.z0) / (PLAIN.z1 - PLAIN.z0)) * h);
    return data.slice((j * w + i) * 4, (j * w + i) * 4 + 4);
  };

  it('knows the track from the sand beside it, and the side', () => {
    for (const s of [400, 3000, 6400]) {
      expect(Math.abs(read(s, 0)[0])).toBeLessThan(12);
      expect(read(s, WAY_HALF + 20)[0]).toBeGreaterThan(WAY_HALF);
      expect(read(s, -WAY_HALF - 20)[0]).toBeLessThan(-WAY_HALF);
    }
  });

  it('runs its waves of light round the loop and joins up', () => {
    const turn = (s: number) => {
      const [, c, n] = read(s, 0);
      return Math.atan2(n, c);
    };
    const wave = COURSE_LENGTH / WAVES;
    expect(Math.cos(turn(500) - turn(500 + wave))).toBeGreaterThan(0.95);
    expect(Math.cos(turn(500) - turn(500 + wave / 2))).toBeLessThan(-0.95);
    expect(Math.cos(turn(10) - turn(COURSE_LENGTH - 10))).toBeGreaterThan(0.9);
  });

  it('marks the magma', () => {
    for (const h of HOT) expect(read((h.from + h.to) / 2, h.side * HOT_OFF)[3]).toBeLessThan(0);
    expect(read(3000, HOT_OFF)[3]).toBeGreaterThan(0);
  });
});

describe('the way, drawn', () => {
  const v = wayView();

  it('stands an arch over every gate but the start, two flags at each', () => {
    const lights = find(v.group, 'arches')[0] as THREE.Mesh;
    expect(lights.userData.arches).toBe(GATES.length - 1);
    expect(find(v.group, 'flags')[0].userData.flags).toBe(GATES.length * 2);
    // High enough to fly a jump under.
    const at = lights.geometry.getAttribute('position');
    const gate = lights.geometry.getAttribute('aGate');
    for (let k = 1; k < GATES.length; k++) {
      let top = Number.NEGATIVE_INFINITY;
      for (let i = 0; i < at.count; i++) if (gate.getX(i) === k) top = Math.max(top, at.getY(i));
      expect(top).toBeGreaterThan(ARCH - 4);
    }
  });

  it('stands fewer lamps on a phone', () => {
    const phone = wayView(true);
    const n = (g: THREE.Object3D) => find(g, 'lamps')[0].userData.lamps;
    expect(n(phone.group)).toBeGreaterThan(100);
    expect(n(phone.group)).toBeLessThan(n(v.group));
  });

  it('stays light', () => {
    let drawings = 0;
    let tris = 0;
    v.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
      drawings++;
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      const t = (g.index ? g.index.count : g.attributes.position.count) / 3;
      tris += t * (o instanceof THREE.InstancedMesh ? o.count : 1);
    });
    expect(drawings).toBeLessThan(30);
    expect(tris).toBeLessThan(260_000);
  });

  it('takes the next gate', () => {
    expect(() => v.update(3)).not.toThrow();
  });
});
