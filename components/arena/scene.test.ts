import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene graph and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    shadowMap = { enabled: false, type: 0 };
    toneMapping = 0;
    toneMappingExposure = 1;
    setPixelRatio() {}
    setSize() {}
    render() {}
    dispose() {}
    domElement = document.createElement('canvas');
    forceContextLoss() {}
  }
  class FakePmrem {
    fromScene() {
      return { texture: new three.Texture() };
    }
    dispose() {}
  }
  return { ...three, WebGLRenderer: FakeRenderer, PMREMGenerator: FakePmrem };
});

import { ENEMY_GROUPS, WAVE_HEAL } from '@/lib/art/arena';
import type { DeltaId } from '@/lib/art/delta';
import type { FightEvent } from '@/lib/art/melee';

import { ARENA_RADIUS } from '@/lib/art/melee';

import {
  ArenaScene,
  type ArenaStatus,
  CREST_WINS,
  ENEMY_GATES,
  gatesForWave,
  gild,
  sandTexture,
  stormWave,
  WAVE_GAP,
  YOUR_GATE,
  YOUR_SPOT,
} from './scene';

/** A ring with no lineup (the waves) unless one is given. */
function make(watch = false, lineup: DeltaId[] = []) {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;
  const scene = new ArenaScene(canvas, { autoplay: false, watch });
  const statuses: ArenaStatus[] = [];
  const events: FightEvent[] = [];
  scene.onStatus = (s) => statuses.push(s);
  scene.onEvent = (e) => events.push(e);
  scene.setOpponents({ kinds: [...ENEMY_GROUPS], lineup });
  scene.reset(watch);
  return { scene, statuses, events };
}

const run = (s: ArenaScene, secs: number) => {
  for (let t = 0; t < secs; t += 1 / 60) s.frame(1 / 60);
};

type Peek = {
  bodies: { f: { id: string; x: number; z: number; state: string }; enter: unknown }[];
  gates: { angle: number; open: number }[];
};
const peek = (s: ArenaScene) => s as unknown as Peek;

/** Lets everyone finish walking in through the gates. */
const arrive = (s: ArenaScene) => {
  for (let i = 0; i < 60 * 8 && peek(s).bodies.some((b) => b.enter); i++) s.frame(1 / 60);
};

