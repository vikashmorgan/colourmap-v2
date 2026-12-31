import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene graph and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    static made: Record<string, unknown>[] = [];
    constructor(opts: Record<string, unknown>) {
      FakeRenderer.made.push(opts);
    }
    toneMapping = 0;
    toneMappingExposure = 1;
    autoClear = true;
    ratio = 1;
    copies = 0;
    /** The pieces drawn a point wide, out of sight. */
    unseen = 0;
    wide = 400;
    info = { programs: [] };
    debug = { checkShaderErrors: true };
    domElement = document.createElement('canvas');
    setPixelRatio(r: number) {
      this.ratio = r;
    }
    getPixelRatio() {
      return this.ratio;
    }
    getDrawingBufferSize(out: import('three').Vector2) {
      return out.set(400, 800);
    }
    copyFramebufferToTexture() {
      this.copies++;
    }
    setSize() {}
    getRenderTarget() {
      return null;
    }
    setRenderTarget() {}
    render() {
      if (this.wide === 1) this.unseen++;
    }
    compile() {}
    async compileAsync() {}
    getViewport(out: import('three').Vector4) {
      return out.set(0, 0, this.wide, 800);
    }
    setViewport(x: number | import('three').Vector4, _y?: number, w?: number) {
      this.wide = typeof x === 'number' ? (w ?? 0) : x.z;
    }
    forceContextLoss() {}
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

import { DEPART_TIME } from '@/lib/art/departure';
import { TUNNEL_SWAP, TUNNEL_TIME } from '@/lib/art/gate-tunnel';
import { ROLL_ON } from '@/lib/art/race-finale';
import { comersFor } from '@/lib/art/race-finale-cast';
import { TRACKS } from '@/lib/art/race-track';
import {
  type BattleEvent,
  DOOR_MARS,
  damage,
  dist,
  faceOf,
  IDLE_PAD,
  MARS_GROUND,
  PLAYER_HP,
  PORTAL_A,
  PORTAL_B,
  pirateCounts,
  playerOf,
  REPAIR_AT,
  SQUAD,
} from '@/lib/art/space';
import { WAVE_KILLS } from '@/lib/art/space-arms';
import { HALL, MOUTH, onCanyon, wallHigh } from '@/lib/art/space-canyon-land';
import { DEFAULT_SPACE_DESIGN, SPACE_CATEGORIES } from '@/lib/art/space-design';
import { OUTPOSTS } from '@/lib/art/space-outposts';
import { lengthOf, shotsFor } from '@/lib/art/space-race-opening';
import { pitSpot } from '@/lib/art/space-race-pit';
import { GRID_TIME, type Rally, yourRacer } from '@/lib/art/space-rally';
import { GATES } from '@/lib/art/space-rally-land';
import type { RallyBike } from './rally-bike';
import {
  CHASE,
  FAR,
  fovFor,
  type GoalMark,
  gunsLost,
  type LockMark,
  PORTAL_AT,
  RALLY_REST,
  SHOWROOM,
  SpaceScene,
  type SpaceStatus,
  setupOf,
} from './scene';

function make(opts: { straight?: boolean } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 800;
  const scene = new SpaceScene(canvas, { autoplay: false, ...opts });
  const statuses: SpaceStatus[] = [];
  const marks: LockMark[] = [];
  scene.onStatus = (s) => statuses.push(s);
  scene.onMark = (m) => marks.push(m);
  return { scene, statuses, marks, canvas };
}

/** The scene's three.js graph, to see what shows. */
const graph = (s: SpaceScene) => (s as unknown as { scene: import('three').Scene }).scene;

/** Runs the game on. The tunnel may stand still while the far side is made ready, and so does all of it on
 * the way straight to Mars: that is not counted. */
const run = (s: SpaceScene, secs: number) => {
  let waits = 0;
  for (let t = 0; t < secs; ) {
    const at = s.tunnelAt;
    const landing = s.status().landing;
    s.frame(1 / 30);
    if ((at < 0 && !landing) || (at >= 0 && s.tunnelAt !== at) || ++waits > 9000) t += 1 / 30;
  }
};

// Some of these build space and Mars whole in one test: slow where coverage is counted.
// With the canyon behind the capsule wall one Mars takes 90 s on a slow CI machine under coverage, and
// a test that builds it twice, or the jungle too, up to 230 s. This only stops one that hangs.
vi.setConfig({ testTimeout: 420_000 });

/** Everything the scene holds under a name, drawn or not. */
const kept = (scene: Parameters<typeof graph>[0], key: string): THREE.Object3D[] => {
  const found: THREE.Object3D[] = [];
  graph(scene).traverse((o) => {
    if (o.userData[key]) found.push(o);
  });
  return found;
};

