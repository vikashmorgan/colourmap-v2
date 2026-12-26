import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { Tracks } from '@/components/ride/tracks';
import { DOOR, newStroll, SCALE, stepStroll, TIME } from '@/lib/art/dali-stroll';
import type { Land, Vec2 } from '@/lib/art/lizard-ride';
import { buildStroll } from './stroll';

const land: Land = { floor: (x) => 0.1 * x, hold: (p) => p };
const tracks = new Tracks(200, land.floor);
const view = buildStroll(null, tracks, false);
const [dali, pet, , door] = view.group.children;
afterAll(() => view.dispose());

const run = (s: ReturnType<typeof newStroll>, you: Vec2, secs: number) => {
  for (let t = 0; t < secs; t += 0.1) {
    stepStroll(s, land, you, 0.1);
    view.update(t, s, land, you);
  }
};

describe('Dalí out on the dunes', () => {
  it('walks on the sand with his pet ahead of him, and leaves tracks', () => {
    const s = newStroll();
    run(s, [s.pos[0] + 90, s.pos[1]], 4);
    expect(dali.position.y).toBeCloseTo(land.floor(...s.pos));
    const ahead = pet.position.clone().sub(dali.position);
    expect(ahead.x * Math.sin(s.yaw) + ahead.z * Math.cos(s.yaw)).toBeGreaterThan(2);
    expect(tracks.left).toBeGreaterThan(12);
    expect(door.visible).toBe(false);
  });

  it('presses no marks from too far to see, and is not drawn farther still', () => {
    const s = newStroll();
    const before = tracks.left;
    run(s, [s.pos[0] + 200, s.pos[1]], 4);
    expect(tracks.left).toBe(before);
    expect(view.group.visible).toBe(true);
    view.update(0, s, land, [s.pos[0] + 900, s.pos[1]]);
    expect(view.group.visible).toBe(false);
  });

  it('is worked out in every frame near you, and only now and then from far off', () => {
    const s = newStroll();
    const moves = (away: number) => {
      let n = 0;
      let last = Number.NaN;
      for (let i = 0; i < 30; i++) {
        const you: Vec2 = [s.pos[0] + away, s.pos[1]];
        stepStroll(s, land, you, 1 / 30);
        view.update(100 + i / 30 + away, s, land, you);
        if (dali.position.x !== last) n++;
        last = dali.position.x;
      }
      return n;
    };
    expect(moves(120)).toBe(30);
    expect(moves(300)).toBeLessThan(12);
  });

  it('paints a door that stands off the sand, on the side he faces', () => {
    const s = newStroll();
    run(s, [s.pos[0] + 10, s.pos[1]], TIME.turn + TIME.paint / 2);
    expect(s.mode).toBe('paint');
    expect(door.visible).toBe(true);
    const low = door.position.y - DOOR.tall * SCALE;
    expect(low - land.floor(door.position.x, door.position.z)).toBeCloseTo(DOOR.off * SCALE);
    const to = new THREE.Vector3().subVectors(door.position, dali.position);
    expect(Math.hypot(to.x, to.z)).toBeLessThan(5);
  });
});
