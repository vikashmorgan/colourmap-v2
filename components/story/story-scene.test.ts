import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    toneMappingExposure = 1;
    domElement = document.createElement('canvas');
    setPixelRatio() {}
    setSize() {}
    forceContextLoss() {}
    debug = { checkShaderErrors: true };
    compileAsync = () => Promise.resolve();
    render() {}
    dispose() {}
  }
  class FakePmrem {
    fromScene() {
      return { texture: new three.Texture() };
    }
    dispose() {}
  }
  return { ...three, WebGLRenderer: FakeRenderer, PMREMGenerator: FakePmrem };
});

vi.mock('@/components/ride/lizard-men', { spy: true });

import * as THREE from 'three';
import { buildLizardMan } from '@/components/ride/lizard-men';
import { AIR } from '@/components/space/mars-air';
import { MARS_DAY } from '@/lib/art/mars-night';
import { CAMP, type DesertEvent, FILM_TIME, GAP, RADIO, ROAM, TALK } from '@/lib/art/story';
import { StoryScene, type StoryStatus } from './story-scene';

vi.setConfig({ testTimeout: 120_000 });

let s: StoryScene;
const told: DesertEvent[] = [];
const seen: StoryStatus[] = [];
const roars: number[] = [];
const hit = vi.fn();
const answered = vi.fn();
beforeAll(() => {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 800;
  s = new StoryScene(canvas, { autoplay: false, rand: () => 0.5, who: 'yellow' });
  s.onTale = (e) => told.push(e);
  s.onStory = (x) => seen.push(x);
  s.onRoar = (k) => roars.push(k);
  s.onHit = hit;
  s.onAnswer = answered;
}, 120_000);
afterAll(() => s.dispose());

/** How many lights there have been at once: with another number every shader is made again. */
const lights = new Set<number>();
const run = (secs: number, pad = {}) => {
  for (let t = 0; t < secs; t += 0.1) {
    s.pad = { x: 0, y: 0, fire: false, ...pad };
    s.step(0.1);
    let n = 0;
    s.scene.traverseVisible((o) => {
      if (o instanceof THREE.Light) n++;
    });
    lights.add(n);
  }
};
const put = (at: readonly [number, number]) => {
  s.ride.you.pos = [at[0], at[1]];
  s.ride.you.y = s.world.land.floor(...at);
};
/** Everything that stands takes one blow too many. */
const beat = () => {
  for (const c of s.ride.crabs) if (c.state !== 'pop') Object.assign(c, { state: 'pop', since: 0 });
};

