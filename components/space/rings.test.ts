import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HOOP_RADIUS, PORTAL_OPENING } from '@/lib/art/space';
import { HOOP_FUNNEL, HOOP_SEGMENTS, spinHoop, turnPortal } from './props';
import { cutPortal, cutStation, HOOP_CORNERS, hoop, PORTAL_CUTS, STATION_CUTS } from './rings';

/** The first, finest copy of everything in a group, without the far one and the halos. */
function solids(g: THREE.Object3D): THREE.Mesh[] {
  g.updateMatrixWorld(true);
  const out: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => {
    if (o instanceof THREE.LOD) {
      walk(o.levels[0].object);
      return;
    }
    if (o instanceof THREE.Mesh && !o.userData.halos && !o.userData.swirl) out.push(o);
    for (const c of o.children) if (!c.userData.orbit) walk(c);
  };
  walk(g);
  return out;
}

/** How near the line you fly along (z) any of it comes, and how far out it reaches. */
function reach(g: THREE.Object3D) {
  let [near, far] = [Number.POSITIVE_INFINITY, 0];
  const p = new THREE.Vector3();
  for (const m of solids(g)) {
    const at = m.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld);
      const r = Math.hypot(p.x, p.y);
      near = Math.min(near, r);
      far = Math.max(far, r);
    }
  }
  return { near, far };
}

const gold = (g: THREE.Object3D) => solids(g).filter((m) => m.userData.gold).length;
const size = (g: THREE.Object3D) =>
  solids(g).reduce((n, m) => n + m.geometry.attributes.position.count, 0);

describe('the portals', () => {
  const all = PORTAL_CUTS.map((c) => cutPortal(c));

  it('leaves the opening you fly through clear on each', () => {
    for (const g of all) expect(reach(g).near).toBeGreaterThan(PORTAL_OPENING);
  });

  it('cuts each one its own way, with gold on it', () => {
    expect(new Set(all.map(size)).size).toBe(PORTAL_CUTS.length);
    for (const g of all) expect(gold(g)).toBe(1);
  });

  it('turns its swirl and sends its satellites round it', () => {
    for (const g of all) {
      const swirl = g.children.find((c) => c.userData.swirl) as THREE.Object3D;
      const sats = g.children.filter((c) => c.userData.orbit);
      expect(sats).toHaveLength(3);
      turnPortal(g, 1);
      const before = sats[0].position.clone();
      turnPortal(g, 9);
      expect(swirl.rotation.z).toBeCloseTo(2.7);
      expect(sats[0].position.distanceTo(before)).toBeGreaterThan(20);
    }
  });
});

describe('the boost rings', () => {
  it('changes shape from one ring to the next', () => {
    const corners = Array.from({ length: 9 }, (_, k) => hoop(k).userData.corners);
    for (let k = 1; k < corners.length; k++) expect(corners[k]).not.toBe(corners[k - 1]);
    expect(new Set(corners).size).toBe(HOOP_CORNERS.length);
  });

  it('leaves its whole radius clear, and stays about its size', () => {
    for (let k = 0; k < HOOP_CORNERS.length; k++) {
      const g = hoop(k);
      // The frame alone: the light inside is only light.
      const frame = new THREE.Group();
      frame.add(...g.children.filter((c) => !Object.keys(c.userData).length));
      const { near, far } = reach(frame);
      expect(near).toBeGreaterThan(HOOP_RADIUS * 0.98);
      expect(far).toBeLessThan(HOOP_RADIUS * 1.8);
    }
  });

  it('chases light round its sides and flares when you fly through', () => {
    for (let n = 0; n < HOOP_CORNERS.length; n++) {
      const g = hoop(n);
      const kids = (key: string) => g.children.filter((c) => c.userData[key] !== undefined);
      expect(kids('segment')).toHaveLength(HOOP_SEGMENTS);
      expect(kids('funnel')).toHaveLength(HOOP_FUNNEL);
      expect(kids('spin')).toHaveLength(2);
      // The funnel leads through the ring the way you fly (+z).
      expect(kids('funnel').every((f) => f.position.z > 0)).toBe(true);
      const op = (c: THREE.Object3D) =>
        ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity;
      const [glow] = kids('glow');
      spinHoop(g, 1, 99);
      expect(op(glow)).toBeLessThan(0.01);
      const segs = kids('segment').map(op);
      expect(Math.max(...segs) - Math.min(...segs)).toBeGreaterThan(0.3);
      spinHoop(g, 1, 0);
      expect(op(glow)).toBeGreaterThan(0.8);
      expect(kids('segment').every((c) => op(c) === 1)).toBe(true);
    }
  });
});

describe('the sky stations', () => {
  const all = STATION_CUTS.map((c) => cutStation(c, 0.9));

  it('builds each its own way, with gold on some and not on others', () => {
    expect(new Set(all.map(size)).size).toBe(STATION_CUTS.length);
    expect(all.map(gold).sort()).toEqual([0, 1, 1]);
  });

  it('keeps the body still while its ring turns', () => {
    for (const g of all) {
      const [still, turning] = g.children[0].children;
      g.userData.turn(10);
      expect(still.rotation.y).toBe(0);
      expect(turning.rotation.y).toBeGreaterThan(0.1);
    }
  });

  it('says where ships dock', () => {
    for (const g of all) {
      expect(g.userData.hub).toBeGreaterThan(50);
      expect(['x', 'z']).toContain(g.userData.dock);
    }
  });
});