describe('the space scene', () => {
  it('sees wider in portrait than in landscape', () => {
    expect(fovFor(400, 800)).toBeGreaterThan(fovFor(800, 400));
    expect(CHASE.back).toBeGreaterThan(CHASE.up);
  });

  it('starts a full battle and reports it', () => {
    const { scene, statuses } = make();
    run(scene, 0.5);
    const s = statuses.at(-1) as SpaceStatus;
    expect(s.hp).toBe(PLAYER_HP);
    expect(s.phase).toBe('fight');
    expect(s.lockOn).toBe(true);
    // Six allies and your squadron of three.
    expect(s.allies).toBe(9);
    const mixed = pirateCounts('mixed');
    expect(s.pirates).toBe(mixed.gunships + mixed.reavers + mixed.sputniks + mixed.bigSputniks);
    expect(s.ember).toBe(1);
    scene.dispose();
  });

  it('gives your ship the reflections of where it flies, and lays the glow over each picture', () => {
    const { scene } = make();
    const inside = scene as unknown as {
      env: import('three').Texture;
      scene: import('three').Scene;
      renderer: { copies: number };
      glow: { on: boolean };
      groundLight: { group: import('three').Group };
    };
    const space = inside.env;
    expect(inside.scene.environment).toBe(space);
    const mirrored = (tex: import('three').Texture) => {
      let n = 0;
      graph(scene).traverse((o) => {
        const m = (o as import('three').Mesh).material as import('three').MeshStandardMaterial;
        if (m?.envMap === tex) n++;
      });
      return n;
    };
    expect(mirrored(space)).toBeGreaterThan(0);
    scene.goTo('mars');
    expect(inside.env).not.toBe(space);
    expect(mirrored(inside.env)).toBeGreaterThan(0);
    // The buildings keep the light their colours were chosen in.
    expect(inside.scene.environment).toBe(space);
    const you = playerOf(scene.battle);
    you.pos = [-300, MARS_GROUND + 12, 3300];
    you.pitch = 0;
    const before = inside.renderer.copies;
    scene.frame(1 / 60);
    expect(inside.renderer.copies).toBe(before + 1);
    expect(inside.groundLight.group.visible).toBe(true);
    // On the menu's stand your ship is not over the sand, so it leaves no shadow there.
    scene.show('ship');
    scene.frame(1 / 60);
    expect(inside.groundLight.group.visible).toBe(false);
    scene.show(null);
    inside.glow.on = false;
    const last = inside.renderer.copies;
    scene.frame(1 / 60);
    expect(inside.renderer.copies).toBe(last);
    scene.goTo('space');
    expect(inside.env).toBe(space);
    scene.frame(1 / 60);
    expect(inside.groundLight.group.visible).toBe(false);
    scene.dispose();
  });

  it('opens the view wide as you come out over Mars, and closes up behind you again', () => {
    const { scene } = make();
    const far = () => {
      const { camera } = scene as unknown as { camera: import('three').Camera };
      const [x, y, z] = playerOf(scene.battle).pos;
      return Math.hypot(camera.position.x - x, camera.position.y - y, camera.position.z - z);
    };
    const fly = (seconds: number) => {
      for (let i = 0; i < seconds * 10; i++) scene.frame(0.1);
    };
    scene.goTo('mars');
    scene.battle.crafts.forEach((c) => {
      if (!c.player) c.alive = false;
    });
    const usual = far();
    fly(4.5);
    expect(far()).toBeGreaterThan(usual + 40);
    fly(7);
    expect(far()).toBeLessThan(usual + 12);
    // On the way to a race there is no such opening.
    scene.goTo('space');
    scene.goTo('mars', true);
    fly(4.5);
    expect(far()).toBeLessThan(usual + 12);
    scene.dispose();
  });

  it('stands the copper mines in space, shows the one you choose, and none over Mars', () => {
    const { scene } = make();
    const mines = () =>
      (scene as unknown as { outposts: { group: import('three').Group } }).outposts.group;
    const seen = () => mines().children.filter((c) => c.visible).length;
    expect(seen()).toBe(OUTPOSTS.length);
    scene.setDesign({ ...DEFAULT_SPACE_DESIGN, mines: 'drill' });
    expect(seen()).toBe(1);
    expect(scene.battle.outposts.length).toBeGreaterThan(0);
    const { at, d } = scene.showcase('mines');
    expect(at.x).toBe(OUTPOSTS[1].pos[0]);
    expect(d).toBeGreaterThan(OUTPOSTS[1].reach);
    scene.goTo('mars');
    expect(mines().visible).toBe(false);
    expect(scene.battle.outposts).toEqual([]);
    scene.dispose();
  });

  it('marks the locked pirate on screen, and hides the mark with lock-on off', () => {
    const { scene, marks } = make();
    const b = scene.battle;
    const you = playerOf(b);
    const p = b.crafts.find((c) => c.kind === 'gunship');
    if (!p) throw new Error('no gunship');
    b.rocks = [];
    p.pos = [you.pos[0], you.pos[1], you.pos[2] + 300];
    p.speed = 0;
    scene.frame(1 / 60);
    const m = marks.at(-1) as LockMark;
    expect(m.visible).toBe(true);
    expect(m.name).toBe('Raider gunship');
    expect(m.x).toBeGreaterThan(100);
    expect(m.x).toBeLessThan(300);
    expect(m.range).toBeGreaterThan(250);
    scene.nextLock();
    scene.setLockOn(false);
    scene.frame(1 / 60);
    expect(marks.at(-1)?.visible).toBe(false);
    scene.dispose();
  });

  it('warps you through the portal without a jolt of the view, and says so', () => {
    const { scene } = make();
    const events: BattleEvent[] = [];
    scene.onEvent = (e) => events.push(e);
    const b = scene.battle;
    b.mines = [];
    const you = playerOf(b);
    you.yaw = PORTAL_A.yaw;
    you.pitch = 0;
    const f = faceOf(PORTAL_A.yaw);
    you.pos = [PORTAL_A.pos[0] - f[0] * 2, PORTAL_A.pos[1], PORTAL_A.pos[2] - f[2] * 2];
    scene.frame(1 / 30);
    expect(events.map((e) => e.type)).toContain('warp');
    const cam = (scene as unknown as { camera: { fov: number } }).camera;
    expect(cam.fov).toBeCloseTo(fovFor(400, 800), 0);
    expect(Math.hypot(...you.pos.map((v, i) => v - PORTAL_B.pos[i]))).toBeLessThan(60);
    scene.dispose();
  });

  it('passes hoop and mine moments on, and draws the mines where the rules put them', () => {
    const { scene } = make();
    const events: BattleEvent[] = [];
    scene.onEvent = (e) => events.push(e);
    const b = scene.battle;
    const you = playerOf(b);
    b.mines[0].pos = [you.pos[0], you.pos[1], you.pos[2] + 3];
    const h = b.hoops[0];
    const f = faceOf(h.yaw);
    b.mines.slice(1).forEach((m) => {
      m.pos = [9000, 0, 9000];
      m.home = [9000, 0, 9000];
    });
    scene.frame(1 / 30);
    expect(events.some((e) => e.type === 'mine')).toBe(true);
    you.alive = true;
    you.hp = 50;
    you.yaw = h.yaw;
    you.pitch = 0;
    you.pos = [h.pos[0] - f[0] * 2, h.pos[1], h.pos[2] - f[2] * 2];
    scene.frame(1 / 30);
    expect(events.some((e) => e.type === 'hoop')).toBe(true);
    const views = (scene as unknown as { mines: { position: { z: number }; visible: boolean }[] })
      .mines;
    expect(views[0].visible).toBe(false);
    expect(views[1].position.z).toBeCloseTo(9000);
    scene.dispose();
  });

  it('holds the Shock ray on the pirate it struck, and names it on the lock', () => {
    const { scene, marks } = make();
    const b = scene.battle;
    const you = playerOf(b);
    const p = b.crafts.find((c) => c.kind === 'gunship');
    if (!p) throw new Error('no gunship');
    p.pos = [you.pos[0], you.pos[1], you.pos[2] + 700];
    you.yaw = 0;
    you.pitch = 0;
    b.lock = p.id;
    scene.setMod('stasis', 'shock');
    expect(b.mods.stasis).toBe('shock');
    you.cool = 0;
    scene.pad = { ...IDLE_PAD, fire: true };
    scene.frame(1 / 30);
    expect(marks.at(-1)).toMatchObject({ id: p.id, stun: 'shock' });
    scene.dispose();
  });

  it('sets off your Shockwave only when charged and close, and reports its charge', () => {
    const { scene, statuses } = make();
    const b = scene.battle;
    const you = playerOf(b);
    expect(scene.shockwave()).toBe(false);
    b.charge = WAVE_KILLS;
    const p = b.crafts.find((c) => c.kind === 'gunship');
    if (!p) throw new Error('no gunship');
    p.pos = [you.pos[0] + 50, you.pos[1], you.pos[2]];
    run(scene, 0.2);
    expect(statuses.at(-1)?.charge).toBe(1);
    expect(statuses.at(-1)?.inWave).toBeGreaterThan(0);
    expect(scene.shockwave()).toBe(true);
    scene.frame(1 / 30);
    expect(p.alive).toBe(false);
    expect(scene.beams.waveAge).toBeLessThan(0.1);
    run(scene, 0.2);
    expect(statuses.at(-1)?.charge).toBe(0);
    scene.dispose();
  });

  it('rolls your ship a full turn, switches guns and reports both', () => {
    const { scene, statuses } = make();
    expect(scene.roll(1)).toBe(true);
    expect(scene.roll(-1)).toBe(false);
    run(scene, 0.3);
    const view = (
      scene as unknown as { views: Map<number, { group: { rotation: { z: number } } }> }
    ).views;
    expect(Math.abs(view.get(playerOf(scene.battle).id)?.group.rotation.z ?? 0)).toBeGreaterThan(1);
    expect(scene.nextWeapon()).toBe('rays');
    expect(statuses.at(-1)?.weapon).toBe('rays');
    scene.pad = { ...IDLE_PAD, fire: true };
    playerOf(scene.battle).cool = 0;
    run(scene, 0.2);
    expect(scene.beams.echo.mesh.visible).toBe(true);
    scene.dispose();
  });

  it('throws debris when a fighter is downed and passes streaks, chases and repairs on', () => {
    const { scene } = make();
    const events: BattleEvent[] = [];
    scene.onEvent = (e) => events.push(e);
    const b = scene.battle;
    const p = b.crafts.find((c) => c.side === 'raider') as (typeof b.crafts)[number];
    p.hp = 1;
    p.pos = [0, 0, 0];
    b.bolts.push({
      pos: [0, 0, -5],
      vel: [0, 0, 300],
      side: 'ember',
      life: 1,
      dmg: 5,
      heavy: false,
      mine: true,
    });
    scene.frame(1 / 30);
    const debris = (scene as unknown as { debris: { live: number } }).debris;
    expect(debris.live).toBeGreaterThan(0);
    const you = playerOf(b);
    you.hp = 20;
    you.pos = [...REPAIR_AT];
    scene.frame(1 / 30);
    expect(events.some((e) => e.type === 'repair')).toBe(true);
    scene.reset();
    expect(debris.live).toBe(0);
    scene.dispose();
  });

  it('flies, fires and keeps fighting over time', () => {
    const { scene } = make();
    scene.pad = { ...IDLE_PAD, fire: true, turn: 0.2 };
    run(scene, 4);
    expect(scene.battle.time).toBeGreaterThan(3.9);
    scene.dispose();
  });

  it('starts over, keeping the lock-on choice', () => {
    const { scene, statuses } = make();
    scene.setLockOn(false);
    scene.battle.phase = 'down';
    scene.reset();
    expect(scene.battle.phase).toBe('fight');
    expect(scene.battle.lockOn).toBe(false);
    expect(statuses.at(-1)?.lockOn).toBe(false);
    scene.resize(900, 400);
    scene.dispose();
  });

  it('runs its own loop when started', () => {
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(16);
      return 1;
    });
    const canvas = document.createElement('canvas');
    let calls = 0;
    raf.mockImplementation((cb) => {
      calls++;
      if (calls < 3) cb(16 * calls);
      return calls;
    });
    const scene = new SpaceScene(canvas);
    expect(calls).toBeGreaterThan(1);
    scene.dispose();
    raf.mockRestore();
  });

  it('runs the mission: escorts first, the goal on their guns and towers, the briefing on the radio', () => {
    const { scene, statuses } = make();
    const goals: GoalMark[] = [];
    const events: BattleEvent[] = [];
    scene.onGoal = (g) => goals.push(g);
    scene.onEvent = (e) => events.push(e);
    run(scene, 2);
    expect(scene.battle.raiderGuard).toBe('armour');
    expect(statuses.at(-1)?.stage).toBe('escorts');
    expect(statuses.at(-1)?.left).toBe(9);
    expect(goals.at(-1)?.visible).toBe(true);
    expect(goals.at(-1)?.name).toMatch(/^Escort (gun|tower)$/);
    // Looking at a design, there is no target to point at.
    scene.show('station');
    run(scene, 0.1);
    expect(goals.at(-1)?.visible).toBe(false);
    scene.show(null);
    run(scene, 0.1);
    expect(goals.at(-1)?.visible).toBe(true);
    expect(events.some((e) => e.type === 'radio' && e.who === 'commander')).toBe(true);
    // Every escort down: the goal moves to the destroyer's guns and towers.
    for (const c of scene.mission.cruisers) {
      scene.battle.bolts.push({
        pos: [...c.pos],
        vel: [0, 0, 1],
        side: 'ember',
        life: 1,
        dmg: 9999,
        heavy: false,
        mine: true,
      });
    }
    run(scene, 0.2);
    expect(scene.mission.stage).toBe('turrets');
    expect(statuses.at(-1)?.left).toBe(6);
    expect(goals.at(-1)?.name).toMatch(/^(Destroyer gun|Control tower)$/);
    scene.dispose();
  });

  it('builds each carrier and pirate mothership design', () => {
    const { scene } = make();
    for (const carrier of ['wing', 'ark', 'classic'] as const)
      for (const flagship of ['skull', 'classic'] as const) {
        scene.setDesign({ ...DEFAULT_SPACE_DESIGN, carrier, flagship });
        run(scene, 0.1);
        expect(scene.mission.stage).toBe('escorts');
      }
    scene.show('flagship');
    scene.frame(1 / 30);
    expect(scene.showcase('flagship').d).toBeGreaterThan(scene.showcase('carrier').d);
    scene.dispose();
  });

  it('turns the design into the battle’s setup', () => {
    expect(setupOf(DEFAULT_SPACE_DESIGN).ship).toBe('manta');
    expect(setupOf({ ...DEFAULT_SPACE_DESIGN, ship: 'saucer' }).ship).toBe('saucer');
  });

  it('takes a new design: the battle starts over with it, the lock choice kept', () => {
    const { scene, statuses } = make();
    scene.setLockOn(false);
    scene.setDesign({
      ...DEFAULT_SPACE_DESIGN,
      wingmen: 'talon',
      pirates: 'gunships',
      sky: 'haze',
    });
    expect(
      scene.battle.crafts
        .filter((c) => c.side === 'ember' && !c.player && c.wing < 0)
        .every((c) => c.kind === 'talon'),
    ).toBe(true);
    expect(scene.battle.crafts.some((c) => c.kind === 'sputnik')).toBe(false);
    expect(scene.battle.lockOn).toBe(false);
    const only = pirateCounts('gunships');
    expect(statuses.at(-1)?.pirates).toBe(
      only.gunships + only.reavers + only.sputniks + only.bigSputniks,
    );
    scene.dispose();
  });

  it('weathers fighters and big ships as they lose life', () => {
    const { scene } = make();
    const views = (scene as unknown as { views: Map<number, { group: THREE.Group }> }).views;
    const damage = (g: THREE.Object3D) => {
      let y = -1;
      g.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material.userData?.wear)
          y = o.material.userData.wear.value.y;
      });
      return y;
    };
    const c = scene.battle.crafts.find((x) => x.kind === 'gunship');
    if (!c) throw new Error('no gunship');
    c.hp = c.maxHp / 2;
    const guns = scene.mission.turrets.filter((t) => t.on === 0);
    for (const t of guns) t.hp = t.maxHp / 2;
    scene.frame(1 / 60);
    expect(damage((views.get(c.id) as { group: THREE.Group }).group)).toBeCloseTo(0.5, 1);
    const big = (scene as unknown as { cruisers: { view: { group: THREE.Group } }[] }).cruisers;
    expect(damage(big[0].view.group)).toBeCloseTo(0.5, 1);
    expect(damage(big[1].view.group)).toBeLessThan(0.1);
    expect(gunsLost([], 0)).toBe(0);
    scene.dispose();
  });

  it('turns your ship on the menu’s stand under your finger, tips it, and shows its back', () => {
    const { scene } = make();
    scene.show('ship');
    run(scene, 0.1);
    const you = scene.battle.crafts.find((c) => c.player);
    const group = () =>
      (scene as unknown as { views: Map<number, { group: THREE.Group }> }).views.get(you?.id ?? -1)
        ?.group as THREE.Group;
    const toward = (v: THREE.Vector3) => v.clone().applyQuaternion(group().quaternion);
    const camera = (scene as unknown as { camera: THREE.Camera }).camera;
    const nose = new THREE.Vector3(0, 0, 1);
    const before = toward(nose);
    scene.spinShip(90, 0, 0.1);
    run(scene, 0.05);
    expect(before.angleTo(toward(nose))).toBeGreaterThan(0.8);
    // Dragged down, its top comes toward you.
    const off = camera.position.clone().sub(group().position).setY(0).normalize();
    scene.spinShip(0, 60, 0.1);
    run(scene, 0.05);
    expect(toward(new THREE.Vector3(0, 1, 0)).dot(off)).toBeGreaterThan(0.2);
    scene.letGoShip();
    scene.showBack(true);
    run(scene, 4);
    // Its nose points away from the camera.
    expect(toward(nose).dot(off)).toBeLessThan(-0.6);
    scene.dispose();
  });

  it('puts your robot in your own open ship, hung lower while you choose its hull', () => {
    const { scene } = make();
    const root = (scene as unknown as { scene: THREE.Scene }).scene;
    const drivers = () => {
      let n = 0;
      root.traverse((o) => {
        if (o.name === 'driver') n++;
      });
      return n;
    };
    expect(drivers()).toBe(0);
    scene.setDesign({ ...DEFAULT_SPACE_DESIGN, glass: 'open' });
    expect(drivers()).toBe(1);
    scene.showHull(true);
    run(scene, 0.1);
    scene.dispose();
  });

  it('repaints only your ship, the battle left running', () => {
    const { scene } = make();
    run(scene, 0.3);
    const drawn = (scene as unknown as { scene: THREE.Scene }).scene.children;
    const battle = scene.battle;
    const count = drawn.length;
    scene.setDesign({ ...DEFAULT_SPACE_DESIGN, colour: 'rust', wear: 'damaged' });
    expect(scene.battle).toBe(battle);
    expect(drawn).toHaveLength(count);
    let worn = 0;
    for (const o of drawn) {
      let has = false;
      o.traverse((m) => {
        if (m instanceof THREE.Mesh && m.material.userData?.wear?.value.x) has = true;
      });
      if (has) worn++;
    }
    expect(worn).toBe(1);
    run(scene, 0.1);
    scene.dispose();
  });

  it('has three sky stations in space, no two alike, and none of the old one', () => {
    const { scene } = make();
    const cuts = () =>
      graph(scene)
        .children.filter((c) => c.userData.hub)
        .map((c) => c.userData.cut ?? 'old');
    expect(cuts().sort()).toEqual(['needle', 'shell', 'wheel']);
    scene.setDesign({ ...DEFAULT_SPACE_DESIGN, station: 'needle' });
    expect(cuts().sort()).toEqual(['needle', 'shell', 'wheel']);
    scene.setDesign({ ...DEFAULT_SPACE_DESIGN, station: 'spindle' });
    expect(cuts().sort()).toEqual(['needle', 'old', 'shell']);
    scene.frame(1 / 30);
    scene.dispose();
  });

  it('shows each category while the battle waits, then goes back to the fight', () => {
    const { scene, marks } = make();
    const t0 = scene.battle.time;
    for (const c of SPACE_CATEGORIES) {
      scene.show(c.id);
      scene.frame(1 / 30);
      const { at } = scene.showcase(c.id);
      expect(Number.isFinite(at.x)).toBe(true);
    }
    expect(scene.battle.time).toBe(t0);
    expect(marks.at(-1)?.visible).toBe(false);
    expect(scene.showcase('portal').at.toArray()).toEqual(PORTAL_AT);
    expect(scene.showcase('ship').at.toArray()).toEqual(SHOWROOM);
    expect(scene.showroomCrafts('pirates').map((c) => c.kind)).toEqual(['gunship', 'sputnik']);
    expect(scene.showroomCrafts('ship')[0].player).toBe(true);
    expect(scene.showroomCrafts('station')).toHaveLength(0);
    scene.setDesign({ ...DEFAULT_SPACE_DESIGN, planet: 'none' });
    scene.show(null);
    scene.frame(1 / 30);
    expect(scene.battle.time).toBeGreaterThan(t0);
    scene.dispose();
  });

  it('dives through the desert door to the jungle, and home again', async () => {
    const { scene } = make();
    const events: BattleEvent[] = [];
    scene.onEvent = (e) => events.push(e);
    const shows = (key: string) => {
      let seen = false;
      graph(scene).traverseVisible((o) => {
        if (o.userData[key]) seen = true;
      });
      return seen;
    };
    const through = (g: { pos: readonly number[]; yaw: number }) => {
      const b = scene.battle;
      const f = faceOf(g.yaw);
      const you = playerOf(b);
      you.yaw = g.yaw;
      you.pitch = 0;
      you.pos = [g.pos[0] - f[0] * 2, g.pos[1], g.pos[2] - f[2] * 2];
      b.warpCool = 0;
      scene.frame(1 / 30);
    };
    scene.goTo('mars');
    // Its code may still be on the way: you stay in the ride until it is here.
    through(DOOR_MARS);
    expect(events.some((e) => e.type === 'travel' && e.to === 'jungle')).toBe(true);
    run(scene, 1);
    if (scene.place === 'mars') expect(scene.tunnelAt).toBeLessThan(TUNNEL_SWAP);
    await vi.waitFor(() => {
      scene.frame(1 / 30);
      expect(scene.place).toBe('jungle');
    }, 45000);
    run(scene, TUNNEL_TIME);
    expect(scene.tunnelAt).toBe(-1);
    expect(shows('redLake')).toBe(true);
    expect(shows('desert')).toBe(false);
    expect(scene.battle.city.length).toBeGreaterThan(100);
    // A new round here starts here.
    scene.reset();
    expect(scene.place).toBe('jungle');
    through(scene.battle.gate);
    run(scene, 0.3);
    expect(scene.tunnelAt).toBeGreaterThan(0);
    run(scene, TUNNEL_TIME);
    expect(scene.place).toBe('mars');
    expect(shows('redLake')).toBe(false);
    // Out of the desert door, which stands there now.
    expect(dist(playerOf(scene.battle).pos, DOOR_MARS.pos)).toBeLessThan(400);
    expect(shows('mouth')).toBe(true);
    // The jungle is not kept beside all of Mars.
    expect(kept(scene, 'redLake')).toHaveLength(0);
    // It builds space, all of Mars twice and all of the jungle: three times as slow where coverage is
    // counted.
  });

  it('makes the desert again when the phone took the graphics card and gave it back empty', () => {
    // On a phone, as it says: lighter than on a desk, and Mars is built twice here.
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { scene, canvas } = make();
    vi.unstubAllGlobals();
    expect(scene.phone).toBe(true);
    scene.goTo('mars');
    const [sand] = kept(scene, 'desert');
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(kept(scene, 'desert')).toHaveLength(1);
    expect(kept(scene, 'desert')[0]).not.toBe(sand);
    expect(kept(scene, 'desert')[0].visible).toBe(true);
    run(scene, 0.1);
  });

  it('flies through the Mars gate into a fight over the desert, and back out again', () => {
    const { scene } = make();
    const events: BattleEvent[] = [];
    scene.onEvent = (e) => events.push(e);
    const lineUpGate = () => {
      const b = scene.battle;
      const you = playerOf(b);
      const f = faceOf(b.gate.yaw);
      you.yaw = b.gate.yaw;
      you.pitch = 0;
      you.pos = [b.gate.pos[0] - f[0] * 2, b.gate.pos[1], b.gate.pos[2] - f[2] * 2];
      b.warpCool = 0;
    };
    lineUpGate();
    scene.frame(1 / 30);
    // The dive first, the desert swapped in behind it.
    expect(scene.place).toBe('space');
    expect(scene.tunnelAt).toBeGreaterThanOrEqual(0);
    run(scene, 0.3);
    run(scene, TUNNEL_TIME);
    expect(scene.tunnelAt).toBe(-1);
    expect(scene.place).toBe('mars');
    expect(scene.battle.place).toBe('mars');
    expect(scene.battle.rocks).toEqual([]);
    expect(events.some((e) => e.type === 'travel' && e.to === 'mars')).toBe(true);
    expect(events.some((e) => e.type === 'radio')).toBe(true);
    let desert = false;
    graph(scene).traverseVisible((o) => {
      if (o.userData.desert) desert = true;
    });
    expect(desert).toBe(true);
    run(scene, 0.5);
    scene.reset();
    expect(scene.battle.place).toBe('mars');
    lineUpGate();
    scene.frame(1 / 30);
    run(scene, TUNNEL_TIME);
    expect(scene.place).toBe('space');
    desert = false;
    graph(scene).traverseVisible((o) => {
      if (o.userData.desert) desert = true;
    });
    expect(desert).toBe(false);
  });

  it('shows a life bar over a gun once it is hit', () => {
    const { scene } = make();
    const bars = () => {
      let n = 0;
      graph(scene).traverseVisible((o) => {
        if (o.children.some((c) => c.userData.fill)) n++;
      });
      return n;
    };
    scene.frame(1 / 30);
    expect(bars()).toBe(0);
    const gun = scene.mission.turrets.find((t) => t.alive && t.on >= 0);
    if (!gun) throw new Error('no gun');
    gun.hp = gun.maxHp / 3;
    scene.frame(1 / 30);
    expect(bars()).toBe(1);
  });
});

