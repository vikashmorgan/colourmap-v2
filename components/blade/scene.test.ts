import { describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene graph and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    toneMappingExposure = 1;
    domElement = document.createElement('canvas');
    setPixelRatio() {}
    setSize() {}
    forceContextLoss() {}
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
import { type DuelEvent, hurt, STAGES, strike } from '@/lib/art/blade-duel';
import { MOUND_HUNT } from '@/lib/art/mound-hunt';
import { DEFAULT_BUILD } from '@/lib/art/robot-build';
import { type AlienKind, buildAlien } from '../mound/alien';
import { DuelBody } from './body';
import { LIGHT } from './light';
import { ballPlace } from './place';
import { crossing, cutNormal, DuelScene, type DuelStatus, touching } from './scene';

// Every body of the fight is built for real: slow where the coverage is counted.
vi.setConfig({ testTimeout: 60_000 });

const DT = 1 / 60;
/** Its round is the last. */
const ECLIPSE = STAGES.length - 1;
let seed = 9;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
function make(stage = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 800;
  const scene = new DuelScene(canvas, { stage, autoplay: false, rand, fine: false });
  const told: DuelStatus[] = [];
  const events: DuelEvent[] = [];
  scene.onStatus = (s) => told.push(s);
  scene.onEvents = (e) => events.push(...e);
  const run = (secs: number) => {
    for (let t = 0; t < secs; t += DT) scene.frame(DT);
  };
  return { scene, told, events, run };
}
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

describe('the blade fight, drawn', () => {
  it('finds where two blades cross', () => {
    const at = crossing(
      { base: v(-1, 1, 0), tip: v(1, 1, 0) },
      { base: v(0, 0, 0), tip: v(0, 2, 0) },
    );
    expect(at.distanceTo(v(0, 1, 0))).toBeLessThan(0.01);
  });

  it('finds the nearest points of two blades, never past their ends', () => {
    const [p, q] = touching(
      { base: v(0, 0, 0), tip: v(0, 1, 0) },
      { base: v(0.5, 2, 0), tip: v(0.5, 3, 0) },
    );
    expect(p.distanceTo(v(0, 1, 0))).toBeLessThan(0.01);
    expect(q.distanceTo(v(0.5, 2.1, 0))).toBeLessThan(0.01);
  });

  it('cuts along the way the blade was tipped', () => {
    expect(Math.abs(cutNormal(0, 0).y)).toBeCloseTo(1);
    expect(Math.abs(cutNormal(0, Math.PI / 2).x)).toBeCloseTo(1);
  });

  it('tells the panel who has come, and hums', () => {
    const { scene, told, events, run } = make(ECLIPSE);
    const hum = vi.fn();
    scene.onHum = hum;
    run(1.5);
    expect(told.at(-1)).toMatchObject({ stage: ECLIPSE, life: 1, rival: 1, power: 'Weightless' });
    expect(events[0]).toMatchObject({ type: 'stage', name: 'Eclipse' });
    expect(hum.mock.lastCall?.[1]).not.toBeNull();
    scene.dispose();
  });

  it('cuts a crab in two, and the halves are gone soon after', () => {
    const { scene, events, run } = make();
    run(3);
    const before = scene.scene.children.length;
    let k = 0;
    while (!events.some((e) => e.type === 'slice') && k++ < 60) {
      scene.duel.you.life = 100;
      scene.press('strike');
      run(0.2);
    }
    expect(events.some((e) => e.type === 'slice')).toBe(true);
    expect(events.some((e) => e.type === 'hang')).toBe(true);
    scene.duel.foes = [];
    scene.duel.wait = 99;
    run(5);
    expect(scene.scene.children.length).toBeLessThanOrEqual(before);
    scene.dispose();
  });

  it('never puts a blade through a head, your own or theirs', () => {
    const { scene } = make(ECLIPSE);
    const inner = scene as unknown as { fists: Map<number, { body: DuelBody }> };
    const d = scene.duel;
    let frames = 0;
    let own = 0;
    let other = 0;
    let next = 0;
    for (let i = 0; i < 60 * 45 && d.over === 'none'; i++) {
      next -= DT;
      d.you.life = Math.max(d.you.life, 50);
      if (next <= 0) {
        next = 0.15 + rand() * 0.3;
        const r = rand();
        scene.press(r < 0.6 || d.lock ? 'strike' : r < 0.94 ? 'jump' : 'push');
      }
      scene.frame(DT);
      if (i < 90) continue;
      const bodies = [...inner.fists.values()].map((f) => f.body);
      for (const a of bodies)
        for (const b of bodies) {
          const { at, r } = b.skull();
          const [near] = touching(a.edges[0], { base: at, tip: at.clone().setY(at.y + 1e-4) });
          // The room it is given is a little more than the head itself.
          const inside = near.distanceTo(at) < r * 0.86;
          frames++;
          if (inside && a === b) own++;
          else if (inside) other++;
        }
    }
    expect(frames).toBeGreaterThan(4000);
    expect(own / frames).toBeLessThan(0.001);
    expect(other / frames).toBeLessThan(0.004);
    scene.dispose();
  });

  it('throws them apart in a flash when blades meet in the air', () => {
    const { scene, events, run } = make(ECLIPSE);
    run(1.2);
    const d = scene.duel;
    const f = d.foes[0];
    f.pos = [d.you.pos[0], d.you.pos[1] - 3];
    for (const o of [d.you, f]) {
      o.act = 'air';
      o.y = 3;
      o.vy = 0;
    }
    scene.press('strike');
    run(0.3);
    expect(events.some((e) => e.type === 'clash' && e.air)).toBe(true);
    expect(d.you.act).toBe('blown');
    run(3);
    expect(d.you.act).not.toBe('blown');
    scene.dispose();
  });

  it('leaves a mark of light on whoever is hit', () => {
    const { scene, events, run } = make(3);
    run(1.3);
    const marks = vi.spyOn(DuelBody.prototype, 'mark');
    let k = 0;
    while (!events.some((e) => e.type === 'hit' && e.by === 0) && k++ < 40) {
      const f = scene.duel.foes[0];
      Object.assign(f, { act: 'free', wait: 9 });
      f.pos = [scene.duel.you.pos[0], scene.duel.you.pos[1] - 2];
      scene.duel.you.life = 100;
      scene.press('strike');
      run(0.2);
    }
    expect(marks).toHaveBeenCalled();
    const [up, out, colour] = marks.mock.calls[0];
    expect(up.length()).toBeCloseTo(1);
    // Toward whoever struck, in the colour of that blade.
    expect(out.y).toBeCloseTo(0);
    expect(Object.values(LIGHT)).toContain(colour);
    marks.mockRestore();
    scene.dispose();
  });

  it('goes behind you and low when blades lock, the view ahead, and comes back', () => {
    const { scene, run, events } = make(ECLIPSE);
    run(2);
    const d = scene.duel;
    const f = d.foes[0];
    const wide = scene.camera.fov;
    const light = scene.renderer.toneMappingExposure;
    expect(d.vistas.length).toBeGreaterThan(0);
    d.you.pos = [0, 1];
    f.pos = [0, -1.4];
    f.act = 'guard';
    f.hold = 9;
    f.t = 0;
    d.lockWait = 0;
    for (let i = 0; i < 6 && !d.lock; i++) {
      scene.press('strike');
      run(0.4);
    }
    expect(d.lock).not.toBeNull();
    for (let i = 0; i < 9; i++) {
      scene.press('strike');
      run(0.1);
    }
    const eye = scene.camera.position;
    expect(eye.y).toBeLessThan(2);
    // You are between the camera and Eclipse, and both are in sight.
    const to = (p: readonly number[]) => Math.hypot(p[0] - eye.x, p[1] - eye.z);
    expect(to(d.you.pos)).toBeLessThan(to(f.pos));
    for (const p of [d.you.pos, f.pos]) {
      const on = v(p[0], 1.6, p[1]).project(scene.camera);
      expect(Math.max(Math.abs(on.x), Math.abs(on.y))).toBeLessThan(0.9);
    }
    expect(scene.camera.fov).toBeLessThan(wide);
    expect(scene.renderer.toneMappingExposure).toBeLessThan(light);
    // Then round to the side: as far from one as from the other, and still both in sight.
    for (let i = 0; i < 300 && !(d.lock?.side && d.lock.t > 3); i++) {
      if (d.lock) d.lock.push = 0;
      run(DT);
    }
    expect(Math.abs(to(d.you.pos) - to(f.pos))).toBeLessThan(0.5);
    for (const p of [d.you.pos, f.pos]) {
      const on = v(p[0], 1.6, p[1]).project(scene.camera);
      expect(Math.max(Math.abs(on.x), Math.abs(on.y))).toBeLessThan(0.9);
    }
    run(9);
    expect(events.some((e) => e.type === 'unlock')).toBe(true);
    expect(scene.renderer.toneMappingExposure).toBeCloseTo(light, 1);
  });

  it('says where the button belongs, and nothing without one', () => {
    const { scene, run } = make(3);
    const at = vi.fn();
    scene.onPrompt = at;
    run(1.3);
    const f = scene.duel.foes[0];
    f.act = 'open';
    f.hold = 9;
    f.t = 0;
    f.pos = [0, 4];
    run(0.5);
    const p = at.mock.lastCall?.[0];
    expect(p.x).toBeGreaterThan(0);
    expect(p.x).toBeLessThan(1);
    scene.press('strike');
    run(1.6);
    scene.duel.foes = [];
    run(DT);
    expect(at).toHaveBeenLastCalledWith(null);
    scene.dispose();
  });

  it('fights a hunt with the beasts of the place, room after room', () => {
    const built: string[] = [];
    const follow = vi.fn();
    const eye = vi.fn((at: THREE.Vector3) => at);
    const scene = new DuelScene(document.createElement('canvas'), {
      autoplay: false,
      rand,
      place: () => ({
        ...ballPlace(),
        quest: MOUND_HUNT,
        beasts: {
          cast: [['mason', 2]],
          build: (kind, env, n) => {
            built.push(kind);
            return buildAlien(kind as AlienKind, env, n);
          },
        },
        follow,
        eye,
      }),
    });
    const events: DuelEvent[] = [];
    scene.onEvents = (e) => events.push(...e);
    for (let t = 0; t < 4; t += DT) scene.frame(DT);
    expect(built.slice(0, 2)).toEqual(['mason', 'mason']);
    expect(events.find((e) => e.type === 'stage')).toMatchObject({ name: 'The builders' });
    expect(follow).toHaveBeenCalled();
    expect(eye).toHaveBeenCalled();
    scene.dispose();
  });

  it('is fought where the place has its floor, however far out that is', () => {
    const stage = new THREE.Group();
    stage.position.set(500, 80, -300);
    const step = vi.fn();
    const dispose = vi.fn();
    const near = vi.fn();
    const scene = new DuelScene(document.createElement('canvas'), {
      stage: STAGES.findIndex((s) => s.foes[0] === 'regent'),
      autoplay: false,
      rand,
      fine: false,
      place: () => {
        const group = new THREE.Group();
        group.add(stage);
        return { ...ballPlace(), group, stage, rim: undefined, sunlit: true, step, near, dispose };
      },
    });
    for (let t = 0; t < 2; t += DT) scene.frame(DT);
    const eye = scene.camera.getWorldPosition(new THREE.Vector3());
    expect(eye.distanceTo(stage.position)).toBeLessThan(25);
    expect(eye.y).toBeGreaterThan(80);
    expect(step.mock.lastCall?.[3]).toBe(scene.camera);
    // Told how far you stand, so its power never hides you.
    expect(near.mock.lastCall?.[0]).toBeGreaterThan(2);
    expect(near.mock.lastCall?.[0]).toBeLessThan(12);
    scene.dispose();
    expect(dispose).toHaveBeenCalled();
  });

  it('lets the foot of a cut lance fall, and looks at one from the side', () => {
    const { scene, run, events } = make(STAGES.findIndex((x) => x.name === 'Lances'));
    run(1.6);
    const foe = scene.duel.foes[0];
    expect(foe.kind).toBe('hunter');
    const falling = () => (scene as unknown as { shards: unknown[] }).shards.length;
    const orbit = () => (scene as unknown as { orbit: number }).orbit;
    expect(orbit()).toBeGreaterThan(0.2);
    foe.life = 51;
    foe.wait = 99;
    hurt(scene.duel, foe, 0, 'cut1', 9, [0, 1], 2);
    // The scene draws what the next step tells it.
    const cut = scene.duel.events.find((e) => e.type === 'snapped') as DuelEvent;
    (scene as unknown as { on(e: DuelEvent): void }).on(cut);
    expect(cut).toMatchObject({ id: foe.id });
    expect(falling()).toBe(1);
    run(4);
    expect(falling()).toBe(0);
    expect(events.length).toBeGreaterThan(0);
    scene.dispose();
  });

  it('keeps the camera above what stands round the floor', () => {
    const { scene, run } = make(3);
    run(1.3);
    scene.duel.you.pos = [0, 12.5];
    run(2);
    const { x, y, z } = scene.camera.position;
    const rim = scene.place.rim;
    expect(rim).toBeDefined();
    if (rim && Math.hypot(x, z) > rim.r) expect(y).toBeGreaterThan(rim.top + 1);
    scene.dispose();
  });

  it('brings the bosses and the pirates in their own bodies, and you as who you chose', () => {
    const stages = STAGES.map((s) => s.foes[0]);
    for (const kind of ['hask', 'regent', 'guard'] as const) {
      const canvas = document.createElement('canvas');
      const scene = new DuelScene(canvas, {
        stage: stages.indexOf(kind),
        autoplay: false,
        rand,
        you: DEFAULT_BUILD,
        fine: false,
      });
      const told: DuelStatus[] = [];
      scene.onStatus = (s) => told.push(s);
      for (let i = 0; i < 90; i++) scene.frame(DT);
      const { fists } = scene as unknown as { fists: Map<number, { body: DuelBody }> };
      expect(fists.size).toBe(1 + scene.duel.foes.length);
      for (const [id, { body }] of fists) {
        expect(body.skin).toBe(id === 0 ? 'you' : kind);
        // On the bones the game's robots share, not the fight's own plain bodies.
        expect((body as unknown as { rig: unknown }).rig, `${kind} ${id}`).not.toBeNull();
      }
      expect(told.at(-1)?.boss).toBe(kind === 'guard' ? null : kind);
      scene.dispose();
    }
  });

  it('shows a red blow on the floor, balance over a head, combos, and sand as you throw it', () => {
    const { scene, told, events, run } = make(ECLIPSE);
    const inside = scene as unknown as {
      red: { mesh: THREE.Mesh };
      sand: { count: number };
      cuts: { count: number };
    };
    const heads: ({ x: number; y: number } | null)[] = [];
    scene.onFoe = (at) => heads.push(at);
    run(1.3);
    const d = scene.duel;
    const f = d.foes[0];
    const near = () => {
      f.pos = [d.you.pos[0], d.you.pos[1] - 2.4];
      f.y = 0;
      f.vel = [0, 0];
      f.wait = 99;
      f.blocked = 0;
      d.turn = 99;
    };
    near();
    run(DT * 2);
    expect(heads.at(-1)).not.toBeNull();
    expect(told.at(-1)).toMatchObject({ balance: 1, theirs: 1, sand: 1 });
    d.sand = 3;
    scene.press('pulse');
    run(0.3);
    expect(inside.sand.count).toBeGreaterThan(100);
    run(1);
    near();
    scene.press('sand');
    run(0.3);
    expect(f.blind).toBeGreaterThan(0);
    expect(told.at(-1)?.sand).toBe(1);
    run(1);
    f.blind = 0;
    near();
    strike(d, f, 'hammer', d.you);
    run(0.1);
    expect(inside.red.mesh.visible).toBe(true);
    run(2);
    expect(inside.red.mesh.visible).toBe(false);
    for (const keys of [
      ['strike', 'strike', 'push'],
      ['strike', 'strike', 'jump', 'strike'],
      ['strike', 'guard', 'strike'],
    ] as const) {
      d.you.life = 100;
      f.life = 500;
      f.act = 'free';
      f.wary = 0;
      d.lockWait = 99;
      run(1.8);
      f.act = 'free';
      f.float = 0;
      f.poise = 170;
      near();
      d.you.pushWait = 0;
      let lit = 0;
      for (const k of keys) {
        if (k === 'guard') scene.pad = { ...scene.pad, guard: true };
        else {
          scene.pad = { ...scene.pad, guard: false };
          scene.press(k);
        }
        f.wait = 99;
        run(k === 'guard' ? 0.1 : 0.36);
      }
      for (let i = 0; i < 110; i++) {
        run(DT);
        lit = Math.max(lit, inside.cuts.count);
      }
      if (keys[2] !== 'push') expect(lit, keys.join()).toBeGreaterThan(0);
    }
    expect(events.filter((e) => e.type === 'combo')).toHaveLength(3);
    scene.dispose();
  });

  it('plays the whole of Eclipse through and starts again', () => {
    const { scene, told, events, run } = make(ECLIPSE);
    run(1.3);
    const f = scene.duel.foes[0];
    f.phase = 3;
    scene.duel.charge = 1;
    scene.press('push');
    run(1.5);
    expect(events.some((e) => e.type === 'power')).toBe(true);
    scene.duel.you.life = 100;
    f.act = 'open';
    f.hold = 99;
    f.t = 0;
    f.life = 1;
    f.float = 0;
    f.pos = [scene.duel.you.pos[0], scene.duel.you.pos[1] - 3];
    let k = 0;
    while (scene.duel.over === 'none' && k++ < 30) {
      scene.press('strike');
      run(0.2);
    }
    expect(told.at(-1)?.over).toBe('won');
    run(0.5);
    scene.again();
    expect(told.at(-1)).toMatchObject({ over: 'none', rival: null });
    run(1.5);
    expect(told.at(-1)?.stage).toBe(0);
    scene.dispose();
  });
});
