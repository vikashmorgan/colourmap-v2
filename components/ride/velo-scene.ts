/**
 * The petit vélo, drawn (docs/specs/drive-velo.md). The rules are lib/art/velo-ride.ts; this puts
 * the bicycle, its rider and the crabs on the lizard's dunes, and follows close behind.
 */

import * as THREE from 'three';
import { buildSpaceCrab, type SpaceCrabView } from '@/components/mothership/space-crab';
import { yourBody } from '@/components/mothership/your-robot';
import { dropPictures, letGo } from '@/components/space/let-go';
import { inAir } from '@/components/space/mars-air';
import { lightMars } from '@/components/space/mars-night';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT } from '@/components/space/mars-props';
import { spaceEnv } from '@/components/space/props';
import { Dust } from '@/components/space/rally-fx';
import { type Begin, START } from '@/lib/art/lizard-land';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import type { CrabKind } from '@/lib/art/space-crabs';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import type { Ear } from '@/lib/art/space-sound';
import { standing } from '@/lib/art/stand-still';
import {
  BELL,
  crabsLeft,
  fireRockets,
  hop,
  newVelo,
  PEDAL,
  ringBell,
  STILL,
  stepVelo,
  takeEvents,
  type Velo,
  type VeloEvent,
  type VeloPad,
  WHEELS,
} from '@/lib/art/velo-ride';
import { buildVelo, type VeloView } from './velo';
import { BellRings, LightLine } from './velo-fx';
import { type RideWorld, rideWorld } from './world';

export interface VeloStatus {
  wave: number;
  /** Crabs still about in this wave, and rung away so far. */
  crabs: number;
  flown: number;
  /** The rockets burn, and are full. */
  burning: boolean;
  ready: boolean;
  /** A line to say, or null. */
  say: string | null;
}

