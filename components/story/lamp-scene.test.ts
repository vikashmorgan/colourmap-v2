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

import * as THREE from 'three';
import { AIR } from '@/components/space/mars-air';
import { LIFE } from '@/lib/art/lizard-ride';
import {
  alongRoad,
  LAMP_FILM_TIME,
  type LampEvent,
  MARKS,
  onRoad,
  POSTMAN_AT,
  ROOF,
  SWITCHES,
  YARD,
} from '@/lib/art/red-lamp';
import { LampScene, type LampStatus } from './lamp-scene';

vi.setConfig({ testTimeout: 120_000 });

let s: LampScene;
const told: LampEvent[] = [];
const seen: LampStatus[] = [];
beforeAll(() => {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 800;
  s = new LampScene(canvas, { autoplay: false, rand: () => 0.5, who: 'yellow' });
  s.onTale = (e) => told.push(e);
  s.onStory = (x) => seen.push(x);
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
const men = () => {
  const out: string[] = [];
  s.scene.traverseVisible((o) => {
    if (['treads', 'bat', 'wrench', 'magpie', 'gunner'].includes(o.name)) out.push(o.name);
  });
  return out.sort();
};
const last = (type: LampEvent['type']) => told.findLast((e) => e.type === type);

// One mission, told in order: each test goes on where the one before stopped.
describe('the Red Lamp Station, played', () => {
  it('begins with the road and the lamp far down it, and nothing you press moves you', () => {
    run(1, { y: 1 });
    expect(s.now()).toMatchObject({ step: 'signs', film: 'far', goal: null });
    expect(s.now().line?.text).toContain('road');
    s.skip();
    expect(s.now().goal?.name).toBe('The red lamp');
    const { ahead } = alongRoad(s.ride.you.pos);
    run(2, { y: 1 });
    expect(alongRoad(s.ride.you.pos).ahead).toBeGreaterThan(ahead + 4);
  });

  it('lets nothing stand behind the station that is taller than its lamp', () => {
    const rings: THREE.Object3D[] = [];
    s.scene.traverse((o) => {
      if (o.userData.fallenRing) rings.push(o);
    });
    expect(rings).toHaveLength(1);
    expect(rings[0].visible).toBe(false);
  });

  it('has the scorpion come up out of the road, a strong one', () => {
    put(onRoad(MARKS.stinger + 1));
    run(3);
    expect(s.now().step).toBe('stinger');
    expect(s.ride.crabs.map((c) => c.kind)).toEqual(['scorpion']);
    expect(s.now().foe).toEqual({ name: 'The road', life: 1 });
    s.ride.crabs[0].hp /= 2;
    expect(s.now().foe?.life).toBeCloseTo(0.5);
    beat();
    run(4);
    expect(s.now().step).toBe('toll');
  });

  it('looks round where something is not right, then hears somebody call', () => {
    put(onRoad(MARKS.look - 1));
    // Held down before the film and never let go: it walks you on when the film is over.
    s.pad = { x: 0, y: 1, fire: false };
    for (let t = 0; t < 1.5; t += 0.1) s.step(0.1);
    expect(s.now().film).toBe('look');
    for (let t = 0; t < LAMP_FILM_TIME.look; t += 0.1) s.step(0.1);
    expect(s.now()).toMatchObject({ film: null, goal: { name: 'Somebody is hurt' } });
    const { ahead } = alongRoad(s.ride.you.pos);
    for (let t = 0; t < 2; t += 0.1) s.step(0.1);
    expect(alongRoad(s.ride.you.pos).ahead).toBeGreaterThan(ahead + 4);
  });

  it('kneels by the postman, who speaks; nobody else is there to see', () => {
    put(POSTMAN_AT);
    run(1);
    expect(s.now().talk).toMatchObject({ who: 'postman', id: 'help' });
    expect(men()).toEqual([]);
    expect(s.speaks()).not.toBeNull();
    // A long line comes in parts, and the answers with the last of them.
    expect(s.now().talk?.choices).toBeUndefined();
    s.next();
    run(0.3);
    expect(s.now().talk?.choices).toHaveLength(3);
    s.answer('who');
    run(0.3);
    expect(s.now().talk?.id).toBe('who');
  });

  it('has his gun at your head, then two who hold you while he talks', () => {
    while (s.now().talk?.id !== 'gun') run(0.5);
    run(0.5);
    // One of them hides still, though you know where.
    expect(men()).toEqual(['bat', 'magpie', 'treads', 'wrench']);
    while (s.now().talk?.id !== 'toll') run(0.5);
    run(0.5);
    expect(men()).toEqual(['bat', 'gunner', 'magpie', 'treads', 'wrench']);
    // What they held is out of their hands: they need both for you.
    const bat = s.scene.getObjectByName('bat') as THREE.Object3D;
    let shown = false;
    bat.traverseVisible((o) => {
      if (o.userData.part === 'weapon') shown = true;
    });
    expect(shown).toBe(false);
    const { pos } = s.ride.you;
    const was = [...pos];
    run(1, { y: 1, x: 1 });
    expect(s.ride.you.pos).toEqual(was);
    expect(s.roll()).toBe(false);
  });

  it('ends with a button that waits for you: the Pulse, then the kick', () => {
    for (let i = 0; i < 200 && s.now().talk; i++) {
      const { choices } = s.now().talk ?? {};
      if (choices) s.answer(choices[choices.length - 1].id);
      else s.next();
      run(0.4);
    }
    expect(s.now()).toMatchObject({ held: true, talk: null });
    run(2);
    expect(s.now().prompt).toBe('pulse');
    run(20);
    expect(s.now().prompt).toBe('pulse');
    s.press();
    expect(s.now().film).toBe('pulse');
    run(LAMP_FILM_TIME.pulse + 1);
    expect(s.now().prompt).toBe('kick');
    s.press();
    run(LAMP_FILM_TIME.kick + 0.3);
    expect(s.now()).toMatchObject({ film: null, held: false });
    const kinds = s.ride.crabs.map((c) => c.kind);
    expect(kinds[0]).toBe('treads');
    expect(kinds.length).toBeGreaterThan(2);
    expect(s.now().foe?.name).toBe('Treads');
  });

  it('has no sword to change to on this road', () => {
    for (let i = 0; i < 4; i++) expect(s.swapGun()).not.toBe('saber');
  });

  it('puts you back in the fight when you lose it, not in the talk', () => {
    s.ride.life = 0;
    run(0.5);
    expect(s.now().lost).toBe(true);
    s.retry();
    run(0.5);
    expect(s.now()).toMatchObject({ lost: false, talk: null, step: 'toll' });
    expect(s.now().life).toBeGreaterThan(LIFE / 2);
    expect(s.ride.crabs[0].kind).toBe('treads');
  });

  it('finds the key on Treads, and asks what you do with the postman', () => {
    beat();
    run(3);
    expect(s.now().film).toBe('key');
    run(1);
    // One Treads, sat up against the truck; the others lie where they fell, or are gone.
    expect(men().filter((m) => m === 'treads')).toHaveLength(1);
    expect(s.scene.getObjectByName('key')?.visible).toBe(true);
    s.skip();
    run(0.3);
    expect(s.now()).toMatchObject({ asks: true });
    s.decide('saved');
    expect(last('fate')).toEqual({ type: 'fate', fate: 'saved' });
    expect(s.now()).toMatchObject({ step: 'yard', asks: false });
    run(1);
    expect(s.now().line?.text).toContain('squeak');
  });

  it('has the rest of them in the yard, then three switches that light the tower', () => {
    put(YARD);
    run(1);
    expect(s.ride.crabs.length).toBeGreaterThan(2);
    beat();
    run(3);
    expect(s.now().step).toBe('lamps');
    run(0.5);
    // The postman you saved has the pumps running.
    expect(last('lit')).toEqual({ type: 'lit', n: 1 });
    for (const w of SWITCHES.slice(1)) {
      put(w.at);
      run(0.3);
    }
    expect(s.now().film).toBe('lit');
    s.skip();
  });

  it('has the chief on the roof, and you both stay on it', () => {
    expect(s.now()).toMatchObject({ step: 'mast', film: 'roof' });
    s.skip();
    run(0.5);
    expect(s.now().foe?.name).toContain('chief');
    run(4, { y: 1 });
    const [x, z] = s.ride.you.pos;
    expect(Math.hypot(x - ROOF.at[0], z - ROOF.at[1])).toBeLessThanOrEqual(ROOF.out);
    expect(s.ride.you.y).toBeGreaterThan(s.world.land.floor(...YARD) - 1);
    s.ride.life = LIFE;
    beat();
    run(3);
    expect(s.now()).toMatchObject({ step: 'bike', film: 'free' });
  });

  it('frees the old bird, who has something under a sheet, and rides out with you', () => {
    run(12);
    expect(s.scene.getObjectByName('sheet')?.visible).toBe(true);
    expect(s.now().line?.who).toBe('The old biker');
    s.skip();
    run(1);
    expect(s.now().film).toBe('ride');
    run(LAMP_FILM_TIME.ride);
    expect(last('done')).toBeDefined();
    expect(s.tale.done).toBe(true);
  });

  it('never has another number of lights, and puts the hour back when it goes', () => {
    expect(lights.size).toBe(1);
    expect(seen.length).toBeGreaterThan(50);
    expect(AIR.uLate.value).toBeGreaterThan(0);
  });
});