const vec = (p: [number, number, number]) => new THREE.Vector3(...p);

describe('round 8 in the scene', () => {
  const cam = (s: SpaceScene) =>
    (s as unknown as { camera: import('three').PerspectiveCamera }).camera;

  it('steps the views; the far one sits farther back, the cockpit hides your ship', () => {
    const { scene, statuses } = make();
    const you = playerOf(scene.battle);
    scene.battle.rocks = [];
    run(scene, 0.5);
    const near = cam(scene).position.distanceTo(vec(you.pos));
    expect(scene.nextView()).toBe('far');
    run(scene, 1);
    const far = cam(scene).position.distanceTo(vec(you.pos));
    expect(far).toBeGreaterThan(near);
    expect(FAR.back).toBeGreaterThan(CHASE.back);
    expect(scene.nextView()).toBe('cockpit');
    run(scene, 0.2);
    expect(statuses.at(-1)?.view).toBe('cockpit');
    const eye = cam(scene).position.distanceTo(vec(you.pos));
    expect(eye).toBeLessThan(3);
    expect(scene.nextView()).toBe('chase');
    scene.dispose();
  });

  it('pulls the camera back and wider on boost', () => {
    const { scene } = make();
    scene.battle.rocks = [];
    run(scene, 0.5);
    const fov0 = cam(scene).fov;
    scene.pad.boost = true;
    run(scene, 3);
    expect(cam(scene).fov).toBeGreaterThan(fov0 + 4);
    scene.dispose();
  });

  it('calls the squadron, changes a gun’s choice, and reports both', () => {
    const { scene, statuses } = make();
    // The squadron already flies with you; once it is down and the wait is over, C calls it.
    expect(scene.callWing()).toBe(false);
    for (const w of scene.battle.crafts.filter((c) => c.wing >= 0)) w.alive = false;
    expect(scene.callWing()).toBe(true);
    expect(statuses.at(-1)?.wing).toBe(SQUAD);
    expect(scene.callWing()).toBe(false);
    expect(scene.nextMod()).toBe('twin');
    expect(statuses.at(-1)?.mods.lasers).toBe('twin');
    // The choice outlives a new battle.
    scene.reset();
    expect(scene.battle.mods.lasers).toBe('twin');
    scene.dispose();
  });

  it('keeps a downed fighter in view while it spins down, then hides it', () => {
    const { scene } = make();
    const events: BattleEvent[] = [];
    scene.onEvent = (e) => events.push(e);
    const b = scene.battle;
    const p = b.crafts.find((c) => c.kind === 'gunship');
    if (!p) throw new Error('no gunship');
    const views = (scene as unknown as { views: Map<number, { group: { visible: boolean } }> })
      .views;
    damage(b, p, 999);
    scene.frame(1 / 30);
    expect(p.alive).toBe(false);
    expect(p.wreck).toBeGreaterThan(0);
    expect(views.get(p.id)?.group.visible).toBe(true);
    run(scene, 2);
    expect(p.wreck).toBe(0);
    expect(p.alive).toBe(false);
    expect(views.get(p.id)?.group.visible).toBe(false);
    scene.dispose();
  });

  it('passes the voices, the jam and the sound barrier on, and draws the war', () => {
    const { scene } = make();
    const events: BattleEvent[] = [];
    scene.onEvent = (e) => events.push(e);
    scene.pad.boost = true;
    scene.battle.rocks = [];
    run(scene, 6);
    expect(events.map((e) => e.type)).toContain('sonic');
    expect(scene.war.flak.length).toBe(3);
    scene.dispose();
  });
});

