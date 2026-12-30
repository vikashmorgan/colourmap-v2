import * as THREE from 'three';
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

import type { Hands } from '@/components/combat/Aim';
import { EGG_TIME, type EggEvent, RIDDLES, SAND_SLOTS, TREASURE_SAY } from '@/lib/art/dali-eggs';
import { ACTS, GREAT, mayStep, TIME } from '@/lib/art/dali-stroll';
import { ambush, hunt, mouthOf, type RideEvent, RUN, STILL } from '@/lib/art/lizard-ride';
import { DUNE_CACTI } from '@/lib/art/mars-cacti';
import { onTrail, TRAIL, toPlan } from '@/lib/art/rebel-trail';
import { DEFAULT_SMALL } from '@/lib/art/small-robots';
import { MARS_GROUND } from '@/lib/art/space';
import { RideScene, type RideStatus } from './scene';

// Half a minute of riding, frame by frame: counting coverage makes each frame three times slower.
vi.setConfig({ testTimeout: 240_000 });

let s: RideScene;
const statuses: RideStatus[] = [];
const events: (RideEvent | EggEvent)[] = [];
/** Every line it ever said. */
const said: string[] = [];
// The whole north of Mars takes a while to build: once is enough.
beforeAll(() => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 400;
  s = new RideScene(canvas, { autoplay: false, rand: () => 0.5, game: true });
  s.ride.game = false;
  s.onStatus = (x) => {
    statuses.push(x);
    if (x.say) said.push(x.say);
  };
  s.onEvents = (e) => events.push(...e);
}, 60000);
afterAll(() => s.dispose());

const run = (secs: number, pad = {}) => {
  s.pad = { ...STILL, ...pad };
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};

