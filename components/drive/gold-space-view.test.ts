import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { copperSkin, rockSkin } from '@/components/space/copper';
import {
  floorReach,
  SPACE_SIZE,
  type SpaceKind,
  stationsNear,
  THROUGH_CLEAR,
} from '@/lib/art/gold-space';
import { frameAt, GOLDEN, makeTrack } from '@/lib/art/track';
import { buildGoldSpaceView, roadKeel, SEEN, spacePattern } from './gold-space-view';

// The track's view brings in canvases and shaders this test has no use for.
vi.mock('./track-view', () => ({ CHUNK: 120 }));

const KINDS = Object.keys(SPACE_SIZE) as SpaceKind[];
const pattern = (k: SpaceKind, far = false) =>
  spacePattern(k, copperSkin(), rockSkin(), { value: 0 }, far).group;

/** Every corner of a station's solid parts, in its own space. */
function corners(g: THREE.Group, each: (v: THREE.Vector3) => void) {
  g.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.halos !== undefined) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) each(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
  });
}
const triangles = (g: THREE.Group) => {
  let n = 0;
  g.traverse((o) => {
    n += ((o as THREE.Mesh).geometry?.index?.count ?? 0) / 3;
  });
  return n;
};

describe('the seven stations', () => {
  it.each(KINDS)('%s stays inside the room its plan keeps for it', (kind) => {
    const { r, up, down } = SPACE_SIZE[kind];
    for (const far of [false, true]) {
      let out = 0;
      let top = -Infinity;
      let low = Infinity;
      corners(pattern(kind, far), (v) => {
        out = Math.max(out, Math.hypot(v.x, v.z));
        top = Math.max(top, v.y);
        low = Math.min(low, v.y);
      });
      expect(out).toBeLessThanOrEqual(r);
      expect(top).toBeLessThanOrEqual(up);
      expect(low).toBeGreaterThanOrEqual(-down);
      // And it is as big as it is said to be, near enough.
      expect(out).toBeGreaterThan(r * 0.6);
    }
  });

  it.each(['hoop', 'dome'] as const)('%s leaves the road open from side to side', (kind) => {
    corners(pattern(kind), (v) => {
      expect(Math.abs(v.z) < THROUGH_CLEAR && Math.abs(v.y) < THROUGH_CLEAR).toBe(false);
    });
  });

  it.each(KINDS)('%s is far lighter from afar', (kind) => {
    expect(triangles(pattern(kind, true))).toBeLessThan(triangles(pattern(kind)) * 0.45);
  });

  it('gives most of them one golden dome', () => {
    const gold = KINDS.filter((k) => {
      let found = false;
      pattern(k).traverse((o) => {
        if (o.userData.gold) found = true;
      });
      return found;
    });
    expect(gold.sort()).toEqual(['bubbles', 'dome', 'hoop', 'isle', 'wheel', 'works']);
  });
});

describe('the keel under the road', () => {
  const track = makeTrack(GOLDEN);
  it('hangs under the floor from edge to edge, facing out', () => {
    const g = roadKeel(track, 0, 120) as THREE.BufferGeometry;
    g.computeBoundingBox();
    const { min, max } = g.boundingBox as THREE.Box3;
    const { half } = frameAt(track, 0);
    expect(max.z - min.z).toBeGreaterThan(half * 2);
    // The spine looks down.
    const p = g.attributes.position;
    const n = g.attributes.normal;
    let low = 0;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < p.getY(low)) low = i;
    expect(n.getY(low)).toBeLessThan(-0.5);
  });
  it('is not there where the road has no floor', () => {
    expect(floorReach(track, 1970, 1)).toBe(0);
    expect(roadKeel(track, 1920, 2000)).toBeNull();
    expect(roadKeel(track, 2760, 2880)).toBeNull();
  });
});

describe('the view', () => {
  it('shows the stations in reach, simple ones far off, and lets go of those left behind', () => {
    const track = makeTrack(GOLDEN);
    const view = buildGoldSpaceView(track, null);
    const shown = () => view.group.children.filter((c) => c instanceof THREE.Group);
    const go = (s: number, t: number) => {
      const f = frameAt(track, s);
      view.update(f.x, f.y, s, t);
      return stationsNear(track, s, f, SEEN);
    };
    const first = go(400, 0);
    expect(shown()).toHaveLength(first.length);
    for (const g of shown()) {
      const [near, far] = g.children;
      expect(near.visible).toBe(!far.visible);
      expect(near.visible).toBe(Math.hypot(g.position.x, g.position.z) < 500);
    }
    const wheel = shown().find((g) => g.name === 'wheel') as THREE.Object3D;
    const spin = wheel.getObjectByName('spin') as THREE.Object3D;
    const was = spin.rotation.y;
    go(400, 10);
    expect(spin.rotation.y).toBeGreaterThan(was);
    const later = go(7000, 11);
    expect(shown()).toHaveLength(later.length);
    view.dispose();
  });
});