describe('round 9 in the scene', () => {
  const cam = (s: SpaceScene) =>
    (s as unknown as { camera: import('three').PerspectiveCamera }).camera;

  it('stretches the camera on the travel drive and keeps your ship close at speed', () => {
    const { scene, statuses } = make();
    const b = scene.battle;
    b.rocks = [];
    for (const c of b.crafts) if (!c.player) c.pos = [9000 + c.id * 50, 0, 9000];
    const you = playerOf(b);
    you.pos = [0, 0, 0];
    you.yaw = Math.PI / 2;
    run(scene, 0.5);
    const fov0 = cam(scene).fov;
    scene.pad.boost = true;
    run(scene, 6);
    expect(statuses.at(-1)?.drive).toBe(true);
    expect(you.speed).toBeGreaterThan(400);
    expect(cam(scene).fov).toBeGreaterThan(fov0 + 16);
    expect(cam(scene).position.distanceTo(vec(you.pos))).toBeLessThan(30);
    scene.dispose();
  });

  it('keeps the far sky round the camera wherever you fly', () => {
    const { scene } = make();
    const planet = (scene as unknown as { planet: import('three').Group }).planet;
    run(scene, 0.2);
    const off = planet.position.clone().sub(cam(scene).position);
    playerOf(scene.battle).pos = [2000, 0, 2000];
    run(scene, 0.5);
    expect(planet.position.clone().sub(cam(scene).position).distanceTo(off)).toBeLessThan(1);
  });
});