const SAY: Partial<Record<VeloEvent['type'], string>> = {
  wave: 'Space crabs! Ring your bell.',
  clear: 'All clear.',
};
/** Half the width of the square of sand that takes shadows. */
const SHADE = 11;
/** Left alone this long (s), the camera comes round to his face, and he waves. */
const ALONE = 4;
const SUN = new THREE.Vector3(...MARS_LIGHT);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class VeloScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.1, 26000);
  readonly world: RideWorld;
  readonly velo: Velo;
  readonly phone: boolean;
  readonly bike: VeloView;
  pad: VeloPad = { ...STILL };
  onStatus: (s: VeloStatus) => void = () => {};
  onEvents: (events: VeloEvent[], ear: Ear) => void = () => {};
  private crabs = new Map<number, { kind: CrabKind; view: SpaceCrabView }>();
  private spare: { kind: CrabKind; view: SpaceCrabView }[] = [];
  private dust: Dust;
  private line = new LightLine();
  private rings = new BellRings();
  private sun = new THREE.DirectionalLight(MARS_SUNLIGHT.sun, MARS_SUNLIGHT.power);
  private fill = new THREE.HemisphereLight();
  private env: THREE.Texture;
  private budget: FrameBudget;
  private t = 0;
  private last = 0;
  private raf = 0;
  private statusAt = -1;
  private height = 1;
  private wide = 58;
  private rang = 9;
  private flame = 0;
  private alone = 0;
  /** 0 behind him, 1 round at his face. */
  private round = 0;
  private lean = 0;
  private nose = 0;
  private shake = 0;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      autoplay?: boolean;
      rand?: () => number;
      begin?: Begin;
      world?: RideWorld;
      robot?: boolean;
    } = {},
  ) {
    this.phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.phone,
      powerPreference: 'high-performance',
    });
    this.budget = newBudget(startStep(window.devicePixelRatio || 1, this.phone));
    r.setPixelRatio(RATIO_STEPS[this.budget.step]);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    if (r.shadowMap) {
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFShadowMap;
    }
    this.renderer = r;
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.background = new THREE.Color(MARS_SKY);
    this.scene.fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);
    this.scene.add(this.fill, this.sun, this.sun.target);
    this.sun.castShadow = true;
    const cam = this.sun.shadow.camera;
    [cam.left, cam.right, cam.top, cam.bottom] = [-SHADE, SHADE, SHADE, -SHADE];
    [cam.near, cam.far] = [1, 120];
    const size = this.phone ? 512 : 1024;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.bias = -0.001;
    this.sun.shadow.normalBias = 0.02;

    this.world = opts.world ?? rideWorld();
    const { at, yaw } = opts.begin ?? START;
    this.velo = newVelo(this.world.land, at, yaw, opts.rand);
    this.world.ground.around(...at, true);
    const you = opts.robot ? yourBody(this.env, !this.phone) : undefined;
    this.bike = buildVelo(this.env, you);
    warm(this.bike.group);
    this.dust = new Dust(this.phone ? 140 : 280);
    this.scene.add(
      this.world.group,
      this.bike.group,
      this.dust.points,
      this.line.mesh,
      this.rings.group,
    );
    // The first wave's crabs are made now, while the desert loads.
    for (let i = 0; i < 3; i++) this.shelve({ kind: 'scuttler', view: this.crab('scuttler', i) });
    this.draw(0, []);
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  /* ── What you press ───────────────────────────────────────── */

  bell(): boolean {
    return ringBell(this.velo);
  }

  hop(): boolean {
    return hop(this.velo);
  }

  rockets(): boolean {
    const done = fireRockets(this.velo);
    this.sendStatus(true);
    return done;
  }

  /* ── Running ──────────────────────────────────────────────── */

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.height = Math.max(1, h);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.wide = this.camera.aspect < 1 ? 66 : 54;
    this.camera.fov = this.wide;
    this.camera.updateProjectionMatrix();
  }

  start() {
    const loop = (now: number) => {
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
      this.last = now;
      const ratio = budgetFrame(this.budget, dt);
      if (ratio) this.renderer.setPixelRatio(ratio);
      if (!standing()) this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  frame(dt: number) {
    this.step(dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Everything of a frame but the drawing of it. */
  step(dt: number) {
    this.t += dt;
    const v = this.velo;
    stepVelo(v, this.world.land, this.pad, dt);
    const events = takeEvents(v);
    this.world.ground.around(...v.pos);
    const busy = this.pad.x !== 0 || this.pad.y !== 0 || Math.abs(v.speed) > 1 || v.air;
    this.alone = busy || v.crabs.length > 0 || events.length > 0 ? 0 : this.alone + dt;
    this.draw(dt, events);
    this.moveCamera(dt);
    this.world.update(this.t, this.camera);
    lightMars(this.scene, this.sun, this.fill);
    this.dust.update(dt, this.height * RATIO_STEPS[this.budget.step]);
    if (events.length > 0) this.onEvents(events, { pos: [v.pos[0], v.y, v.pos[1]], yaw: v.yaw });
    const said = events.map((e) => SAY[e.type]).find(Boolean);
    this.sendStatus(!!said, said);
  }

  private draw(dt: number, events: VeloEvent[]) {
    const v = this.velo;
    this.rang += dt;
    for (const e of events) {
      if (e.type === 'bell') this.rang = 0;
      if (e.type === 'touch') {
        this.burst(e.pos, this.phone ? 6 : 12, 1.1 * e.hard, 2.6);
        this.shake = Math.max(this.shake, 0.3 * e.hard);
      } else if (e.type === 'dig' || e.type === 'pop')
        this.burst(e.pos, this.phone ? 6 : 12, 2, 4.5);
      else if (e.type === 'nip') this.shake = 0.5;
    }
    this.drawBike(dt);
    this.drawCrabs(dt);
    this.rings.update(v.rings, BELL.reach, BELL.speed);
    const at = this.sun.target.position.set(Math.round(v.pos[0]), v.y, Math.round(v.pos[1]));
    this.sun.position.copy(at).addScaledVector(SUN, 60);
  }

  private drawBike(dt: number) {
    const v = this.velo;
    const g = this.bike.group;
    const { floor } = this.world.land;
    const [s, c] = [Math.sin(v.yaw), Math.cos(v.yaw)];
    const front = floor(v.pos[0] + s * WHEELS, v.pos[1] + c * WHEELS);
    const back = floor(v.pos[0] - s * WHEELS, v.pos[1] - c * WHEELS);
    const k = dt > 0 ? 1 - Math.exp(-(v.air ? 4 : 16) * dt) : 1;
    // Both wheels stay on the sand; in the air it points where it flies.
    const nose = v.air
      ? clamp(Math.atan2(v.vy, Math.max(8, v.speed)), -0.6, 0.5)
      : Math.atan2(front - back, WHEELS * 2);
    this.nose += (nose - this.nose) * k;
    // It leans into a turn, as any bicycle must, and shakes when he is nipped.
    const lean = clamp(Math.atan2(v.speed * v.turn, 13), -0.6, 0.6);
    this.lean += (lean - this.lean) * (1 - Math.exp(-10 * dt));
    g.position.set(v.pos[0], v.air ? v.y : (front + back) / 2, v.pos[1]);
    g.rotation.set(-this.nose, v.yaw, -this.lean + v.wobble * 0.16 * Math.sin(this.t * 15), 'YXZ');

    const burning = v.rockets > 0;
    const flame = burning ? 0.85 + 0.15 * Math.sin(this.t * 31) : 0;
    this.flame += (flame - this.flame) * (1 - Math.exp(-12 * dt));
    const pace = clamp(v.speed / PEDAL, 0, 1);
    const threat = v.crabs.find((x) => !x.fling);
    const eye = threat
      ? Math.atan2(threat.pos[0] - v.pos[0], threat.pos[1] - v.pos[1]) - v.yaw
      : v.turn * 0.5;
    const toward = clamp(Math.atan2(Math.sin(eye), Math.cos(eye)), -0.8, 0.8);
    this.bike.update({
      t: this.t,
      pedals: v.pedals,
      rolled: v.rolled,
      whee: v.whee,
      flame: this.flame,
      rang: this.rang,
      wobble: v.wobble,
      work: this.pad.y > 0 ? pace : 0,
      bank: this.lean,
      // Round at his face, he looks at you.
      look: [toward * (1 - this.round) + 0.5 * this.round, 0],
      wave: this.round > 0.6 ? (this.round - 0.6) / 0.4 : 0,
    });
    const wheel = new THREE.Vector3(v.pos[0] - s * WHEELS, back, v.pos[1] - c * WHEELS);
    if (v.air) wheel.y = Math.max(back, v.y);
    this.line.update(wheel, clamp((v.speed - 5) / 16, 0, 1), dt);
    if (!v.air && v.speed > 7 && Math.random() < dt * v.speed * 1.1) {
      const go = new THREE.Vector3(-s * 2 + rand(-1, 1), rand(0.6, 1.8), -c * 2 + rand(-1, 1));
      this.dust.puff(wheel, go, rand(0.5, 1) * (burning ? 1.7 : 1), rand(0.6, 1.2));
    }
  }

  /* ── The crabs ────────────────────────────────────────────── */

  private crab(kind: CrabKind, look: number): SpaceCrabView {
    const view = buildSpaceCrab(kind, this.env, look);
    this.scene.add(view.group);
    return view;
  }

  private shelve(c: { kind: CrabKind; view: SpaceCrabView }) {
    c.view.group.visible = false;
    this.spare.push(c);
  }

  private drawCrabs(dt: number) {
    const { crabs } = this.velo;
    for (const [id, c] of this.crabs) {
      if (crabs.some((x) => x.id === id)) continue;
      this.crabs.delete(id);
      this.shelve(c);
    }
    for (const c of crabs) {
      let own = this.crabs.get(c.id);
      if (!own) {
        const i = this.spare.findIndex((x) => x.kind === c.kind);
        own = i >= 0 ? this.spare.splice(i, 1)[0] : { kind: c.kind, view: this.crab(c.kind, c.id) };
        own.view.group.visible = true;
        own.view.group.rotation.set(0, 0, 0);
        this.crabs.set(c.id, own);
      }
      const g = own.view.group;
      g.position.set(c.pos[0], c.y, c.pos[1]);
      // Rung away, it goes head over heels, legs still running.
      if (c.fling) {
        g.rotation.x -= dt * 9;
        g.rotation.z += dt * 5;
      } else g.rotation.set(0, c.yaw, 0);
      own.view.update(this.t, c);
    }
  }

  /** A ring of sand thrown up from a place. */
  private burst(at: [number, number, number], n: number, size: number, speed: number) {
    const p = new THREE.Vector3(...at);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.2, 0.2);
      const go = new THREE.Vector3(Math.sin(a) * speed, rand(1, speed), Math.cos(a) * speed);
      this.dust.puff(p, go, size * rand(0.7, 1.3), rand(0.8, 1.6));
    }
  }

  /* ── The camera ───────────────────────────────────────────── */

  private camWant() {
    const v = this.velo;
    const { floor } = this.world.land;
    const e = this.round * this.round * (3 - 2 * this.round);
    // Behind him and a little to the right; left alone, it walks round to his face.
    const way = v.yaw + Math.PI + 0.16 - e * (Math.PI - 0.45);
    const fast = clamp((v.speed - PEDAL) / PEDAL, 0, 1.3);
    const far = 5 + 0.9 * fast - 0.3 * e;
    const at = new THREE.Vector3(v.pos[0] + Math.sin(way) * far, 0, v.pos[1] + Math.cos(way) * far);
    at.y = Math.max(v.y + 2.35 - 0.65 * e, floor(at.x, at.z) + 1.1);
    const [s, c] = [Math.sin(v.yaw), Math.cos(v.yaw)];
    const on = 3 * (1 - e);
    const rise = clamp(floor(v.pos[0] + s * 7, v.pos[1] + c * 7) - v.y, -3, 3);
    const look = new THREE.Vector3(
      v.pos[0] + s * on,
      v.y + 1.55 + (0.35 * rise - 0.05) * (1 - e) - 0.2 * e,
      v.pos[1] + c * on,
    );
    // Kept from where he is, so that it eases round him but never falls behind.
    const him = new THREE.Vector3(v.pos[0], v.y, v.pos[1]);
    return { at: at.sub(him), look: look.sub(him), him };
  }

  private snapCamera() {
    const w = this.camWant();
    this.camAt.copy(w.at);
    this.look.copy(w.look);
    this.camera.position.copy(w.him).add(this.camAt);
    this.camera.lookAt(w.him.add(this.look));
  }

  private moveCamera(dt: number) {
    const round = this.alone > ALONE ? 1 : 0;
    this.round = clamp(
      this.round + Math.sign(round - this.round) * dt * (round ? 0.45 : 1.4),
      0,
      1,
    );
    const w = this.camWant();
    this.camAt.lerp(w.at, 1 - Math.exp(-7 * dt));
    this.look.lerp(w.look, 1 - Math.exp(-12 * dt));
    this.camera.position.copy(w.him).add(this.camAt);
    const fov = this.wide + 12 * clamp((this.velo.speed - PEDAL) / 20, 0, 1);
    if (Math.abs(fov - this.camera.fov) > 0.05) {
      this.camera.fov += (fov - this.camera.fov) * (1 - Math.exp(-5 * dt));
      this.camera.updateProjectionMatrix();
    }
    this.shake *= Math.exp(-7 * dt);
    if (this.shake > 0.01) {
      this.camera.position.x += Math.sin(this.t * 71) * this.shake * 0.2;
      this.camera.position.y += Math.sin(this.t * 83) * this.shake * 0.2;
    }
    this.camera.lookAt(w.him.add(this.look));
  }

  status(say: string | null = null): VeloStatus {
    const v = this.velo;
    return {
      wave: v.wave,
      crabs: v.wait >= 0 ? 0 : crabsLeft(v),
      flown: v.flown,
      burning: v.rockets > 0,
      ready: v.rockets === 0 && v.rocketRest === 0,
      say,
    };
  }

  private sendStatus(now: boolean, say: string | null = null) {
    if (!now && this.t - this.statusAt < 0.15) return;
    this.statusAt = this.t;
    this.onStatus(this.status(say));
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    dropPictures(this.renderer, this.scene);
    this.bike.dispose();
    for (const c of [...this.crabs.values(), ...this.spare]) c.view.dispose();
    this.line.dispose();
    this.rings.dispose();
    this.world.ground.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m.dispose();
      }
    });
    this.env.dispose();
    letGo(this.renderer);
  }
}

/** Puts them in the Mars air, with its gold rim, and gives them a shadow. */
function warm(g: THREE.Object3D) {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.Material;
    if (!(m instanceof THREE.MeshStandardMaterial)) return;
    o.castShadow = true;
    o.receiveShadow = true;
    if (!m.userData.air) inAir(m, { ownSand: true });
  });
}
