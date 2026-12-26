import * as THREE from 'three';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { hunt, type Land, newRide, type Ride } from '@/lib/art/lizard-ride';
import { type Boss, type BossAct, type BossPhase, STARE, WATCH } from '@/lib/art/tantrum-boss';
import { TantrumView } from './tantrum-boss';

const FLAT: Land = { floor: () => 0, hold: (p) => p };
const view = new TantrumView(null, () => 0, false);
afterAll(() => view.dispose());

let r: Ride;
let b: Boss;
const YOU = { pos: [0, 0] as [number, number], y: 0 };
const draw = (secs = 0.1) => {
  for (let t = 0; t < secs; t += 1 / 60) view.update(r.boss, YOU.pos, t, 1 / 60, FLAT.floor);
  view.group.updateMatrixWorld(true);
};
const be = (phase: BossPhase, act: BossAct, o: Partial<Boss> = {}) =>
  Object.assign(b, { phase, act, since: 0.1, t: 0.1, ...o });
const head = () => view.emperor.head.getWorldPosition(new THREE.Vector3());

beforeEach(() => {
  r = newRide(FLAT, [0, 0], 0, () => 0.5, true);
  hunt(r, FLAT);
  b = r.boss as Boss;
});

describe('Emperor Tantrum in the dunes', () => {
  it('is not there until the hunt', () => {
    view.update(null, [0, 0], 0, 0.1, FLAT.floor);
    expect(view.group.visible).toBe(false);
    draw();
    expect(view.group.visible).toBe(true);
  });

  it('shows the tracks near you first, and his word once you come to it', () => {
    const before = view.tracks.left;
    draw(0.02);
    const first = view.tracks.left - before;
    expect(first).toBeGreaterThan(80);
    draw(0.02);
    expect(view.tracks.left - before).toBe(first);
    view.update(b, b.words.at, 1, 1 / 60, FLAT.floor);
    expect(view.tracks.left - before).toBeGreaterThan(first * 2.5);
  });

  it('sits on the lobster until it throws him, then stands on his own', () => {
    b.lobster.pos = [10, 40];
    be('ride', 'stalk');
    draw();
    expect(Math.hypot(head().x - 10, head().z - 40)).toBeLessThan(2);
    expect(head().y).toBeGreaterThan(4);
    b.man = { ...b.lobster, id: 77, kind: 'emperor', pos: [20, 60] };
    be('foot', 'chase', { since: 9 });
    draw();
    expect(view.lobster.group.visible).toBe(false);
    expect(Math.hypot(head().x - 20, head().z - 60)).toBeLessThan(1.5);
    expect(head().y).toBeGreaterThan(2);
    expect(head().y).toBeLessThan(4);
  });

  it('films his dance from far off, on your side of him, then gives you the reins back', () => {
    b.lobster.pos = [0, 110];
    be('hunt', 'dance', { show: 3 });
    draw();
    const s = view.shot(b, YOU, FLAT.floor, false);
    expect(s?.at.z).toBeLessThan(80);
    expect(s?.at.z).toBeGreaterThan(40);
    expect(s?.fov).toBeLessThan(20);
    // Up on his feet on the saddle.
    expect(head().y).toBeGreaterThan(5);
    b.show = 0;
    expect(view.shot(b, YOU, FLAT.floor, false)).toBeNull();
  });

  it('has the far explosion go off behind him, and leaves it standing when he is gone', () => {
    b.lobster.pos = [30, 0];
    view.blow(b, YOU.pos, FLAT.floor, false);
    view.blast.update(6, new THREE.Vector3());
    const cloud = view.blast.group.getObjectByName('head')?.parent as THREE.Object3D;
    expect(cloud.position.x).toBeGreaterThan(2000);
    expect(Math.abs(cloud.position.z)).toBeLessThan(400);
    view.update(null, YOU.pos, 0, 0.1, FLAT.floor);
    expect(view.group.visible).toBe(false);
    expect(cloud.visible).toBe(true);
  });

  it('draws the wave of sand where it is, and only while it rolls', () => {
    const swell = view.group.getObjectByName('swell') as THREE.Mesh;
    be('ride', 'spent', { ring: { at: [5, 5], r: 12, hit: false } });
    draw();
    expect(swell.visible).toBe(true);
    swell.geometry.computeBoundingBox();
    const box = swell.geometry.boundingBox as THREE.Box3;
    expect(box.max.x).toBeCloseTo(5 + 13.9, 0);
    expect(box.max.y).toBeGreaterThan(1);
    b.ring = null;
    draw();
    expect(swell.visible).toBe(false);
  });

  it('films him as he flies, and as he sits beaten', () => {
    b.man = { ...b.lobster, id: 78, kind: 'emperor', pos: [20, 60], y: 6, yaw: 0, from: [10, 60] };
    be('thrown', 'fly', { since: 1, dir: [1, 0] });
    const fly = view.shot(b, YOU, FLAT.floor, false);
    expect(fly?.look.toArray()).toEqual([20, 8, 60]);
    expect(fly?.at.distanceTo(fly.look)).toBeGreaterThan(12);
    b.man.y = 0;
    be('beaten', 'beaten', { since: 1 });
    const down = view.shot(b, YOU, FLAT.floor, true);
    // In front of him.
    expect(down?.at.z).toBeGreaterThan(65);
    b.since = WATCH.beaten;
    expect(view.shot(b, YOU, FLAT.floor, true)).toBeNull();
  });

  it('films the standoff in four shots that see him or you, over the sand', () => {
    b.lobster.pos = [0, STARE.to];
    b.lobster.yaw = Math.PI;
    be('ride', 'stalk');
    expect(view.shot(b, YOU, FLAT.floor, false)).toBeNull();
    be('stare', 'stalk');
    draw();
    const at = [0.5, 2.5, 4.5, STARE.time - 0.1].map((secs) => {
      b.since = secs;
      const s = view.shot(b, YOU, FLAT.floor, false);
      if (!s) throw new Error('no shot');
      expect(s.at.y).toBeGreaterThan(0.6);
      return s;
    });
    // Behind you, close to his face, behind him, and low before him with all the sky behind.
    expect(at[0].at.z).toBeLessThan(-10);
    expect(at[1].look.distanceTo(head())).toBeLessThan(0.1);
    expect(at[1].at.distanceTo(head())).toBeLessThan(8);
    expect(at[2].at.z).toBeGreaterThan(STARE.to + 10);
    expect(at[3].at.z).toBeLessThan(STARE.to - 8);
    expect(at[3].at.y).toBeLessThan(at[3].look.y - 2);
    expect(view.shot(b, YOU, FLAT.floor, true)?.fov).toBeGreaterThan(at[2].fov);
  });
});