describe('the energy tunnel', () => {
  type Drawn = { scene: import('three').Scene; camera: import('three').PerspectiveCamera };
  /** Every place drawn in one frame, in order (the glow over them is a picture of the picture). */
  const drawn = (s: SpaceScene) => {
    const out: Drawn[] = [];
    (s as unknown as { glow: { on: boolean } }).glow.on = false;
    const r = (s as unknown as { renderer: { render(a: unknown, b: unknown): void } }).renderer;
    const was = r.render;
    r.render = (a, b) => void out.push({ scene: a, camera: b } as Drawn);
    s.frame(1 / 30);
    r.render = was;
    return out;
  };
  const enter = () => {
    const made = make();
    const { scene } = made;
    scene.frame(1 / 30);
    const you = playerOf(scene.battle);
    const f = faceOf(PORTAL_A.yaw);
    you.pos = [PORTAL_A.pos[0] - f[0], PORTAL_A.pos[1], PORTAL_A.pos[2] - f[2]];
    you.yaw = PORTAL_A.yaw;
    you.pitch = 0;
    scene.battle.warpCool = 0;
    scene.frame(1 / 30);
    return made;
  };
  const ship = (s: SpaceScene) => {
    const views = (s as unknown as { views: Map<number, { group: import('three').Group }> }).views;
    return views.get(playerOf(s.battle).id)?.group as import('three').Group;
  };

  it('carries you through a portal too, not only the gate to Mars, and stays in space', () => {
    const { scene } = enter();
    expect(scene.tunnelAt).toBeGreaterThanOrEqual(0);
    expect(scene.status().falling).toBe(true);
    run(scene, TUNNEL_TIME);
    expect(scene.tunnelAt).toBe(-1);
    expect(scene.status().falling).toBe(false);
    expect(scene.place).toBe('space');
    scene.dispose();
  });

  it('shows your ship in front of you the whole way down, then hands it back to the fight', () => {
    const { scene } = enter();
    while (scene.tunnelAt >= 0 && scene.tunnelAt < TUNNEL_TIME - 0.1) {
      const last = drawn(scene).at(-1) as Drawn;
      const you = ship(scene);
      expect(you.visible).toBe(true);
      expect(you.parent).toBe(last.scene);
      last.camera.updateMatrixWorld();
      const at = you.position.clone().project(last.camera);
      expect(Math.abs(at.x)).toBeLessThan(0.7);
      expect(Math.abs(at.y)).toBeLessThan(0.7);
      expect(at.z).toBeLessThan(1);
    }
    run(scene, 0.5);
    expect(ship(scene).parent).toBe(graph(scene));
    scene.dispose();
  });

  it('draws the world only through its far end', () => {
    const { scene } = enter();
    expect(drawn(scene)).toHaveLength(1);
    run(scene, TUNNEL_TIME / 2);
    expect(drawn(scene)).toHaveLength(1);
    run(scene, TUNNEL_TIME / 2 - 0.4);
    expect(drawn(scene)).toHaveLength(2);
    scene.dispose();
  });

  it('lasts under three seconds when nothing has to be waited for', () => {
    const { scene } = enter();
    let secs = 0;
    for (; scene.tunnelAt >= 0 && secs < 20; secs += 1 / 30) scene.frame(1 / 30);
    expect(secs).toBeLessThan(3);
    scene.dispose();
  });

  it('starts making Mars ready as you fly at its gate, not beside it', () => {
    const { scene } = make();
    const view = scene as unknown as { readying: boolean };
    const { gate } = scene.battle;
    const f = faceOf(gate.yaw);
    const you = playerOf(scene.battle);
    const stand = (yaw: number) => {
      you.pos = [gate.pos[0] - f[0] * 1500, gate.pos[1], gate.pos[2] - f[2] * 1500];
      you.yaw = yaw;
      you.pitch = 0;
      scene.frame(1 / 30);
    };
    stand(gate.yaw + Math.PI);
    expect(view.readying).toBe(false);
    stand(gate.yaw);
    expect(view.readying).toBe(true);
    expect(scene.place).toBe('space');
    scene.dispose();
  });

  it('has your ship mirror the world round you in the shaft, and as ever once you are out', () => {
    const { scene } = enter();
    const cam = (scene as unknown as { camera: import('three').PerspectiveCamera }).camera;
    const mirror = () => {
      const out: import('three').MeshStandardMaterial[] = [];
      ship(scene).traverse((o) => {
        const m = (o as import('three').Mesh).material as import('three').MeshStandardMaterial;
        if (m?.isMeshStandardMaterial) out.push(m);
      });
      return out;
    };
    const last = drawn(scene).at(-1) as Drawn;
    expect(mirror().length).toBeGreaterThan(0);
    for (const m of mirror()) {
      // Turned back by it, the shaft's camera looks where the world's camera looks.
      const q = cam.quaternion.clone().setFromEuler(m.envMapRotation).invert();
      expect(q.multiply(last.camera.quaternion).angleTo(cam.quaternion)).toBeLessThan(0.01);
    }
    run(scene, TUNNEL_TIME);
    for (const m of mirror()) expect(m.envMapRotation.x).toBeCloseTo(0);
    scene.dispose();
  });

  it('puts the markers away while you fall', () => {
    const { scene, marks } = enter();
    const goals: GoalMark[] = [];
    scene.onGoal = (g) => goals.push(g);
    run(scene, 1);
    expect(goals.at(-1)?.visible).toBe(false);
    expect(marks.at(-1)?.visible).toBe(false);
    run(scene, TUNNEL_TIME);
    expect(goals.at(-1)?.visible).toBe(true);
    scene.dispose();
  });
});

