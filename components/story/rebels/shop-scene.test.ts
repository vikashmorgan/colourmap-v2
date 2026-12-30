import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('three', async (original) => (await import('./three.fake')).fakeThree(original as never));
vi.mock('@/components/jazz/skins', async (original) => ({
  ...(await original<typeof import('@/components/jazz/skins')>()),
  roomLight: () => null,
}));
// It builds a whole room: many seconds on a busy CI machine.
vi.setConfig({ testTimeout: 60_000 });

import * as THREE from 'three';
import { SIZE } from '@/lib/art/biker-bar';
import { LIFT } from './shop-room';
import { ShopScene } from './shop-scene';
import { phoneCanvas } from './three.fake';

let s: ShopScene;
const events: string[] = [];
const DT = 1 / 30;
const until = (id: string | undefined, pick = 0) => {
  for (let i = 0; i < 6000 && s.talk?.beat?.id !== id; i++) {
    const c = s.talk?.choices;
    if (c?.length) s.answer(c[Math.min(pick, c.length - 1)].id);
    s.step(DT);
  }
  expect(s.talk?.beat?.id).toBe(id);
};
const at = (who: string) => s.who(who).group.position;

describe('the bikers’ shop in the story', () => {
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    s = new ShopScene(phoneCanvas(), { autoplay: false, phone: true });
    s.onTale = (e) => events.push(e.type === 'tune' ? e.tune : e.type);
    s.finish();
    s.frame(DT);
    await s.ready;
  }, 120_000);
  afterAll(() => {
    s.dispose();
    vi.unstubAllGlobals();
  });

  it('you walk in while he grinds at his bench', () => {
    const [you, him] = [at('you').clone(), at('mechanic').clone()];
    for (let i = 0; i < 60; i++) s.step(DT);
    expect(at('you').distanceTo(you)).toBeGreaterThan(1);
    expect(at('mechanic').distanceTo(him)).toBe(0);
    expect(events).toContain('grind');
  });
  it('he comes over when he sees your bike, and it coughs for him three times', () => {
    until('heart');
    expect(at('mechanic').x).toBeCloseTo(-0.75);
    expect(events.filter((e) => e === 'cough')).toHaveLength(3);
  });
  it('builds what you asked for: another bike stands on the lift', () => {
    const shown = () =>
      s.inside.children.filter(
        (o) =>
          !(o instanceof THREE.Mesh) &&
          o.visible &&
          Math.hypot(o.position.x - LIFT.at[0] + 0.25, o.position.z - LIFT.at[1]) < 0.05,
      );
    const [old] = shown();
    until('work', 0);
    until('done');
    s.step(DT);
    expect(events).toContain('fast');
    expect(s.now().tune).toBe('fast');
    expect(shown()).toHaveLength(1);
    expect(shown()[0]).not.toBe(old);
    expect(s.camera.position.length()).toBeLessThan(8 * SIZE);
  });
  it('lets you go once', () => {
    until(undefined);
    s.step(DT);
    expect(events.filter((e) => e === 'over')).toHaveLength(1);
  });
});