describe('ArenaScene', () => {
  it('puts you in the ring at full health against the first wave', () => {
    const { scene, statuses } = make();
    const st = statuses.at(-1);
    expect(st?.you).toEqual({ hp: 250, maxHp: 250, kills: 0 });
    expect(st?.left).toEqual({ player: 1, goblins: 2 });
    expect(st?.wave).toBe(1);
    expect(st?.waveComing).toBe(false);
    scene.dispose();
  });

  it('sends the next, bigger wave once one is cleared, and gives you some health back', () => {
    const { scene, statuses } = make();
    const bodies = () =>
      (scene as unknown as { bodies: { f: { id: string; hp: number; state: string } }[] }).bodies;
    for (const b of bodies()) if (b.f.id !== 'you') Object.assign(b.f, { hp: 0, state: 'dead' });
    const you = bodies().find((b) => b.f.id === 'you');
    if (you) you.f.hp = 40;
    scene.frame(1 / 60);
    // Three upgrade cards come up, and the next wave waits for your pick.
    const offer = statuses.at(-1)?.offer ?? [];
    expect(offer).toHaveLength(3);
    expect(new Set(offer).size).toBe(3);
    expect(statuses.at(-1)?.waveComing).toBe(false);
    run(scene, WAVE_GAP + 0.1);
    expect(statuses.at(-1)?.wave).toBe(1);
    // Pick one that leaves your health alone (not plating, not mend).
    const card = offer.find((id) => id !== 'plating' && id !== 'mend') ?? offer[0];
    scene.pick(card);
    expect(statuses.at(-1)?.offer).toBeNull();
    expect(statuses.at(-1)?.upgrades).toEqual([card]);
    scene.frame(1 / 60);
    expect(statuses.at(-1)?.waveComing).toBe(true);
    run(scene, WAVE_GAP + 0.1);
    const st = statuses.at(-1);
    expect(st?.wave).toBe(2);
    expect(st?.waveComing).toBe(false);
    // The wave heal, plus a little slow regeneration while you chose.
    expect(st?.you?.hp).toBeGreaterThanOrEqual(40 + Math.round(250 * WAVE_HEAL));
    expect(st?.you?.hp).toBeLessThan(40 + Math.round(250 * WAVE_HEAL) + 5);
    // The fallen are cleared away; three fresh enemies come in.
    expect(bodies().filter((b) => b.f.id !== 'you')).toHaveLength(3);
    scene.dispose();
  });

  it('walks you in through your gate while the first wave marches in through theirs', () => {
    const { scene, statuses } = make();
    const you = () => peek(scene).bodies.find((b) => b.f.id === 'you');
    // You start outside the wall, behind your gate.
    expect(Math.hypot(you()?.f.x ?? 0, you()?.f.z ?? 0)).toBeGreaterThan(ARENA_RADIUS);
    expect(statuses.at(-1)?.arriving).toBe(true);
    // Keys do nothing until you are in.
    scene.keyDown('KeyJ');
    run(scene, 0.5);
    expect(you()?.f.state).toBe('idle');
    const yours = peek(scene).gates.find((g) => g.angle === YOUR_GATE);
    const theirs = peek(scene).gates.find((g) => g.angle === gatesForWave(1)[0]);
    expect(yours?.open).toBeGreaterThan(0.5);
    expect(theirs?.open).toBeGreaterThan(0);
    arrive(scene);
    expect(you()?.f.x).toBeCloseTo(YOUR_SPOT.x);
    expect(you()?.f.z).toBeCloseTo(YOUR_SPOT.z);
    expect(statuses.at(-1)?.arriving).toBe(false);
    for (const b of peek(scene).bodies) expect(Math.hypot(b.f.x, b.f.z)).toBeLessThan(ARENA_RADIUS);
    // The gates drop again behind them.
    run(scene, 2);
    expect(peek(scene).gates.every((g) => g.open < 0.05)).toBe(true);
    scene.dispose();
  });

  it('opens one gate for the early waves, then two, then three, and three for a boss', () => {
    expect(ENEMY_GATES).toHaveLength(5);
    expect(ENEMY_GATES).not.toContain(YOUR_GATE);
    expect(gatesForWave(1)).toEqual([ENEMY_GATES[0]]);
    for (const n of [2, 3]) expect(gatesForWave(n)).toHaveLength(1);
    for (const n of [4, 6, 7]) expect(new Set(gatesForWave(n)).size).toBe(2);
    for (const n of [8, 12]) expect(new Set(gatesForWave(n)).size).toBe(3);
    expect(gatesForWave(5, true)).toHaveLength(3);
    // Waves move round the ring rather than always using the same gate.
    expect(new Set([2, 3, 4, 6].map((n) => gatesForWave(n)[0])).size).toBeGreaterThan(1);
    for (const n of [1, 5, 9, 13])
      for (const g of gatesForWave(n)) expect(ENEMY_GATES).toContain(g);
  });

  it('blows a sandstorm every third wave, never on a boss wave', () => {
    expect([1, 2, 3, 4, 5, 6].map((n) => stormWave(n, false))).toEqual([
      false,
      false,
      true,
      false,
      false,
      true,
    ]);
    expect(stormWave(15, true)).toBe(false);
  });

  it('leaves you out in Watch, where the enemy teams fight each other', () => {
    const { scene, statuses } = make(true);
    expect(statuses.at(-1)?.you).toBeNull();
    expect(statuses.at(-1)?.wave).toBeNull();
    expect(Object.keys(statuses.at(-1)?.left ?? {}).sort()).toEqual([
      'cacti',
      'goblins',
      'lizards',
      'robots',
    ]);
    scene.dispose();
  });

  it('fights on its own: the teams meet and blows land', () => {
    const { scene, events } = make(true);
    run(scene, 8);
    expect(events.length).toBeGreaterThan(0);
    expect(events.some((e) => e.kind === 'hit' || e.kind === 'block' || e.kind === 'down')).toBe(
      true,
    );
    scene.dispose();
  });

  it('moves you with the keys and the touch stick', () => {
    const { scene } = make();
    arrive(scene);
    const you = () =>
      (scene as unknown as { bodies: { f: { id: string; x: number; z: number } }[] }).bodies.find(
        (b) => b.f.id === 'you',
      )?.f;
    const z0 = you()?.z ?? 0;
    scene.keyDown('KeyW');
    run(scene, 0.5);
    scene.keyUp('KeyW');
    expect(you()?.z ?? 0).toBeLessThan(z0 - 1);
    const x0 = you()?.x ?? 0;
    scene.pad.mx = 1;
    run(scene, 0.5);
    scene.pad.mx = 0;
    expect(you()?.x ?? 0).toBeGreaterThan(x0 + 1);
    scene.dispose();
  });

  it('starts your attack from a key or a button', () => {
    const { scene } = make();
    arrive(scene);
    const you = () =>
      (
        scene as unknown as { bodies: { f: { id: string; state: string; attack: string } }[] }
      ).bodies.find((b) => b.f.id === 'you')?.f;
    scene.keyDown('KeyJ');
    scene.frame(1 / 60);
    expect(you()?.state).toBe('windup');
    run(scene, 1.5);
    Object.assign(you() ?? {}, { state: 'idle' });
    Object.assign(scene, { hitStop: 0 });
    scene.press('heavy');
    scene.frame(1 / 60);
    expect(you()?.attack).toBe('heavy');
    scene.dispose();
  });

  it('runs your slashes into a combo when you keep pressing', () => {
    const { scene } = make();
    arrive(scene);
    type B = { f: { id: string; state: string; combo: number; x: number; z: number } };
    const bodies = () => (scene as unknown as { bodies: B[] }).bodies;
    // Clear the enemies away so nothing interrupts.
    for (const b of bodies()) if (b.f.id !== 'you') Object.assign(b.f, { state: 'dead' });
    const you = bodies().find((b) => b.f.id === 'you');
    if (!you) throw new Error('no you');
    const seen = new Set<number>();
    for (let i = 0; i < 60 * 4; i++) {
      if (i % 6 === 0) scene.press('slash');
      Object.assign(scene, { hitStop: 0 });
      scene.frame(1 / 60);
      if (you.f.state === 'windup') seen.add(you.f.combo);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4]);
    scene.dispose();
  });

  it('leaves marks in the sand as fighters move, which fade away', () => {
    const { scene } = make();
    arrive(scene);
    const prints = (scene as unknown as { prints: { showing: number } }).prints;
    const before = prints.showing;
    scene.keyDown('KeyW');
    run(scene, 1);
    scene.keyUp('KeyW');
    expect(prints.showing).toBeGreaterThan(before);
    scene.reset(true);
    run(scene, 0.1);
    const p = (scene as unknown as { prints: { update(dt: number): void; showing: number } })
      .prints;
    p.update(10);
    expect(p.showing).toBe(0);
    scene.dispose();
  });

  it('marks enemy levels over their health bars and reports the strongest', () => {
    const { scene, statuses } = make(true);
    type B = { entry: { level: number; team: string }; bar: import('three').Group };
    const bodies = (scene as unknown as { bodies: B[] }).bodies;
    for (const b of bodies) {
      const pips = b.bar.children.filter((c) => c.name === 'levelPip').length;
      expect(pips).toBe(b.entry.level - 1);
    }
    run(scene, 0.1);
    const last = statuses[statuses.length - 1];
    expect(last.strongest.robots).toBe(3);
    expect(last.strongest.goblins).toBe(3);
    scene.dispose();
  });

  it('heals you slowly and shows it', () => {
    const { scene, statuses } = make();
    arrive(scene);
    type B = { f: { id: string; hp: number; hurt: number; state: string } };
    const bodies = (scene as unknown as { bodies: B[] }).bodies;
    for (const b of bodies) if (b.f.id !== 'you') b.f.state = 'dead';
    const you = bodies.find((b) => b.f.id === 'you');
    if (!you) throw new Error('no you');
    you.f.hp = 100;
    you.f.hurt = 5;
    run(scene, 1);
    expect(you.f.hp).toBeGreaterThan(101);
    expect(statuses[statuses.length - 1].you?.hp).toBeGreaterThan(101);
    scene.dispose();
  });

  it('keeps fire burning in the braziers', () => {
    const { scene } = make();
    run(scene, 0.5);
    expect((scene as unknown as { fire: { live: number } }).fire.live).toBeGreaterThan(50);
    scene.dispose();
  });

  it('shows an enemy wind-up as a glow, and hides it otherwise', () => {
    const { scene } = make();
    arrive(scene);
    type B = {
      f: { id: string; state: string; t: number; attack: string; think: number; landed: boolean };
      tell: import('three').Sprite | null;
    };
    const bodies = (scene as unknown as { bodies: B[] }).bodies;
    const foe = bodies.find((b) => b.f.id !== 'you');
    if (!foe?.tell) throw new Error('no tell');
    expect(bodies.find((b) => b.f.id === 'you')?.tell).toBeNull();
    Object.assign(foe.f, { state: 'idle', t: 0 });
    scene.frame(1 / 60);
    Object.assign(foe.f, { state: 'windup', t: 0, attack: 'heavy', landed: false, think: 99 });
    Object.assign(scene, { hitStop: 0 });
    scene.frame(1 / 60);
    if (foe.f.state === 'windup') expect(foe.tell.visible).toBe(true);
    Object.assign(foe.f, { state: 'stagger', t: 0 });
    Object.assign(scene, { hitStop: 0 });
    scene.frame(1 / 60);
    expect(foe.tell.visible).toBe(false);
    scene.dispose();
  });

  it('flies a fire bolt from a cast and opens your counter on a perfect block', () => {
    const { scene, statuses, events } = make();
    arrive(scene);
    const sc = scene as unknown as {
      bolts: unknown[];
      slowmo: number;
      react(e: FightEvent): void;
      bodies: { f: { id: string; counter: number } }[];
    };
    const foe = sc.bodies.find((b) => b.f.id !== 'you');
    if (!foe) throw new Error('no foe');
    sc.react({
      kind: 'cast',
      by: foe.f.id,
      on: 'you',
      x: 0,
      z: 0,
      damage: 0,
      heavy: false,
      yaw: 0,
    });
    expect(sc.bolts).toHaveLength(1);
    expect(events.at(-1)?.kind).toBe('cast');
    const you = sc.bodies.find((b) => b.f.id === 'you');
    if (!you) throw new Error('no you');
    you.f.counter = 1;
    sc.react({
      kind: 'block',
      by: foe.f.id,
      on: 'you',
      x: 0,
      z: 0,
      damage: 0,
      heavy: false,
      perfect: true,
    });
    expect(sc.slowmo).toBeGreaterThan(0);
    Object.assign(scene, { hitStop: 0 });
    scene.frame(1 / 60);
    expect(statuses.at(-1)?.counter).toBe(true);
    scene.dispose();
  });

  it('leaves a trail behind your blade while it cuts, and it fades', () => {
    const { scene } = make();
    arrive(scene);
    type Edgy = { f: { id: string; state: string }; edge: { trail: { length: number } } | null };
    const you = (scene as unknown as { bodies: Edgy[] }).bodies.find((b) => b.f.id === 'you');
    if (!you?.edge) throw new Error('your sword has no edge to trail');
    expect(you.edge.trail.length).toBe(0);
    Object.assign(scene, { hitStop: 0 });
    scene.keyDown('KeyJ');
    for (let i = 0; i < 60 && you.f.state !== 'swing'; i++) {
      Object.assign(scene, { hitStop: 0 });
      scene.frame(1 / 60);
    }
    scene.keyUp('KeyJ');
    expect(you.f.state).toBe('swing');
    Object.assign(scene, { hitStop: 0 });
    scene.frame(1 / 60);
    expect(you.edge.trail.length).toBeGreaterThan(0);
    Object.assign(you.f, { state: 'idle', t: 0 });
    for (let i = 0; i < 30; i++) {
      Object.assign(scene, { hitStop: 0 });
      Object.assign(you.f, { state: 'idle', t: 0 });
      scene.frame(1 / 60);
    }
    expect(you.edge.trail.length).toBe(0);
    scene.dispose();
  });

  it('gives you a shield that swings round to the front when you block', () => {
    const { scene } = make();
    arrive(scene);
    type Shieldy = {
      f: { id: string; yaw: number };
      shield: { mesh: import('three').Object3D } | null;
    };
    const you = (scene as unknown as { bodies: Shieldy[] }).bodies.find((b) => b.f.id === 'you');
    const mesh = you?.shield?.mesh;
    if (!you || !mesh) throw new Error('no shield');
    // Its face points along its own +z; compare with the way you face.
    const facing = () => {
      mesh.updateWorldMatrix(true, false);
      const n = new (mesh.position.constructor as typeof import('three').Vector3)(0, 0, 1);
      n.transformDirection(mesh.matrixWorld);
      return n.x * Math.sin(you.f.yaw) + n.z * Math.cos(you.f.yaw);
    };
    expect(facing()).toBeLessThan(0.6);
    scene.keyDown('KeyL');
    run(scene, 0.4);
    expect(facing()).toBeGreaterThan(0.9);
    scene.keyUp('KeyL');
    run(scene, 0.5);
    expect(facing()).toBeLessThan(0.6);
    scene.dispose();
  });

  it('flashes where a blow lands', () => {
    const { scene } = make(true);
    const flashes = (scene as unknown as { flashes: { group: import('three').Group } }).flashes;
    let lit = false;
    for (let i = 0; i < 60 * 8 && !lit; i++) {
      scene.frame(1 / 60);
      lit = flashes.group.children.some((c) => c.visible);
    }
    expect(lit).toBe(true);
    scene.dispose();
  });

  it('rolls you sideways with Q and E and hops you back with C', () => {
    const { scene } = make();
    arrive(scene);
    const you = () =>
      (
        scene as unknown as {
          bodies: { f: { id: string; state: string; dodgeMove: { kind: string; side: number } } }[];
        }
      ).bodies.find((b) => b.f.id === 'you')?.f;
    scene.keyDown('KeyQ');
    scene.frame(1 / 60);
    expect(you()?.state).toBe('dodge');
    expect(you()?.dodgeMove).toEqual({ kind: 'roll', side: -1 });
    run(scene, 1);
    Object.assign(you() ?? {}, { state: 'idle', dodgeReady: 0 });
    Object.assign(scene, { hitStop: 0 });
    scene.keyDown('KeyC');
    scene.frame(1 / 60);
    expect(you()?.dodgeMove.kind).toBe('hop');
    run(scene, 1);
    Object.assign(you() ?? {}, { state: 'idle', dodgeReady: 0 });
    Object.assign(scene, { hitStop: 0 });
    scene.press('right');
    scene.frame(1 / 60);
    expect(you()?.dodgeMove.side).toBe(1);
    scene.dispose();
  });

  it('has no sand picture to draw without a real canvas, and still builds the ring', () => {
    expect(sandTexture()).toBeNull();
  });

  it('stops drawing once disposed', () => {
    const { scene } = make();
    scene.dispose();
    expect(() => scene.frame(1 / 60)).not.toThrow();
  });
});