describe('out of the triangle gate', () => {
  const gate = (s: SpaceScene) =>
    (s as unknown as { exit: { group: import('three').Group } }).exit.group;
  const carrier = (s: SpaceScene) =>
    (s as unknown as { motherships: import('three').Object3D[] }).motherships[0];

  it('waits for the first pictures, then flies you to where the fight begins', () => {
    const { scene, statuses } = make();
    const b = scene.battle;
    const you = playerOf(b);
    const start = [...you.pos];
    const f = faceOf(you.yaw);
    const left = () => start.reduce((sum, v, i) => sum + (v - you.pos[i]) * f[i], 0);
    const out = vi.fn();
    const events: BattleEvent[] = [];
    scene.onEvent = (e) => events.push(e);
    scene.depart(out);
    expect(statuses.at(-1)?.leaving).toBe(true);
    const far = left();
    expect(far).toBeGreaterThan(200);
    expect(out).not.toHaveBeenCalled();
    scene.frame(1 / 30);
    expect(left()).toBeCloseTo(far);
    // In the tunnel you see no hull before you, but the gate itself.
    expect(carrier(scene).visible).toBe(false);
    expect(gate(scene).visible).toBe(true);
    run(scene, 0.2);
    expect(out).toHaveBeenCalledTimes(1);
    run(scene, DEPART_TIME - 0.5);
    expect(carrier(scene).visible).toBe(true);
    expect(events).toEqual([]);
    while (scene.leavingAt >= 0) scene.frame(1 / 30);
    // At most a step past it: the fight has begun.
    expect(Math.abs(left())).toBeLessThan(5);
    expect(statuses.at(-1)?.leaving).toBe(false);
    expect(out).toHaveBeenCalledTimes(1);
    scene.dispose();
  });

  it('never leaves the light over you when a new round starts first', () => {
    const { scene } = make();
    const out = vi.fn();
    scene.depart(out);
    scene.reset();
    expect(out).toHaveBeenCalledTimes(1);
    expect(scene.leavingAt).toBe(-1);
    scene.dispose();
  });
});

describe('round 14: phone speed', () => {
  it('drops the glow for good the first time the device cannot keep up', () => {
    const { scene } = make();
    const inside = scene as unknown as {
      glow: { on: boolean };
      sharpen(ratio: number): void;
      renderer: { getPixelRatio(): number };
    };
    const was = inside.renderer.getPixelRatio();
    inside.sharpen(was);
    expect(inside.glow.on).toBe(true);
    inside.sharpen(was * 0.8);
    expect(inside.glow.on).toBe(false);
    inside.sharpen(was);
    expect(inside.glow.on).toBe(false);
    scene.dispose();
  });

  it('draws lighter on a phone: no antialiasing, no kept frame, sharpness 1', async () => {
    const three = (await import('three')) as unknown as {
      WebGLRenderer: { made: Record<string, unknown>[] };
    };
    const was = window.matchMedia;
    window.matchMedia = ((q: string) => ({
      matches: q.includes('coarse'),
    })) as typeof window.matchMedia;
    try {
      const { scene } = make();
      expect(scene.phone).toBe(true);
      const opts = three.WebGLRenderer.made.at(-1);
      expect(opts?.antialias).toBe(false);
      expect(opts?.preserveDrawingBuffer).toBe(false);
      expect(scene.budget.step).toBe(2);
      scene.dispose();
    } finally {
      window.matchMedia = was;
    }
  });

  it('keeps antialiasing on a computer', async () => {
    const three = (await import('three')) as unknown as {
      WebGLRenderer: { made: Record<string, unknown>[] };
    };
    const { scene } = make();
    expect(scene.phone).toBe(false);
    expect(three.WebGLRenderer.made.at(-1)?.antialias).toBe(true);
    scene.dispose();
  });
});

describe('getting to a far place without a stop', () => {
  const inside = (s: SpaceScene) =>
    s as unknown as {
      marsReady: boolean;
      readying: boolean;
      renderer: { unseen: number };
    };

  it('makes Mars ready a piece at a time in the start menu, unseen, and rides straight in', () => {
    const { scene } = make();
    const view = inside(scene);
    // In the fight nothing is built: it would make the flying stutter.
    run(scene, 1);
    expect(view.readying).toBe(false);
    scene.show('ship', true);
    let turns = 0;
    for (; !view.marsReady && turns < 20000; turns++) scene.frame(1 / 30);
    expect(view.marsReady).toBe(true);
    // Many small turns, not one long one.
    expect(turns).toBeGreaterThan(200);
    expect(view.renderer.unseen).toBeGreaterThan(200);
    expect(scene.place).toBe('space');
    let desert = false;
    graph(scene).traverseVisible((o) => {
      if (o.userData.desert) desert = true;
    });
    expect(desert).toBe(false);
    scene.show(null);
    scene.startRally();
    // Nothing left to wait for: you are there at once.
    scene.frame(1 / 30);
    expect(scene.place).toBe('mars');
    expect(scene.rally?.phase).toBe('grid');
  });

  it('keeps the planet of the sky from place to place, until you choose another', () => {
    const { scene } = make();
    const planet = () => (scene as unknown as { planet: THREE.Group }).planet;
    const first = planet();
    scene.reset();
    scene.setDesign({ ...DEFAULT_SPACE_DESIGN, station: 'needle' });
    expect(planet()).toBe(first);
    scene.setDesign({ ...DEFAULT_SPACE_DESIGN, planet: 'saturn' });
    expect(planet()).not.toBe(first);
    expect(first.parent).toBeNull();
  });

  it('lets go of the old ships and props only once the new ones have their shaders', () => {
    const { scene } = make();
    const order: string[] = [];
    const r = (scene as unknown as { renderer: { compile(): void } }).renderer;
    r.compile = () => order.push('compile');
    const mesh = [...graph(scene).children]
      .flatMap((o) => {
        const all: THREE.Mesh[] = [];
        o.traverse((x) => {
          if (x instanceof THREE.Mesh && x.name === '') all.push(x);
        });
        return all;
      })
      .filter((m) => !Array.isArray(m.material));
    for (const m of new Set(mesh.map((x) => x.material as THREE.Material)))
      m.addEventListener('dispose', () => order.push('gone'));
    scene.reset();
    expect(order).toContain('gone');
    expect(order[0]).toBe('compile');
  });
});