describe('the lizard ride, drawn', () => {
  it('draws the game: a mound, its termites and the crabs, to the end and again', () => {
    s.ride.game = true;
    run(14, { x: 0.2, y: 0.1 });
    const kinds = new Set(s.ride.crabs.map((c) => c.kind));
    expect(kinds.has('nest') && kinds.has('mason')).toBe(true);
    expect(statuses.some((x) => x.say === 'Wave 1')).toBe(true);
    s.ride.life = 1;
    run(12);
    expect(statuses.at(-1)).toMatchObject({ over: true, life: 0, wave: 1 });
    s.again();
    expect(statuses.at(-1)).toMatchObject({ over: false, life: 100, wave: 0, crabs: 0 });
    s.ride.game = false;
    run(0.1);
  });

  it('sits you on the lizard and follows it from behind', () => {
    run(0.3);
    expect(statuses.at(-1)).toMatchObject({
      riding: true,
      action: { do: 'off', to: 'lizard' },
      gun: 'ray',
      crabs: 0,
    });
    run(2, { y: 1 });
    const { pos, y, yaw } = s.ride.lizard;
    expect(s.lizard.group.position.toArray()).toEqual([pos[0], y, pos[1]]);
    const back =
      (s.camera.position.x - pos[0]) * Math.sin(yaw) +
      (s.camera.position.z - pos[1]) * Math.cos(yaw);
    expect(back).toBeLessThan(-6);
    expect(s.camera.position.y).toBeGreaterThan(y + 2);
    expect(statuses.at(-1)?.action).toBeNull();
  });

  it('has cactuses to go round, and to pass over', () => {
    const { floor, hold } = s.world.land;
    for (const { x, z, high } of DUNE_CACTI) {
      const y = floor(x, z);
      const [px, pz] = hold([x + 0.1, z], 2, y);
      expect(Math.hypot(px - x, pz - z)).toBeGreaterThan(2);
      expect(hold([x + 0.1, z], 2, y + high + 1)).toEqual([x + 0.1, z]);
    }
  });

  it('leaps, tells it, and lands', () => {
    events.length = 0;
    expect(s.gather()).toBe(true);
    run(0.6, { y: 1 });
    expect(s.leap()).toBe(true);
    // Nose up as it springs, its back feet stay out of the ground.
    for (let i = 0; i < 8; i++) {
      run(1 / 30, { y: 1 });
      const back = s.lizard.group.localToWorld(new THREE.Vector3(...s.lizard.feet[2].at));
      expect(back.y).toBeGreaterThan(s.world.land.floor(back.x, back.z) - 0.25);
    }
    run(2.4, { y: 1 });
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['leap', 'touch']));
  });

  it('tips up with the rock it climbs, and its camera stays out of the ground', () => {
    const l = s.ride.lizard;
    const [at, y, yaw] = [l.pos, l.y, l.yaw];
    // The south foot of the wave rock.
    l.pos = [-60, 2420];
    l.y = s.world.land.floor(...l.pos);
    l.yaw = 0.55;
    // Already at a run, whatever it met on the way here.
    l.speed = RUN;
    run(2.6, { y: 1 });
    const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(s.lizard.group.quaternion);
    expect(l.y).toBeGreaterThan(MARS_GROUND + 15);
    expect(nose.y).toBeGreaterThan(0.25);
    const c = s.camera.position;
    expect(c.y).toBeGreaterThan(s.world.land.floor(c.x, c.z) + 1);
    Object.assign(l, { pos: at, y, yaw, speed: 0, air: false });
    run(1);
  });

  it('has a golden crab ready, and every crab throws a shadow', () => {
    const { spare } = s as unknown as { spare: { kind: string; group: THREE.Group }[] };
    expect(spare.map((v) => v.kind)).toContain('golden');
    const crabs = spare.filter((v) => ['scuttler', 'brute', 'golden'].includes(v.kind));
    for (const v of crabs) {
      let shadows = 0;
      v.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.castShadow) shadows++;
      });
      expect(shadows).toBeGreaterThan(10);
    }
  });

  it('counts the crabs once they dig up, and one is gone when it is shot', () => {
    run(5);
    expect(statuses.some((x) => x.say?.includes('crabs'))).toBe(true);
    expect(statuses.at(-1)?.crabs).toBeGreaterThan(0);
    run(12, { fire: true });
    expect(s.ride.popped).toBeGreaterThan(0);
  });

  it('sends a scorpion at you from under the sand, and says so once', () => {
    s.again();
    s.ride.wait = 1e9;
    s.ride.den = 0;
    statuses.length = 0;
    events.length = 0;
    const marks = s.tracks.left;
    run(14);
    const what = events.flatMap((e) => (e.type === 'scorpion' ? [e.what] : []));
    expect(what.slice(0, 2)).toEqual(['stir', 'burst']);
    expect(what).toContain('stab');
    expect(s.tracks.left).toBeGreaterThan(marks + 10);
    // However many stir, it is said for the first one only.
    expect(said.filter((x) => x.includes('under the sand'))).toHaveLength(1);
    const drawn = s.scene.getObjectsByProperty('name', 'scorpion').filter((o) => o.visible);
    expect(drawn).toHaveLength(1);
    s.again();
    run(0.1);
  });

  it('stands up, claws and spits fire, and flips under you', () => {
    s.ride.wait = 60;
    s.ride.crabs = [];
    s.ride.queue = [];
    expect(s.standUp()).toBe(true);
    expect(statuses.at(-1)?.up).toBe(true);
    run(1);
    const mouth = () => s.lizard.mouth.getWorldPosition(new THREE.Vector3());
    const { pos, y } = s.ride.lizard;
    expect(mouth().y).toBeGreaterThan(y + 5);
    // The drawn mouth is where the rules spit from.
    const [mx, my, mz] = mouthOf(s.ride);
    expect(mouth().distanceTo(new THREE.Vector3(mx, my, mz))).toBeLessThan(1.6);
    events.length = 0;
    run(1.5, { fire: true });
    expect(events.map((e) => e.type)).toContain('swipe');
    expect(events.map((e) => e.type)).not.toContain('spit');
    expect(statuses.at(-1)?.fire).toBe(true);
    expect(s.breathe()).toBe(true);
    run(0.1);
    expect(events.map((e) => e.type)).toContain('spit');
    expect(s.status().fire).toBe(false);
    run(3);
    expect(events.some((e) => e.type === 'burn')).toBe(true);

    expect(s.kickflip()).toBe(true);
    run(0.34);
    // Its feet are up and you are over it, still upright.
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(s.lizard.group.quaternion);
    expect(up.y).toBeLessThan(-0.5);
    const you = s.lizard.seat.children.at(-1) as THREE.Object3D;
    const youUp = new THREE.Vector3(0, 1, 0).applyQuaternion(
      you.getWorldQuaternion(new THREE.Quaternion()),
    );
    expect(youUp.y).toBeGreaterThan(0.7);
    expect(you.getWorldPosition(new THREE.Vector3()).y).toBeGreaterThan(s.ride.lizard.y + 3);
    run(2);
    expect(s.ride.lizard.air).toBe(false);
    expect(up.set(0, 1, 0).applyQuaternion(s.lizard.group.quaternion).y).toBeGreaterThan(0.8);
    expect(s.ride.lizard.pos[0]).toBeCloseTo(pos[0], 0);
  });

  it('opens its wings in a superboost, and shuts them away when it is down', () => {
    s.again();
    const { fov } = s.camera;
    const wings = s.lizard.group.getObjectByName('wings');
    s.ride.wait = 60;
    expect(wings?.visible).toBe(false);
    expect(s.boost()).toBe(true);
    run(2.5);
    expect(statuses.at(-1)).toMatchObject({ glide: true, ready: false });
    expect(wings?.visible).toBe(true);
    expect(s.camera.fov).toBeGreaterThan(fov + 4);
    run(12);
    expect(statuses.at(-1)).toMatchObject({ glide: false, ready: true });
    expect(wings?.visible).toBe(false);
    expect(s.camera.fov).toBeCloseTo(fov, 0);
  });

  it('jumps across to a wild snail, sits you on its shell, and back on the lizard', () => {
    s.again();
    s.ride.wait = 60;
    const [w] = s.ride.wild;
    w.snail.pos = [s.ride.lizard.pos[0] + 6, s.ride.lizard.pos[1]];
    expect(s.act()).toBe(true);
    run(0.4);
    expect(statuses.at(-1)).toMatchObject({ riding: false, snail: false, action: null });
    run(1);
    expect(statuses.at(-1)).toMatchObject({ riding: false, snail: true });
    // The camera is behind the snail now.
    const { pos, yaw } = w.snail;
    const back =
      (s.camera.position.x - pos[0]) * Math.sin(yaw) +
      (s.camera.position.z - pos[1]) * Math.cos(yaw);
    expect(back).toBeLessThan(-4);
    s.again();
    expect(statuses.at(-1)).toMatchObject({ riding: true, snail: false });
  });

  it('leaves tracks in the sand as it runs, and yours on foot', () => {
    s.again();
    s.ride.wait = 60;
    run(1);
    const still = s.tracks.left;
    run(2, { y: 1 });
    const ran = s.tracks.left;
    expect(ran).toBeGreaterThan(still + 20);
    run(2);
    expect(s.act()).toBe(true);
    run(1);
    const stood = s.tracks.left;
    run(2, { y: 1 });
    expect(s.tracks.left).toBeGreaterThan(stood + 3);
    s.again();
    run(0.2);
  });

  it('hunts Emperor Tantrum, stares him down, fights and beats him', () => {
    s.again();
    s.ride.game = true;
    hunt(s.ride, s.world.land);
    run(0.2);
    expect(statuses.at(-1)?.boss?.at.far).toBeGreaterThan(150);
    expect(statuses.some((x) => x.say?.includes('Follow his tracks'))).toBe(true);
    expect(s.tantrum?.group.visible).toBe(true);
    const b = s.ride.boss;
    if (!b) throw new Error('no boss');
    const { pos, yaw } = s.ride.lizard;
    b.lobster.pos = s.world.land.hold(
      [pos[0] + Math.sin(yaw) * 45, pos[1] + Math.cos(yaw) * 45],
      3.2,
    );
    run(0.5);
    // The camera has gone in low for the standoff.
    expect(statuses.at(-1)?.scene).toBe(true);
    expect(s.camera.fov).toBeLessThan(40);
    // Dalí's door waits until the shot is over.
    const walk = { ...s.stroll };
    const at: [number, number] = [...s.ride.lizard.pos];
    Object.assign(s.stroll, { mode: 'open', door: { pos: at, yaw: 0 } });
    expect(mayStep(s.stroll, at)).toBe(true);
    expect(s.status().door).toBe(false);
    // And nothing is said of what he does meanwhile.
    statuses.length = 0;
    Object.assign(s.stroll, { mode: 'paint', since: 99 });
    run(0.1);
    expect(s.stroll.mode).toBe('open');
    expect(statuses.some((x) => x.say?.includes('door'))).toBe(false);
    Object.assign(s.stroll, walk);
    run(1);
    // The desert goes up far off behind him.
    expect(s.tantrum?.blast.age).not.toBeNull();
    run(6.5);
    expect(statuses.at(-1)).toMatchObject({ scene: false, boss: { lobster: true, hunt: false } });
    b.lobster.hp = 0;
    run(5);
    expect(statuses.at(-1)?.boss).toMatchObject({ lobster: false });
    if (b.man) b.man.hp = 0;
    run(7);
    expect(statuses.at(-1)?.boss).toBeNull();
    expect(statuses.some((x) => x.say === 'Emperor Tantrum is beaten!')).toBe(true);
    s.ride.game = false;
    s.again();
  });

  it('cuts a crab in two with the lightsaber, in the saddle and on foot', () => {
    for (const foot of [false, true]) {
      s.again();
      s.ride.wait = 60;
      run(0.2);
      if (foot) expect(s.act()).toBe(true);
      s.ride.gun = 'saber';
      const { pos, yaw } = foot ? s.ride.you : s.ride.lizard;
      const far = foot ? 3 : 6;
      s.ride.crabs.push({
        id: 9000 + Number(foot),
        kind: 'scuttler',
        pos: [pos[0] + Math.sin(yaw) * far, pos[1] + Math.cos(yaw) * far],
        y: 0,
        hp: 1,
        yaw: 0,
        state: 'back',
        since: -99,
        side: 1,
        turnAt: 99,
        push: [0, 0],
        hurt: 0,
      });
      events.length = 0;
      run(0.6, { fire: true });
      expect(events.some((e) => e.type === 'cut' && e.down)).toBe(true);
      expect(s.saber.hilt.visible).toBe(true);
      expect(s.saber.falling).toBe(1);
      run(8);
      expect(s.saber.falling).toBe(0);
    }
    s.ride.gun = 'ray';
    s.again();
    run(0.1);
    expect(s.saber.hilt.visible).toBe(false);
  });

  it('changes gun, and lets you off, off to walk, and on again', () => {
    expect(s.swapGun()).toBe('saber');
    expect(s.swapGun()).toBe('machine');
    expect(statuses.at(-1)?.gun).toBe('machine');
    run(2);
    expect(s.act()).toBe(true);
    run(0.5, { fire: true });
    expect(s.status().riding).toBe(false);
    expect(s.act()).toBe(true);
    run(0.2);
    expect(s.status().riding).toBe(true);
  });

  it('sees more on an upright phone', () => {
    s.resize(800, 400);
    const wide = s.camera.fov;
    s.resize(400, 800);
    expect(s.camera.fov).toBeGreaterThan(wide);
  });

  it('calls you closer to a door you are too far from', () => {
    s.again();
    s.stroll.act = ACTS.indexOf('door');
    s.ride.lizard.pos = [s.stroll.pos[0], s.stroll.pos[1] - 35];
    statuses.length = 0;
    run(8);
    expect(s.stroll.mode).toBe('open');
    expect(s.status().door).toBe(false);
    expect(statuses.some((x) => x.say === 'Dalí has painted you a door. Come closer.')).toBe(true);
  });

  it('meets Dalí: he paints a door, you may step through, and it goes when you are back', () => {
    s.again();
    const { lizard } = s.ride;
    expect(s.stroll.mode).toBe('walk');
    s.stroll.act = ACTS.indexOf('door');
    const { pos } = s.stroll;
    lizard.pos = [pos[0], pos[1] - 10];
    statuses.length = 0;
    run(8);
    expect(statuses.some((x) => x.say === 'Dalí is painting something for you.')).toBe(true);
    expect(statuses.some((x) => x.say === 'A door. Step through.')).toBe(true);
    expect(s.stroll.mode).toBe('open');
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    s.pause();
    s.resume();
    expect(raf).toHaveBeenCalledTimes(1);
    s.resume();
    expect(raf).toHaveBeenCalledTimes(1);
    expect(s.status().door).toBe(false);
    s.pause();
    raf.mockRestore();
    run(2);
    expect(s.stroll.mode).toBe('walk');
  });

  it("says so when Dalí's eggs begin to burst, once for a row of them", () => {
    run(6);
    statuses.length = 0;
    const [was, taps] = [s.eggs.sky, s.eggs.sand];
    s.eggs.sand = [];
    s.eggs.sky = [1, 2].map((id) => ({
      id,
      kind: 'egg',
      pos: [0, 0],
      high: 20,
      half: 4,
      since: 9,
      pop: 1.9 - id * 0.6,
    }));
    run(5);
    expect(s.eggs.sky).toHaveLength(0);
    expect(events.filter((e) => e.type === 'bubble')).toHaveLength(2);
    expect(statuses.filter((x) => x.say?.includes('Pop'))).toHaveLength(1);
    s.eggs.sky = was;
    s.eggs.sand = taps;
  });

  it("opens one of Dalí's eggs when you come up to it: a treasure, then a riddle to ride for", () => {
    s.again();
    s.ride.wait = 600;
    s.ride.life = 50;
    s.ride.lizard.rest = 9;
    statuses.length = 0;
    events.length = 0;
    const { pos, half } = SAND_SLOTS[2];
    s.ride.lizard.pos = [pos[0] + half + 3, pos[1]];
    run(0.2);
    expect(statuses.some((x) => x.say === TREASURE_SAY.watch)).toBe(true);
    // Nothing talks over it for a while.
    statuses.length = 0;
    s.stroll.rest = 0;
    run(3);
    expect(statuses.every((x) => x.say === null)).toBe(true);
    expect(s.ride.life).toBe(80);
    expect(s.status().ready).toBe(true);
    expect(s.status().riddle).toBeNull();

    const next = SAND_SLOTS[4];
    s.ride.lizard.pos = [next.pos[0] + next.half + 3, next.pos[1]];
    run(0.2);
    expect(s.status().riddle).toBe(RIDDLES.comb.text);
    run(EGG_TIME.open);
    const sky = s.eggs.sky.length;
    s.ride.lizard.pos = [RIDDLES.comb.at[0], RIDDLES.comb.at[1] + RIDDLES.comb.near - 2];
    run(0.3);
    expect(statuses.some((x) => x.say === RIDDLES.comb.solved)).toBe(true);
    expect(s.status().riddle).toBeNull();
    expect(s.eggs.sky.length).toBe(sky + 1);
    expect(events.filter((e) => e.type === 'crack')).toHaveLength(2);
    // No treasure wakes a lizard that is down.
    const last = SAND_SLOTS[7];
    Object.assign(s.ride, { over: true, life: 0 });
    s.eggs.left = [{ kind: 'treasure', id: 'ant' }];
    s.ride.lizard.pos = [last.pos[0] + last.half + 3, last.pos[1]];
    run(0.2);
    expect(events.filter((e) => e.type === 'crack')).toHaveLength(3);
    expect(s.ride.life).toBe(0);
    s.ride.over = false;
    s.ride.life = 100;
  });

  it('will not let you ride through his great pet', () => {
    s.again();
    s.ride.wait = 600;
    s.stroll.act = ACTS.indexOf('ride');
    s.ride.lizard.pos = [s.stroll.pos[0], s.stroll.pos[1] - 40];
    run(TIME.tap + TIME.grow + 1);
    expect(s.stroll.mode).toBe('ride');
    expect(s.stroll.size).toBe(GREAT.size);
    s.ride.lizard.pos = [...s.stroll.pos];
    run(0.3);
    const { pos } = s.ride.lizard;
    expect(Math.hypot(pos[0] - s.stroll.pos[0], pos[1] - s.stroll.pos[1])).toBeGreaterThan(1.5);
    s.again();
    expect(s.stroll).toMatchObject({ mode: 'walk', size: 1 });
    expect(s.eggs.sky).toHaveLength(0);
  });
});

