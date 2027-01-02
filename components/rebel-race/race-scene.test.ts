import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('three', async (original) =>
  (await import('@/components/story/rebels/three.fake')).fakeThree(original as never),
);
// It lays all of the desert: many seconds on a busy CI machine.
vi.setConfig({ testTimeout: 60_000 });

import type * as THREE from 'three';
import { rideWorld } from '@/components/ride/world';
import { AIR } from '@/components/space/mars-air';
import { phoneCanvas } from '@/components/story/rebels/three.fake';
import { GROVE, LONG, LOOP, onLine, SANDS, START_S, wayOn } from '@/lib/art/camp-race';
import { CampRaceScene } from './race-scene';

let s: CampRaceScene;
const events: string[] = [];
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) {
    const { side } = wayOn(s.race, s.bike.pos, s.bike.yaw);
    s.pad = { x: Math.max(-1, Math.min(1, side * 2.4)), y: 1 };
    s.step(1 / 30);
  }
};
const jump = (to: number) => {
  const p = onLine(to);
  s.race.you.s = to;
  s.bike.pos = [...p.at];
  s.bike.yaw = s.bike.heading = p.yaw;
  s.bike.y = s.world.land.floor(...p.at) + 0.6;
};

describe('the race round the camp, drawn', () => {
  beforeAll(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    s = new CampRaceScene(phoneCanvas(), { world: rideWorld({ hours: false }), autoplay: false });
    s.onTale = (e) => events.push(e.type === 'mark' ? e.id : e.type);
  }, 120_000);
  afterAll(() => {
    s.dispose();
    vi.unstubAllGlobals();
  });

  it('has nothing of ours or the desert’s standing in the way', () => {
    for (let d = 0; d < LOOP; d += 6)
      for (const off of [-7, 0, 7]) {
        const { at } = onLine(d, off);
        const p = s.world.land.hold([...at], 1.2, s.world.land.floor(...at));
        expect(Math.hypot(p[0] - at[0], p[1] - at[1])).toBeLessThan(0.5);
      }
  });
  it('carries a bike over the water, and throws no sand there', () => {
    const { at } = onLine(600);
    expect(s.world.land.floor(...at)).toBeGreaterThan(s.world.ground.floor(...at) + 1);
    expect(s.world.land.wet?.(...at)).toBe(true);
    expect(s.world.land.wet?.(...onLine(100).at)).toBe(false);
  });
  it('carries you over the magnetic sand, and lets you through it anywhere', () => {
    const mid = (SANDS.from + SANDS.to) / 2;
    const sands = s.scene.getObjectByName('sands') as THREE.Mesh;
    expect(sands).toBeTruthy();
    for (const off of [0, 12, 25]) {
      const { at } = onLine(mid, off);
      const y = s.world.land.floor(...at);
      expect(y - s.world.ground.floor(...at)).toBeCloseTo(0.9, 1);
      const p = s.world.land.hold([...at], 1, y);
      expect(Math.hypot(p[0] - at[0], p[1] - at[1])).toBeLessThan(0.5);
      expect(s.world.land.wet?.(...at)).toBe(false);
    }
  });
  it('begins with a film, then counts, then rides', () => {
    s.step(1 / 30);
    expect(s.phase).toBe('film');
    s.skip();
    run(3.4);
    expect(events).toContain('go');
    expect(s.phase).toBe('ride');
  });
  it('wakes the mushrooms as you come, and not before', () => {
    const lights = () =>
      s.scene.getObjectsByProperty('type', 'Mesh').flatMap((o) => {
        const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms?.uLight;
        return Array.isArray(u?.value)
          ? (u.value as THREE.Color[]).map((c) => c.r + c.g + c.b)
          : [];
      });
    jump(300);
    run(0.1);
    expect(Math.max(...lights())).toBeLessThan(0.05);
    expect(AIR.uNight.value).toBe(0);
    jump(GROVE.from + 90);
    run(2);
    expect(lights()[0]).toBeGreaterThan(0.3);
    expect(lights().at(-1)).toBeLessThan(0.1);
    expect(AIR.uNight.value).toBeGreaterThan(0.8);
  });
  it('comes home after the second round', () => {
    jump(START_S + LOOP - 40);
    run(2);
    expect(s.phase).toBe('ride');
    jump(LONG - 60);
    run(8);
    expect(s.phase).toBe('home');
    expect(events.filter((e) => e === 'over')).toHaveLength(1);
  });
});