describe('the Mars Rally in the scene', () => {
  // Building Mars takes a while: these tests share one, each with a fresh fight.
  let shared: SpaceScene | null = null;
  const overMars = () => {
    shared ??= make().scene;
    shared.goTo('mars');
    return shared;
  };

  it('puts you straight on the grid from space, without a tunnel, the fight out of sight', () => {
    const { scene } = make();
    const goals: GoalMark[] = [];
    const said: BattleEvent[] = [];
    scene.onGoal = (g) => goals.push(g);
    scene.onEvent = (e) => said.push(e);
    scene.startRally();
    expect(scene.rally).toBeNull();
    // The atom is over it all: the fight holds, and nothing of it is drawn.
    const view = scene as unknown as { drawTunnel(): void };
    const draw = vi.spyOn(view, 'drawTunnel');
    const before = playerOf(scene.battle).pos;
    scene.frame(1 / 30);
    expect(scene.status().landing).toBe(true);
    expect(draw).not.toHaveBeenCalled();
    expect(playerOf(scene.battle).pos).toEqual(before);
    for (let i = 0; scene.status().landing && i < 9000; i++) {
      scene.frame(1 / 30);
      expect(scene.tunnelAt).toBe(-1);
    }
    expect(draw).toHaveBeenCalled();
    // Nobody tells you how to find a race you are already in.
    expect(said.filter((e) => e.type === 'radio')).toHaveLength(0);
    expect(scene.place).toBe('mars');
    expect(scene.rally?.phase).toBe('grid');
    const hp = playerOf(scene.battle).hp;
    scene.endFilm();
    run(scene, GRID_TIME + 1);
    const s = scene.status();
    expect(s.race?.phase).toBe('race');
    expect(s.race?.speed).toBeGreaterThan(50);
    expect(playerOf(scene.battle).pos).toEqual(yourRacer(scene.rally as never).pos);
    expect(playerOf(scene.battle).hp).toBe(hp);
    expect(goals.at(-1)?.name).toMatch(/Gate|Start line/);
    // Your Shockwave waits with the fight, even fully charged with a pirate beside you.
    const pirate = scene.battle.crafts.find((c) => c.kind === 'gunship');
    if (!pirate) throw new Error('no gunship');
    const [x, y, z] = playerOf(scene.battle).pos;
    pirate.pos = [x + 20, y, z];
    scene.battle.charge = WAVE_KILLS;
    expect(scene.shockwave()).toBe(false);
    // Asked for twice, it is still the same race.
    const same = scene.rally;
    scene.startRally();
    expect(scene.rally).toBe(same);
  });

  it('holds the count while the drone films the start, whole once and short after that', () => {
    const scene = overMars();
    const said: BattleEvent[] = [];
    scene.onEvent = (e) => said.push(e);
    const film = () => {
      scene.endRally();
      said.length = 0;
      scene.startRally('ship', 'canyon');
      // The canyon's own people may still be on their way.
      for (let i = 0; scene.status().landing && i < 9000; i++) scene.frame(1 / 30);
      const you = [...yourRacer(scene.rally as never).pos];
      expect(scene.status().film).not.toBeNull();
      let t = 0;
      for (; scene.status().film && t < 60; t += 1 / 15) {
        expect(scene.rally?.phase).toBe('grid');
        expect(yourRacer(scene.rally as never).pos).toEqual(you);
        expect(said).toHaveLength(0);
        scene.frame(1 / 15);
      }
      return t;
    };
    expect(film()).toBeCloseTo(lengthOf(shotsFor('canyon', false)), 0);
    expect(said.length).toBeGreaterThan(0);
    run(scene, GRID_TIME + 0.2);
    expect(scene.rally?.phase).toBe('race');
    expect(film()).toBeCloseTo(lengthOf(shotsFor('canyon', true)), 0);
    scene.endRally();
    expect(scene.status().film).toBeNull();
  });

  it('stands still after the line while they celebrate, then shows the result', async () => {
    const files = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const raw = readFileSync(`public${url}`);
      return new Response(new Uint8Array(raw));
    });
    const scene = overMars();
    scene.startRally('ship', 'canyon');
    for (let i = 0; scene.status().landing && i < 9000; i++) scene.frame(1 / 30);
    scene.endFilm();
    const rally = scene.rally as Rally;
    rally.phase = 'race';
    rally.time = 10;
    run(scene, 0.2);
    expect(scene.status().finale).toBeNull();
    const party = () => files.mock.calls.filter(([url]) => `${url}`.includes('/party/'));
    // Everybody who races, their crews and the general; your own robot is made on the spot.
    const { near, far } = comersFor(TRACKS.canyon.rivals, '');
    await vi.waitFor(() => expect(party()).toHaveLength(near.length + far.length), 5000);
    await new Promise((r) => setTimeout(r, 50));
    yourRacer(rally).done = rally.time;
    rally.phase = 'done';
    run(scene, 0.2);
    expect(scene.status().finale).toBe('line');
    // Too early to skip anything.
    scene.endFinale();
    run(scene, ROLL_ON);
    expect(scene.status().finale).toBe('film');
    const at = [...yourRacer(rally).pos];
    run(scene, 1);
    expect(yourRacer(rally).pos).toEqual(at);
    scene.endFinale();
    expect(scene.status().finale).toBeNull();
    expect(scene.status().race?.phase).toBe('done');
    scene.endRally();
    run(scene, 0.2);
    expect(scene.status().race).toBeNull();
    files.mockRestore();
  });

  it('leaves for the fight, climbing', () => {
    const scene = overMars();
    scene.startRally();
    run(scene, 1);
    const y = playerOf(scene.battle).pos[1];
    scene.endRally();
    expect(scene.rally).toBeNull();
    expect(scene.status().race).toBeNull();
    expect(playerOf(scene.battle).pos[1]).toBeGreaterThan(y);
    expect(playerOf(scene.battle).pitch).toBeGreaterThan(0);
  });

  it('takes you in when you fly low through the start, not just after you left it', () => {
    const scene = overMars();
    const g = GATES[0];
    const pass = () => {
      const you = playerOf(scene.battle);
      you.pos = [g.x - Math.sin(g.yaw) * 1, -320 + 40, g.z - Math.cos(g.yaw) * 1];
      you.yaw = g.yaw;
      you.pitch = 0;
      scene.frame(1 / 30);
    };
    pass();
    expect(scene.rally).not.toBeNull();
    scene.endRally();
    pass();
    expect(scene.rally).toBeNull();
    run(scene, RALLY_REST);
    playerOf(scene.battle).alive = true;
    pass();
    expect(scene.rally).not.toBeNull();
  });

  it('races the hover bike you chose, your ship out of sight, until you choose the ship', () => {
    const scene = overMars();
    scene.endRally();
    scene.startRally('nomad');
    run(scene, 0.2);
    const bike = () => (scene as unknown as { rallyBike: RallyBike | null }).rallyBike;
    expect(bike()?.id).toBe('nomad');
    expect(bike()?.group.visible).toBe(true);
    const at = bike()?.group.position;
    expect(at?.x).toBeCloseTo(playerOf(scene.battle).pos[0], 0);
    scene.endRally();
    run(scene, 0.1);
    expect(bike()?.group.visible).toBe(false);
    scene.startRally('racer');
    expect(bike()?.id).toBe('racer');
    scene.endRally();
    scene.startRally('ship');
    run(scene, 0.1);
    expect(bike()?.group.visible).toBe(false);
  });

  it('makes Mars behind the choice of your ride, and draws nothing of the fight meanwhile', () => {
    const { scene } = make();
    const view = scene as unknown as {
      drawTunnel(): void;
      marsReady: boolean;
      readyFor(which: 'rally', ms: number): boolean;
    };
    const draw = vi.spyOn(view, 'drawTunnel');
    scene.cover('rally');
    for (let i = 0; !view.readyFor('rally', 0) && i < 9000; i++) scene.frame(1 / 30);
    expect(view.readyFor('rally', 0)).toBe(true);
    // Only what the rally shows: the rest of Mars is for whoever flies there.
    expect(view.marsReady).toBe(false);
    expect(scene.place).toBe('space');
    expect(draw).not.toHaveBeenCalled();
    // Changed your mind: the fight goes on.
    scene.cover(null);
    scene.frame(1 / 30);
    expect(draw).toHaveBeenCalled();
    // The rally does not wait for the robots of the canyon, the fight over Mars neither.
    const folk = () =>
      (scene as unknown as { lots: { folk?: { here: boolean } } }).lots.folk?.here ?? false;
    const said: BattleEvent[] = [];
    scene.onEvent = (e) => said.push(e);
    scene.flyMars();
    for (let i = 0; scene.status().landing && i < 9000; i++) scene.frame(1 / 30);
    expect(view.marsReady).toBe(true);
    expect(scene.place).toBe('mars');
    expect(scene.rally).toBeNull();
    expect(said.filter((e) => e.type === 'radio')).toHaveLength(1);
    expect(folk()).toBe(false);
    // The race among them does.
    run(scene, 0.2);
    scene.startRally('ship', 'canyon');
    expect(scene.status().landing).toBe(true);
    run(scene, 0.2);
    expect(folk()).toBe(true);
    expect(scene.status().race?.name).toBe('Canyon Race');
  });

  it('sent straight to a race, makes only what it shows, and the rest of Mars once you leave it', () => {
    const { scene } = make({ straight: true });
    const inside = scene as unknown as {
      station?: THREE.Group;
      rallyView: object | null;
      lots: Record<string, { here: boolean } | undefined>;
    };
    const here = () => Object.keys(inside.lots).filter((id) => inside.lots[id]?.here);
    // Nothing of the fight in space.
    expect(inside.station).toBeUndefined();
    scene.cover('canyon');
    scene.frame(1 / 30);
    scene.startRally('ship', 'canyon');
    for (let i = 0; scene.status().landing && i < 20000; i++) scene.frame(1 / 30);
    expect(scene.status().race?.name).toBe('Canyon Race');
    expect(here().sort()).toEqual(['canyon', 'canyonLand', 'folk', 'ground', 'walls']);
    expect(inside.rallyView).toBeNull();
    // While you race, nothing is made: it would make the driving stutter.
    scene.endFilm();
    run(scene, GRID_TIME + 1);
    expect(here()).toHaveLength(5);
    expect(inside.lots.wide).toBeUndefined();
    scene.endRally();
    // Out of it you can fly anywhere: the atom is over it until all is there.
    scene.frame(1 / 30);
    expect(scene.status().landing).toBe(true);
    for (let i = 0; scene.status().landing && i < 20000; i++) scene.frame(1 / 30);
    expect(here()).toHaveLength(8);
    expect(scene.place).toBe('mars');
    expect(scene.rally).toBeNull();
    expect(inside.station).toBeDefined();
    scene.dispose();
  });

  it('races in the canyon too, and leaves you over its rim', () => {
    const scene = overMars();
    const goals: GoalMark[] = [];
    scene.onGoal = (g) => goals.push(g);
    scene.endRally();
    scene.startRally('ship', 'canyon');
    scene.endFilm();
    run(scene, GRID_TIME + 0.5);
    expect(scene.status().race?.name).toBe('Canyon Race');
    expect(goals.at(-1)?.name).toMatch(/Gate|Start line/);
    // Asked for again without saying which, it is the same race.
    (scene.rally as NonNullable<typeof scene.rally>).phase = 'done';
    scene.startRally();
    expect(scene.status().race?.name).toBe('Canyon Race');
    const you = () => playerOf(scene.battle).pos;
    // Out over the still water you see it from lower, farther back and wider, and yourself in it.
    const { camera, twin } = scene as unknown as {
      camera: THREE.PerspectiveCamera;
      twin: { group: THREE.Group };
    };
    const rally = scene.rally as NonNullable<typeof scene.rally>;
    rally.phase = 'race';
    const seenAt = (s: number) => {
      const c = rally.track.at(s);
      // Twice: the first time the camera is still on its way there.
      for (let go = 0; go < 2; go++) {
        const me = yourRacer(rally);
        me.pos = [c.x, rally.track.floor(c.x, c.z) - 320 + 3, c.z];
        me.yaw = me.heading = c.yaw;
        me.speed = 60;
        run(scene, 1);
      }
      const [x, y, z] = you();
      const back = Math.hypot(camera.position.x - x, camera.position.z - z);
      return { back, up: camera.position.y - y, fov: camera.fov, mirrored: twin.group.visible };
    };
    const [before, over] = [seenAt(4120), seenAt(HALL.from + 100)];
    expect(before.mirrored).toBe(false);
    expect(over.mirrored).toBe(true);
    expect(over.back).toBeGreaterThan(before.back + 2);
    expect(over.up).toBeLessThan(before.up + 0.3);
    expect(over.fov).toBeGreaterThan(before.fov + 5);
    scene.endRally();
    const { s, off } = onCanyon(you()[0], you()[2]);
    expect(you()[1] + 320).toBeGreaterThan(wallHigh(s, off < 0 ? -1 : 1));
  });

  it('stands at your team after the race on a bike, before the result', () => {
    const scene = overMars();
    const { camera } = scene as unknown as { camera: THREE.PerspectiveCamera };
    window.localStorage.setItem('ride.tune', JSON.stringify({ ram: { line: 2 } }));
    const start = (ride: 'ship' | 'nomad', which: 'canyon' | 'rally') => {
      scene.endRally();
      scene.startRally(ride, which, 'ram');
      for (let i = 0; scene.status().landing && i < 9000; i++) scene.frame(1 / 30);
      scene.endFilm();
      return scene.rally as Rally;
    };
    // Nobody comes to the party: there is no net here.
    const finish = (rally: Rally) => {
      rally.phase = 'race';
      run(scene, 0.1);
      expect(scene.status().pit).toBeNull();
      rally.phase = 'done';
      run(scene, 0.2);
      const soon = scene.status().pit;
      run(scene, ROLL_ON + 1);
      return soon;
    };
    // A ship has no team at the side of the way, and wears nothing of the bike's.
    const flown = start('ship', 'canyon');
    expect(flown.tune.line).toBe(0);
    expect(finish(flown)).toBeNull();
    expect(scene.status().pit).toBeNull();
    // The bike rides as they left it.
    const rally = start('nomad', 'canyon');
    expect(rally.tune).toEqual({ line: 2, flame: 0, weight: 0 });
    expect(scene.pitMouth()).toBeNull();
    scene.goOn();
    expect(finish(rally)).toBe('soon');
    expect(scene.status().pit).toBe('now');
    // The camera is at the place of your team, not at the line where you came in.
    const { at } = pitSpot('communist').bike;
    expect(Math.hypot(camera.position.x - at[0], camera.position.z - at[2])).toBeLessThan(25);
    expect(scene.pitMouth()).not.toBeNull();
    scene.lookPit('levers');
    run(scene, 0.5);
    scene.goOn();
    expect(scene.status()).toMatchObject({ pit: null, race: { phase: 'done' } });
    run(scene, 0.2);
    expect(scene.pitMouth()).toBeNull();
    expect(scene.status().pit).toBeNull();
    // The next race begins at the line again.
    scene.startRally();
    expect(scene.status().pit).toBeNull();
    window.localStorage.removeItem('ride.tune');
    scene.endRally();
  });

  it('takes you into the canyon when you fly low through the passage in the wall', () => {
    const scene = overMars();
    scene.endRally();
    run(scene, RALLY_REST);
    const pilot = playerOf(scene.battle);
    pilot.alive = true;
    pilot.pos = [MOUTH.x + 1, -320 + 60, MOUTH.z];
    pilot.yaw = -Math.PI / 2;
    pilot.pitch = 0;
    scene.frame(1 / 30);
    expect(scene.status().race?.name).toBe('Canyon Race');
    scene.endRally();
    scene.startRally('ship', 'rally');
    expect(scene.status().race?.name).toBe('Mars Rally');
    scene.endRally();
  });

  it('starts another race only once this one is over', () => {
    const scene = overMars();
    scene.startRally();
    const first = scene.rally as NonNullable<typeof scene.rally>;
    first.phase = 'done';
    scene.startRally();
    expect(scene.rally).not.toBe(first);
    expect(scene.rally?.phase).toBe('grid');
  });
});

