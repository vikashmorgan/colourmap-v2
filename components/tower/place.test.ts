import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Place } from '@/components/blade/place';
import { newDuel } from '@/lib/art/blade-duel';
import { PEAK } from '@/lib/art/radio-tower';
import { HATCH, LAST_FIGHT, STORM, TOWER_FIGHT, towerFloor, VIEW } from '@/lib/art/tower-fight';

// The whole of Mars has tests of its own.
const world = vi.hoisted(() => ({ update: vi.fn() }));
vi.mock('@/components/space/mars-props', async (real) => {
  const T = await import('three');
  return { ...(await real<object>()), marsWorld: () => ({ group: new T.Group(), ...world }) };
});
vi.mock('@/components/space/rebel-town', async () => {
  const T = await import('three');
  return { rebelTown: () => new T.Group() };
});

import { FIRST, TURN, towerPlace } from './place';

describe('the radio tower as a place to fight', () => {
  let p: Place;
  const renderer = { shadowMap: {} } as unknown as THREE.WebGLRenderer;
  const fight = (stage = 0) => newDuel(stage, () => 0.5, STORM, TOWER_FIGHT);
  const step = (d: ReturnType<typeof fight>, secs: number) => {
    for (let t = 0; t < secs; t += 0.1) {
      p.follow?.(d, 0.1);
      p.step(t, 0.1, [], new THREE.PerspectiveCamera());
    }
  };
  const shot = (d: ReturnType<typeof fight>, gaze: [number, number] = [0, 0]) =>
    p.shot?.(d, 0.1, gaze, false) ?? null;
  beforeAll(() => {
    p = towerPlace(renderer, true);
  }, 60_000);

  it('brings its own rules, robots and storm', () => {
    expect(p.quest).toBe(TOWER_FIGHT);
    expect(p.power).toBe(STORM);
    expect(p.beasts?.cast.map(([k]) => k)).toEqual(['climber', 'lookout', 'furnace', 'operator']);
    expect(p.beasts?.build('furnace', null, 0).kind).toBe('furnace');
  });

  it('opens on a composed view and glides to your shoulder', () => {
    const d = fight();
    step(d, 0.2);
    expect(shot(d)?.k).toBeGreaterThan(0.9);
    step(d, FIRST.hold + FIRST.glide + 0.2);
    expect(shot(d)).toBeNull();
  });

  it('stands the fight on the ground under you, up to the head of the tower', () => {
    const d = fight();
    step(d, 1);
    const low = p.stage?.position.y ?? 0;
    d.you.pos = [...HATCH];
    step(d, 0.1);
    expect((p.stage?.position.y ?? 0) - low).toBeCloseTo(
      towerFloor(HATCH) - towerFloor(TOWER_FIGHT.start(0)),
      0,
    );
    expect(Math.abs((p.stage?.position.x ?? 0) - PEAK.x)).toBeGreaterThan(100);
  });

  it('keeps the camera over the ground', () => {
    const d = fight(1);
    step(d, 0.2);
    const low = new THREE.Vector3(d.you.pos[0], -20, d.you.pos[1]);
    expect(p.eye?.(low).y).toBeGreaterThan(0.5);
  });

  it('draws a ring where the storm is called, and nothing after', () => {
    const rings = () => {
      let n = 0;
      p.stage?.traverse((o) => {
        if (o instanceof THREE.Mesh && o.visible && o.material.uniforms?.uAge) n++;
      });
      return n;
    };
    p.force([20, 0], 0.4, [0, 0]);
    expect(rings()).toBe(1);
    p.force([20, 0], STORM.over + 1, [0, 0]);
    expect(rings()).toBe(0);
  });

  it('turns the dish once it is won, sheathes your blade, and gives you all of Mars', () => {
    const d = fight(LAST_FIGHT);
    d.stage = LAST_FIGHT;
    d.foes = [];
    step(d, 0.1);
    expect(p.calm?.()).toBe(false);
    d.wait = 1;
    step(d, 4);
    expect(p.calm?.()).toBe(true);
    expect(shot(d)?.k).toBeGreaterThan(0.9);
    step(d, TURN);
    d.stage = 5;
    d.over = 'won';
    d.you.pos = [...VIEW];
    step(d, 6);
    const ahead = shot(d);
    expect(ahead?.k).toBe(1);
    const x = ahead?.look.x;
    expect(shot(d, [1.2, 0])?.look.x).not.toBeCloseTo(x ?? 0, 0);
  });
});
