import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { Tracks } from '@/components/ride/tracks';
import { newEggs } from '@/lib/art/dali-eggs';
import { ACTS, DOOR, GREAT, newStroll, SCALE, stepStroll, TIME } from '@/lib/art/dali-stroll';
import type { Land, Vec2 } from '@/lib/art/lizard-ride';
import { buildStroll } from './stroll';

const land: Land = { floor: (x) => 0.1 * x, hold: (p) => p };
const tracks = new Tracks(200, land.floor);
const view = buildStroll(null, tracks, false);
const him = view.group.children[0];
const [dali, pet, , door, flow] = him.children;
afterAll(() => view.dispose());

const run = (s: ReturnType<typeof newStroll>, you: Vec2, secs: number, eggs = newEggs()) => {
  for (let t = 0; t < secs; t += 0.1) {
    stepStroll(s, eggs, land, you, 0.1);
    view.update(t, s, eggs, land, you);
  }
};

describe('Dalí out on the dunes', () => {
  it('walks on the sand with his pet ahead of him, and leaves tracks', () => {
    const s = Object.assign(newStroll(), { rest: 9 });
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
    expect(him.visible).toBe(true);
    view.update(0, s, newEggs(), land, [s.pos[0] + 900, s.pos[1]]);
    expect(him.visible).toBe(false);
  });

  it('is worked out in every frame near you, and only now and then from far off', () => {
    const s = Object.assign(newStroll(), { rest: 9 });
    const eggs = newEggs();
    const moves = (away: number) => {
      let n = 0;
      let last = Number.NaN;
      for (let i = 0; i < 30; i++) {
        const you: Vec2 = [s.pos[0] + away, s.pos[1]];
        stepStroll(s, eggs, land, you, 1 / 30);
        view.update(100 + i / 30 + away, s, eggs, land, you);
        if (dali.position.x !== last) n++;
        last = dali.position.x;
      }
      return n;
    };
    expect(moves(120)).toBe(30);
    expect(moves(300)).toBeLessThan(12);
  });

  it('paints a door that stands off the sand, on the side he faces', () => {
    const s = Object.assign(newStroll(), { act: ACTS.indexOf('door') });
    run(s, [s.pos[0] + 10, s.pos[1]], TIME.turn + TIME.paint / 2);
    expect(s.mode).toBe('paint');
    expect(door.visible).toBe(true);
    const low = door.position.y - DOOR.tall * SCALE;
    expect(low - land.floor(door.position.x, door.position.z)).toBeCloseTo(DOOR.off * SCALE);
    const to = new THREE.Vector3().subVectors(door.position, dali.position);
    expect(Math.hypot(to.x, to.z)).toBeLessThan(5);
  });
  it('lets paint run from his sword to the egg he is at', () => {
    const s = newStroll();
    const you: Vec2 = [s.pos[0] + 20, s.pos[1]];
    run(s, you, 1);
    expect(flow.visible).toBe(false);
    run(s, you, TIME.turn + 0.8);
    expect(s.work).toBeTruthy();
    expect(flow.visible).toBe(true);
  });

  it('sits up on his great pet, which walks under him', () => {
    const s = Object.assign(newStroll(), { act: ACTS.indexOf('ride') });
    const you: Vec2 = [s.pos[0] + 30, s.pos[1]];
    const stood = pet.scale.x;
    run(s, you, TIME.tap + TIME.grow + 3);
    expect(s.mode).toBe('ride');
    expect(pet.scale.x).toBeCloseTo(stood * GREAT.size);
    expect(dali.position.y - pet.position.y).toBeGreaterThan(1.8);
    expect(
      Math.hypot(dali.position.x - pet.position.x, dali.position.z - pet.position.z),
    ).toBeLessThan(2);
  });
});