// One story, told in order: each test goes on where the one before stopped.
describe('the opening, drawn', () => {
  it('comes down loudly, with you out of sight, and hits the sand once', () => {
    expect(s.tale.film?.id).toBe('crash');
    run(FILM_TIME.crash - 1);
    expect(seen.at(-1)).toMatchObject({ film: 'crash', goal: null });
    expect(Math.max(...roars)).toBe(1);
    expect(roars.at(-1)).toBe(0);
    expect(hit).toHaveBeenCalledOnce();
    const c = s.camera.position;
    expect(c.y).toBeGreaterThan(s.world.land.floor(c.x, c.z));
  });

  it('wakes you by the wreck, and hides the golden eggs of the ride', () => {
    run(1.5);
    expect(s.tale.film?.id).toBe('wake');
    expect(s.world.group.getObjectByName('eggs')?.visible).toBe(false);
    s.skip();
    // The dead radio before you comes on, and is dark again once he has played.
    const dial = s.scene.getObjectByName('dial') as THREE.Object3D;
    run(5);
    expect(s.tale.film?.id).toBe('radio');
    expect(dial.visible).toBe(true);
    const { pos } = s.ride.you;
    expect(Math.hypot(pos[0] - RADIO[0], pos[1] - RADIO[1])).toBeLessThan(5);
    const toRadio = s.ride.you.yaw;
    run(8);
    expect(dial.visible).toBe(false);
    s.skip();
    run(0.2);
    expect(s.ride.you.yaw).not.toBeCloseTo(toRadio, 1);
    expect(seen.at(-1)).toMatchObject({ goal: null, task: 'Walk, any way you like' });
    expect(s.scene.getObjectByName('marker')?.parent?.visible).toBe(false);
    const from = [...s.ride.you.pos];
    run(2, { y: 1 });
    expect(Math.hypot(s.ride.you.pos[0] - from[0], s.ride.you.pos[1] - from[1])).toBeGreaterThan(3);
  });

  it('shows the wide view after a long quiet walk, then sends what lives in the sand', () => {
    for (let i = 0; i < 90 && !s.tale.film; i++) run(1, { y: 1 });
    expect(s.tale.film?.id).toBe('vista');
    expect(s.tale.walked).toBeGreaterThanOrEqual(ROAM.view);
    expect(s.ride.crabs).toHaveLength(0);
    s.skip();
    run(9);
    expect(s.ride.crabs.map((c) => c.kind)).toEqual(['scorpion']);
    const fell = [...s.ride.you.pos];
    s.ride.life = 0;
    run(0.3);
    expect(seen.at(-1)?.lost).toBe(true);
    s.retry();
    run(0.2);
    expect(seen.at(-1)).toMatchObject({ lost: false, step: 'sand', life: 100 });
    expect(s.ride.crabs).toHaveLength(0);
    // Again from where you fell, not from somewhere else.
    const { pos } = s.ride.you;
    expect(Math.hypot(pos[0] - fell[0], pos[1] - fell[1])).toBeLessThan(2);
  });

  it('springs the ambush, never with more of them up than may be', () => {
    s.ride.crabs = [];
    (s as unknown as { enter: (x: string) => void }).enter('ambush');
    // Far from their camp, and not on the way to it.
    put([-900, 2560]);
    run(0.2);
    expect(s.tale.film).toBeNull();
    s.tale.walked = ROAM.quiet;
    run(0.2);
    expect(s.tale.film?.id).toBe('rise');
    run(FILM_TIME.rise);
    let most = 0;
    for (let i = 0; i < 60 && s.tale.step === 'ambush'; i++) {
      run(1);
      most = Math.max(most, s.ride.crabs.filter((c) => c.state !== 'pop').length);
      s.ride.life = 100;
      if (s.tale.step === 'ambush') beat();
    }
    expect(most).toBeGreaterThan(1);
    expect(most).toBeLessThanOrEqual(4);
    expect(s.tale.step).toBe('chief');
  });

  it('lets the chief put you down, asks who you are, and takes you home', () => {
    run(FILM_TIME.chief + 0.3);
    expect(s.ride.crabs.map((c) => c.kind)).toContain('chief');
    s.ride.life = 0;
    run(0.2);
    expect(s.tale.film?.id).toBe('talk');
    vi.mocked(buildLizardMan).mockClear();
    s.skip();
    expect(s.tale.film?.id).toBe('talk');
    expect(seen.at(-1)?.line).toMatchObject({ who: 'The chief', text: TALK.asks[0] });
    run(5);
    expect(seen.at(-1)?.asks).toBe(true);
    s.say('unknown');
    s.say('neither');
    expect(answered.mock.calls).toEqual([['unknown']]);
    run(1);
    expect(seen.at(-1)).toMatchObject({ asks: false, line: { text: TALK.replies.unknown } });
    run(5);
    expect(seen.at(-1)?.line?.text).toBe(TALK.comes);
    run(6);
    expect(s.tale.film?.id).toBe('camp');
    // Everybody at the camp was made during the talk, one at a time, so that the cut does not stop.
    expect(vi.mocked(buildLizardMan)).toHaveBeenCalledTimes(
      s.scene.children.filter((o) => /^(lizardman|chief)$/.test(o.name)).length,
    );
  });

  it('has them all at their fire, and the chief shows you where to go', () => {
    s.skip();
    run(0.2);
    expect(seen.at(-1)?.goal?.name).toBe('Their fire');
    expect(s.ride.crabs).toEqual([]);
    // People live here: some stand, and somebody walks about.
    const men = () => s.scene.children.filter((o) => o.name === 'lizardman').map((o) => o.position);
    const was = men().map((p) => p.clone());
    expect(was.length).toBeGreaterThanOrEqual(6);
    run(3);
    const moved = men().filter((p, i) => p.distanceTo(was[i]) > 0.5);
    expect(moved.length).toBeGreaterThan(0);
    expect(moved.length).toBeLessThan(was.length);
    // The mark lies beside the fire.
    const mark = s.scene.getObjectByName('marker')?.parent as THREE.Object3D;
    expect(mark.visible).toBe(true);
    expect(Math.hypot(mark.position.x - CAMP[0], mark.position.z - CAMP[1])).toBeLessThan(6.5);
    put(CAMP);
    run(0.2);
    expect(s.tale.film?.id).toBe('lights');
    // Nobody stands in the fire, you least of all.
    const { pos } = s.ride.you;
    expect(Math.hypot(pos[0] - CAMP[0], pos[1] - CAMP[1])).toBeGreaterThan(3);
    run(FILM_TIME.lights + 0.2);
    expect(s.tale.film?.id).toBe('gap');
    // You turn to where you go next.
    const to = Math.atan2(GAP[0] - s.ride.you.pos[0], GAP[1] - s.ride.you.pos[1]);
    expect(Math.cos(s.ride.you.yaw - to)).toBeGreaterThan(0.99);
  });

  it('gets dark on the way to the canyon, and ends there', () => {
    s.skip();
    run(12);
    expect(AIR.uLate.value).toBeGreaterThan(0.6);
    expect(seen.at(-1)?.goal?.name).toBe('The canyon');
    put(GAP);
    run(0.2);
    expect(s.tale.film?.id).toBe('arrive');
    run(FILM_TIME.arrive + 0.2);
    expect(told.at(-1)).toEqual({ type: 'step', step: 'outpost' });
  });

  it('tells its own evening, whatever the hour on Mars', () => {
    const { day, sunset } = MARS_DAY;
    const clock = vi.spyOn(Date, 'now').mockReturnValue((day + sunset + 60) * 1000);
    s.frame(1 / 30);
    expect(AIR.uNight.value).toBe(0);
    clock.mockRestore();
  });

  it('has somebody standing on the rocks over it', () => {
    expect(s.scene.getObjectByName('watcher')?.visible).toBe(true);
  });

  it('has the mountain with the red light standing where the chief points', () => {
    expect(s.scene.getObjectByName('red light')).toBeTruthy();
  });

  it('says nothing to an answer nobody asked for', () => {
    s.say('neither');
    expect(answered).toHaveBeenCalledOnce();
  });

  it('never stopped to make its shaders again: the lights stayed the same in number', () => {
    expect([...lights]).toHaveLength(1);
  });

  it('starts once its shaders are made, unless you have left by then', async () => {
    const start = vi.spyOn(s, 'start').mockImplementation(() => {});
    await s.open();
    expect(start).toHaveBeenCalledOnce();
    const leaving = s.open();
    s.gone = true;
    await leaving;
    expect(start).toHaveBeenCalledOnce();
  });
});

it('has guns and no light blade yet', () => {
  const held = [s.swapGun(), s.swapGun(), s.swapGun(), s.swapGun()];
  expect(new Set(held)).toEqual(new Set(['ray', 'machine']));
});

it('gives the day back when it is gone', () => {
  s.dispose();
  expect(AIR.uLate.value).toBe(0);
});