describe('the road to the Rebel town, ridden', () => {
  it('starts you on it, stands in your way, and ends at the town', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 400;
    const r = new RideScene(canvas, { autoplay: false, rand: () => 0.5, trail: true });
    const told: string[] = [];
    let shot = false;
    r.onTrail = (e) => told.push(e);
    r.onStatus = (x) => {
      shot ||= x.scene;
    };
    const l = r.ride.lizard;
    expect(toPlan(l.pos)[0]).toBeCloseTo(TRAIL.from + 6, 0);
    const mark = r.trail?.posts[0];
    if (!mark) throw new Error('no road');
    const [x, z] = r.world.land.hold([mark.x, mark.z], 2, 0);
    expect([x, z]).toEqual([mark.x, mark.z]);
    const [from, on] = [onTrail(-440), onTrail(-430)];
    l.pos = from;
    l.yaw = Math.atan2(on[0] - from[0], on[1] - from[1]);
    l.y = r.world.land.floor(...from);
    l.speed = RUN;
    // The little ones on the road are gone before you are at their place.
    const spot = onTrail(-335);
    let near = false;
    r.pad = { ...STILL, y: 1 };
    for (let t = 0; t < 12 && !told.includes('enter'); t += 1 / 30) {
      r.frame(1 / 30);
      if (near || Math.hypot(l.pos[0] - spot[0], l.pos[1] - spot[1]) > 7) continue;
      near = true;
      for (const k of r.band?.play?.kids ?? [])
        expect(Math.hypot(k.pal.pos[0] - l.pos[0], k.pal.pos[1] - l.pos[1])).toBeGreaterThan(3);
    }
    expect(near).toBe(true);
    expect(told).toEqual(['near', 'sting', 'enter']);
    expect(shot).toBe(true);
    r.again();
    expect(toPlan(r.ride.lizard.pos)[0]).toBeCloseTo(TRAIL.from + 6, 0);
    r.dispose();
  });

  it('brings your small robot along on foot, not in the saddle', () => {
    const canvas = document.createElement('canvas');
    const r = new RideScene(canvas, {
      autoplay: false,
      rand: () => 0.5,
      world: s.world,
      on: 'foot',
      helper: DEFAULT_SMALL,
    });
    const { helper } = r;
    if (!helper) throw new Error('nobody came');
    r.pad = { ...STILL, y: 1 };
    for (let t = 0; t < 5; t += 1 / 30) r.frame(1 / 30);
    const { pos } = r.ride.you;
    const { x, y, z } = helper.group.position;
    expect(helper.group.visible).toBe(true);
    expect(Math.hypot(x - pos[0], z - pos[1])).toBeLessThan(4);
    expect(Math.abs(y - r.world.land.floor(x, z))).toBeLessThan(0.3);
    r.ride.riding = true;
    r.frame(1 / 30);
    expect(helper.group.visible).toBe(false);
    helper.dispose();
    expect(s.helper).toBeNull();
  });

  it('is not in the game with the waves', () => {
    expect(s.trail).toBeNull();
    expect(s.band).toBeNull();
  });
});