describe('aliens on your ship', () => {
  it('land, are told to the panel, and are gone in a new fight', () => {
    const { scene, statuses } = make();
    const seen: BattleEvent[] = [];
    scene.onEvent = (e) => seen.push(e);
    scene.boarding.next = 0;
    for (let i = 0; i < 180; i++) scene.frame(1 / 60);
    expect(statuses.at(-1)?.boarders).toBe(2);
    expect(seen.some((e) => e.type === 'boarders' && e.what === 'on')).toBe(true);
    scene.reset();
    expect(scene.boarding.list).toHaveLength(0);
    scene.dispose();
  });
});

describe('the fight the story opens with', () => {
  it('hangs over Mars, points at one place, and ends with a gold shot', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 800;
    const scene = new SpaceScene(canvas, { autoplay: false, story: true });
    const goals: GoalMark[] = [];
    scene.onGoal = (m) => goals.push(m);
    scene.frame(1 / 30);
    expect(graph(scene).getObjectByName('mars')).toBeDefined();
    // The ring is round a pirate until the story has a place to fly to.
    expect(goals.at(-1)).toMatchObject({ visible: true, name: 'Pirate' });
    const you = playerOf(scene.battle);
    scene.aim = { name: 'There', pos: [you.pos[0], you.pos[1], you.pos[2] + 900] };
    scene.frame(1 / 30);
    expect(goals.at(-1)).toMatchObject({ visible: true, name: 'There' });
    // Whatever sits on your ship, its wings hold: a roll always throws it off.
    scene.battle.parts.wings = 0;
    scene.boarding.next = 0;
    for (let i = 0; i < 130; i++) scene.frame(1 / 60);
    expect(scene.status()).toMatchObject({ boarders: 2, parts: { wings: true } });
    expect(scene.roll(1)).toBe(true);
    for (let i = 0; i < 60; i++) scene.frame(1 / 60);
    expect(scene.status().boarders).toBe(0);
    // The ball of light and its drones stay out of it.
    expect(scene.swarm.moodTime).toBe(0);
    scene.battle.shield = 100;
    scene.strike();
    expect(you.alive).toBe(false);
    scene.strike();
    scene.frame(1 / 30);
    expect(scene.status().hp).toBe(0);
    scene.dispose();
  });
});