describe('Delta Clash', () => {
  const clear = (scene: ArenaScene) => {
    for (const b of peek(scene).bodies)
      if (b.f.id !== 'you') Object.assign(b.f, { hp: 0, state: 'dead' });
    scene.frame(1 / 60);
  };

  it('picks an upgrade card with the number keys', () => {
    const { scene, statuses } = make();
    clear(scene);
    const offer = statuses.at(-1)?.offer ?? [];
    scene.keyDown('Digit2');
    expect(statuses.at(-1)?.offer).toBeNull();
    expect(statuses.at(-1)?.upgrades).toEqual([offer[1]]);
    scene.dispose();
  });

  it('ignores a card that is not on offer', () => {
    const { scene, statuses } = make();
    scene.pick('edge');
    expect(statuses.at(-1)?.upgrades ?? []).toEqual([]);
    scene.dispose();
  });

  it('gives one of the two little crabs bigger eyes, higher up', () => {
    const { scene } = make(false, ['krabir']);
    const tops = (
      scene as unknown as {
        bodies: { entry: { model: { kind: string } }; view: { group: THREE.Group } }[];
      }
    ).bodies
      .filter((b) => b.entry.model.kind === 'crab')
      .map(({ view }) => {
        view.group.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(view.group);
        return box.max.y - box.min.y;
      })
      .sort((x, y) => x - y);
    expect(tops).toHaveLength(2);
    expect(tops[1]).toBeGreaterThan(tops[0] * 1.08);
    scene.dispose();
  });

  it('sends your lineup in one by one from wave 1, then the waves', () => {
    const { scene, statuses } = make(false, ['krabir', 'jim']);
    expect(statuses.at(-1)?.lineup).toEqual({ at: 1, ids: ['krabir', 'jim'] });
    // His bar comes up once he has walked in.
    expect(statuses.at(-1)?.boss).toBeNull();
    arrive(scene);
    scene.frame(1 / 60);
    let st = statuses.at(-1);
    expect(st?.boss?.title).toBe('Krabir the Crab Man');
    expect(st?.left.crabs).toBe(2);
    clear(scene);
    st = statuses.at(-1);
    expect(st?.bossBeaten).toBeNull();
    scene.pick(st?.offer?.[0] ?? 'edge');
    run(scene, WAVE_GAP + 0.1);
    expect(statuses.at(-1)?.lineup?.at).toBe(2);
    arrive(scene);
    scene.frame(1 / 60);
    expect(statuses.at(-1)?.boss?.title).toBe('Jim Bittar, the big owl');
    clear(scene);
    st = statuses.at(-1);
    expect(st?.bossBeaten).toBe('Jim Bittar, the big owl');
    expect(st?.offer).toHaveLength(3);
    // Then the free-for-all: wave 1 of the waves, no Delta Hero.
    scene.pick(st?.offer?.[0] ?? 'edge');
    run(scene, WAVE_GAP + 0.1);
    st = statuses.at(-1);
    expect(st?.bossBeaten).toBeNull();
    expect(st?.lineup).toBeNull();
    expect(st?.wave).toBe(1);
    expect(st?.left.delta ?? 0).toBe(0);
    scene.dispose();
  });

  it('brings only the opponents you chose', () => {
    const { scene, statuses } = make();
    scene.setOpponents({ kinds: ['cacti'], lineup: [] });
    scene.reset(false);
    expect(Object.keys(statuses.at(-1)?.left ?? {}).sort()).toEqual(['cacti', 'player']);
    scene.dispose();
  });

  it('crowns Rusty with the red crest after two fights won in a row, until Start again', () => {
    const { scene, statuses } = make();
    const head = () =>
      (
        peek(scene).bodies.find((b) => b.f.id === 'you') as unknown as {
          view: { joints: { head: { getObjectByName(n: string): unknown } } };
        }
      ).view.joints.head;
    expect(CREST_WINS).toBe(2);
    clear(scene);
    expect(statuses.at(-1)?.crest).toBeNull();
    expect(head().getObjectByName('crest')).toBeUndefined();
    scene.pick(statuses.at(-1)?.offer?.[0] ?? 'edge');
    run(scene, WAVE_GAP + 0.1);
    arrive(scene);
    clear(scene);
    expect(statuses.at(-1)?.crest).toBe('new');
    expect(head().getObjectByName('crest')).toBeDefined();
    scene.pick(statuses.at(-1)?.offer?.[0] ?? 'edge');
    run(scene, WAVE_GAP + 0.1);
    expect(statuses.at(-1)?.crest).toBe('on');
    scene.reset(false);
    expect(statuses.at(-1)?.crest).toBeNull();
    expect(head().getObjectByName('crest')).toBeUndefined();
    scene.dispose();
  });

  it('lets Ahmed call two weak golden guards in a fight at most, never past two helpers', () => {
    const { scene } = make(false, ['ahmed']);
    arrive(scene);
    const s = scene as unknown as {
      summonGuards(by: unknown): void;
      bodies: {
        f: { id: string; hp: number; state: string; boss: boolean };
        entry: { gilded?: boolean };
      }[];
    };
    const ahmed = s.bodies.find((b) => b.f.id === 'boss-ahmed');
    const guards = () => s.bodies.filter((b) => b.f.id.startsWith('guard-'));
    // With his two helpers standing, no guard comes.
    s.summonGuards(ahmed);
    expect(guards()).toHaveLength(0);
    for (const b of s.bodies)
      if (b.f.id !== 'you' && !b.f.boss) Object.assign(b.f, { hp: 0, state: 'dead' });
    s.summonGuards(ahmed);
    expect(guards()).toHaveLength(1);
    expect(guards()[0].entry.gilded).toBe(true);
    scene.frame(0.02);
    s.summonGuards(ahmed);
    expect(guards()).toHaveLength(2);
    // Beaten, they don't keep coming back.
    for (const g of guards()) Object.assign(g.f, { hp: 0, state: 'dead' });
    scene.frame(0.02);
    s.summonGuards(ahmed);
    expect(guards().filter((g) => g.f.state !== 'dead')).toHaveLength(0);
    scene.dispose();
  });

  it("pops a comic word when a hero's special goes off", () => {
    const { scene } = make(false, ['krabir']);
    arrive(scene);
    const krabir = peek(scene).bodies.find((b) => b.f.id === 'boss-krabir');
    const s = scene as unknown as {
      moveFx(e: unknown, by: unknown): void;
      comics: { count: number };
    };
    s.moveFx({ kind: 'move', move: 'slam', by: 'boss-krabir', x: 0, z: 0 }, krabir);
    expect(s.comics.count).toBe(1);
    run(scene, 1.3);
    expect(s.comics.count).toBe(0);
    scene.dispose();
  });

  it('gilds a body: plain metal turns gold, glowing parts stay', async () => {
    const THREE = await import('three');
    const g = new THREE.Group();
    const plain = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    const glow = new THREE.MeshStandardMaterial({ emissive: '#ff0000', emissiveIntensity: 1 });
    const eye = new THREE.Mesh(new THREE.BoxGeometry(), glow);
    g.add(plain, eye);
    gild(g);
    const gold = plain.material as InstanceType<typeof THREE.MeshStandardMaterial>;
    expect(gold.metalness).toBe(1);
    expect(gold.color.getHexString()).toBe(new THREE.Color('#e2b04a').getHexString());
    expect(eye.material).toBe(glow);
  });

  it('starts clean on Start again: wave 1, no upgrades', () => {
    const { scene, statuses } = make();
    clear(scene);
    scene.keyDown('Digit1');
    scene.reset(false);
    const st = statuses.at(-1);
    expect(st?.wave).toBe(1);
    expect(st?.upgrades).toEqual([]);
    expect(st?.offer).toBeNull();
    scene.dispose();
  });

  it('carries the DELTA CLASH sign over your gate', () => {
    const { scene } = make();
    const root = (scene as unknown as { scene: { getObjectByName(n: string): unknown } }).scene;
    expect(root.getObjectByName('deltaClash')).toBeDefined();
    scene.dispose();
  });

  it('reports the storm, the Matrix and a soaking', () => {
    const { scene, statuses } = make();
    arrive(scene);
    const you = peek(scene).bodies.find((b) => b.f.id === 'you')?.f as unknown as {
      matrix: number;
      slowed: number;
    };
    you.matrix = 2;
    you.slowed = 2;
    (scene as unknown as { storm: { target: number } }).storm.target = 1;
    scene.frame(1 / 60);
    const st = statuses.at(-1);
    expect(st?.matrix).toBe(true);
    expect(st?.soaked).toBe(true);
    expect(st?.storm).toBe(true);
    scene.dispose();
  });
});