describe('on foot, drawn', () => {
  const hands: Hands[] = [];
  it('looks over your shoulder along your aim, and shows your hands what they can do', () => {
    s.onHands = (h) => hands.push(h);
    s.again();
    s.ride.game = false;
    s.ride.crabs = [];
    s.ride.wait = 1e9;
    run(0.3);
    // Off the saddle.
    expect(s.act()).toBe(true);
    s.ride.gun = 'ray';
    run(1.2);
    expect(hands.at(-1)).toMatchObject({ aims: true, close: false });
    const look = () => s.camera.getWorldDirection(new THREE.Vector3());
    const level = look().y;
    s.turn(0.4, 0.35);
    run(0.1);
    expect(look().y).toBeGreaterThan(level + 0.2);
    // The cross is the middle of the picture.
    const dir = s.ride.sight?.dir ?? [0, 0, 0];
    expect(look().distanceTo(new THREE.Vector3(...dir))).toBeLessThan(0.02);
  });

  it('shoots for a tap shorter than a frame, and gathers a big ray while Fire is held', () => {
    events.length = 0;
    s.pad = { ...STILL, fire: true };
    run(0.05);
    expect(events.filter((e) => e.type === 'shot')).toHaveLength(1);
    run(2, { fire: true });
    expect(hands.at(-1)?.full).toBe(true);
    events.length = 0;
    run(0.05);
    expect(events).toContainEqual(expect.objectContaining({ type: 'shot', big: true }));
    expect(hands.at(-1)?.full).toBe(false);
  });

  it('slides low when you roll on the run', () => {
    run(1, { y: 1 });
    expect(hands.at(-1)?.slides).toBe(true);
    expect(s.roll()).toBe(true);
    expect(s.ride.you.roll?.slide).toBeDefined();
    run(1, { y: 1 });
    expect(s.ride.you.roll).toBeNull();
    run(0.5);
  });

  it('punches whoever is near, with sparks, and he takes it and stands again', () => {
    const { you } = s.ride;
    const a = s.ride.sight?.yaw ?? 0;
    ambush(s.ride, s.world.land, 'scorpion', [you.pos[0], you.pos[1] + 9]);
    const c = s.ride.crabs.find((o) => o.scorpion);
    if (!c?.scorpion) throw new Error('nobody came');
    c.scorpion.act = 'hunt';
    c.pos = [you.pos[0] + Math.sin(a) * 3.2, you.pos[1] + Math.cos(a) * 3.2];
    c.y = s.world.land.floor(...c.pos);
    c.state = 'run';
    run(0.03);
    events.length = 0;
    expect(s.punch()).toBe(true);
    run(0.3);
    expect(events.some((e) => e.type === 'fist' && e.what === 'hit')).toBe(true);
    expect(c.struck).toBeDefined();
    run(0.6);
    s.ride.crabs = [];
    run(0.1);
  });
});
