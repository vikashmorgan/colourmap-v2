import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('three', async (original) => (await import('./three.fake')).fakeThree(original as never));
vi.mock('@/components/jazz/skins', async (original) => ({
  ...(await original<typeof import('@/components/jazz/skins')>()),
  roomLight: () => null,
}));

import * as THREE from 'three';
import { later } from '@/components/space/slices';
import type { Beat } from '@/lib/art/talk';
import { StageScene, type View } from './stage';
import { phoneCanvas } from './three.fake';

const view: View = (s) => ({ at: [0, 1, 3 + s], look: [0, 1, 0], fov: 50 });
class Bare extends StageScene<{ n: number }> {
  beats: (string | null)[] = [];
  acted = 0;
  protected build() {
    later(() => {
      const lamp = new THREE.SpotLight();
      lamp.castShadow = true;
      const live = lamp.clone();
      live.name = 'live';
      this.scene.add(lamp, live);
    });
    later(() =>
      this.begin([
        { id: 'film', hold: 1, to: 'end' },
        { id: 'end', hold: 1 },
      ] as Beat[]),
    );
  }
  protected act() {
    this.acted++;
  }
  protected watch() {
    return { view, s: 0 };
  }
  protected onBeat(b: Beat | null) {
    this.beats.push(b?.id ?? null);
    if (!b) this.talk = null;
  }
  protected extra() {
    return { n: 1 };
  }
}
let s: Bare;
const make = () =>
  new Bare(
    phoneCanvas(),
    { size: 2, eye: [0, 1, 0], far: 50, exposure: 1, dark: '#120805' },
    { autoplay: false, phone: true },
  );
afterEach(() => s.dispose());

describe('a room where something happens', () => {
  it('shows nothing before it is built and its shaders are made', async () => {
    s = make();
    const told = vi.fn();
    s.onStatus = told;
    s.finish();
    expect(told).not.toHaveBeenCalled();
    s.frame(0.02);
    expect(vi.mocked(s.renderer.render)).not.toHaveBeenCalled();
    await s.ready;
    s.frame(0.02);
    expect(vi.mocked(s.renderer.render)).toHaveBeenCalled();
    expect(told).toHaveBeenCalledTimes(1);
    expect(told).toHaveBeenCalledWith({ n: 1, talk: null, film: true });
  });
  it('stands in the size of the game, not of the room', () => {
    s = make();
    s.finish();
    s.step(0);
    expect(s.camera.position.toArray()).toEqual([0, 2, 6]);
    expect(() => s.who('nobody')).toThrow(/nobody/);
    expect(s.speaks()).toBeNull();
  });
  it('skips a film, and only a film', () => {
    s = make();
    s.finish();
    s.skip();
    expect(s.beats).toEqual(['film', 'end']);
    s.skip();
    expect(s.beats.at(-1)).toBeNull();
    s.skip();
    expect(s.now().film).toBe(false);
  });
  it('draws the shadow of a lamp that hangs still only once', () => {
    s = make();
    s.finish();
    const lamps = s.scene.children.filter((o) => o instanceof THREE.SpotLight);
    expect(lamps.map((l) => (l as THREE.SpotLight).shadow.autoUpdate)).toEqual([false, true]);
  });
});
