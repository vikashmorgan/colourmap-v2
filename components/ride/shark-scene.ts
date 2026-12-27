/**
 * The megalodon ride, drawn (docs/specs/drive-megalodon.md). The rules are lib/art/megalodon-ride.ts;
 * this puts the shark, you, the pirates, the rocks and Saturn in open space, and follows behind.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { gunsOf } from '@/components/mothership/hand-guns';
import { saddle } from '@/components/mothership/rebel-cape';
import { buildYou, type RebelView } from '@/components/mothership/rebels';
import { rockSkin } from '@/components/space/copper';
import { Blasts } from '@/components/space/effects';
import { Dust } from '@/components/space/feel';
import { buildFighter, type FighterView } from '@/components/space/fighters';
import { Glow } from '@/components/space/glow';
import { dropPictures, letGo } from '@/components/space/let-go';
import { PLANET_SUN, paintPlanet, planet, turnPlanet } from '@/components/space/planet';
import { farSun, SKY, SUN_DIR, spaceEnv, starfield } from '@/components/space/props';
import { rockShapes } from '@/components/space/rocks';
import type { MainCape } from '@/lib/art/main-cape';
import type { MainCharacter } from '@/lib/art/main-character';
import {
  aheadOf,
  DASH,
  DRIFT,
  lunge,
  newSharkRide,
  REACH,
  type SharkEvent,
  type SharkPad,
  type SharkRide,
  STILL,
  stepSharkRide,
  takeSharkEvents,
} from '@/lib/art/megalodon-ride';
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
import { buildMegalodon, type MegalodonView } from './megalodon';

export interface SharkStatus {
  pirates: number;
  /** Whether it has rested enough to lunge. */
  ready: boolean;
  say: string | null;
}

/** The rider's hips over their feet (m). */
const HIPS = 0.95 * 1.2;
const BOLTS = 40;
/** The rocks are drawn 60 m in radius (rocks.ts) and shrunk. */
const ROCK_SIZE = 60;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const sayOf = (e: SharkEvent): string | null => {
  if (e.type === 'wave') return `${e.count} pirates. Hold Fire when they are ahead.`;
  if (e.type === 'clear') return 'All clear.';
  if (e.type === 'eat') return 'Swallowed.';
  return null;
};

export class SharkScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.3, 9000);
  readonly ride: SharkRide;
  readonly phone: boolean;
  readonly shark: MegalodonView;
  pad: SharkPad = { ...STILL };
  onStatus: (s: SharkStatus) => void = () => {};
  onEvents: (events: SharkEvent[], ear: Ear) => void = () => {};
  private you: RebelView;
  private env: THREE.Texture;
  private sky = new THREE.Group();
  private saturn = planet('saturn', 1.5);
  private fill = new THREE.DirectionalLight('#ffb070', 0.5);
  private rocks: THREE.InstancedMesh[];
  /** Which drawing each rock is, and its place in it. */
  private rockAt: [number, number][] = [];
  private pirates = new Map<number, FighterView>();
  private spare: FighterView[] = [];
  private bolts: THREE.InstancedMesh;
  private blasts = new Blasts();
  private dust = new Dust();
  private hit = new THREE.Group();
  private hitLamp = new THREE.PointLight('#ff8a3a', 0, 70, 1.6);
  private glow = new Glow();
  private budget: FrameBudget;
  private raf = 0;
  private last = 0;
  private t = 0;
  private beat = 0;
  private jaw = 0;
  private fire = 0;
  private shake = 0;
  private statusAt = -1;
  private camAt = V(0, 0, 0);
  private camLook = V(0, 0, 0);

  constructor(
    canvas: HTMLCanvasElement,
    opts: { autoplay?: boolean; rand?: () => number; who?: MainCharacter; cape?: MainCape } = {},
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
    this.renderer = r;
    this.glow.on = !this.phone;
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.background = new THREE.Color(SKY);
    this.ride = newSharkRide(opts.rand);

    const sun = new THREE.DirectionalLight('#ffd9a8', 3.6);
    sun.position.copy(SUN_DIR).multiplyScalar(100);
    this.scene.add(
      sun,
      this.fill,
      this.fill.target,
      new THREE.HemisphereLight('#9a7a5a', '#2a1a10', 0.5),
    );
    // Saturn stands ahead as you start, up to the left, with its lit side toward you.
    const place = new THREE.Quaternion().setFromUnitVectors(
      this.saturn.position.clone().normalize(),
      V(0.55, 0.26, 1).normalize(),
    );
    const turned = new THREE.Group();
    turned.quaternion.copy(place);
    turned.add(this.saturn);
    this.saturn.traverse((o) => {
      const u = o instanceof THREE.Mesh && (o.material as THREE.ShaderMaterial).uniforms?.uSun;
      if (u) u.value = PLANET_SUN.clone().applyQuaternion(place);
    });
    paintPlanet(this.saturn, r);
    this.sky.add(starfield(), farSun(), turned);
    this.scene.add(this.sky);

    this.rocks = this.layRocks();
    this.scene.add(...this.rocks);

    this.shark = buildMegalodon(this.env, this.phone);
    this.you = buildYou(opts.who ?? 'lantern', this.env, !this.phone, opts.cape);
    const gun = gunsOf(opts.who ?? 'lantern', this.env, !this.phone).ray;
    this.you.hold(gun.group);
    this.you.group.position.set(0, 0.17 - HIPS, 0);
    this.shark.seat.add(this.you.group);
    this.scene.add(this.shark.group, this.shark.rays);

    this.bolts = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.3, 0.3, 6),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ff4a1a').multiplyScalar(1.6),
        toneMapped: false,
      }),
      BOLTS,
    );
    this.bolts.frustumCulled = false;
    this.bolts.count = 0;
    for (const [colour, size, a] of [
      ['#ff5a1a', 16, 0.5],
      ['#ffb050', 8, 0.85],
      ['#fff0d0', 3, 1],
    ] as const)
      this.hit.add(glowSprite(colour, size, a));
    this.hit.add(this.hitLamp);
    this.scene.add(this.bolts, this.blasts.group, this.hit, this.dust.lines);
    // The first pirates are built now, not as they arrive.
    for (let i = 0; i < 3; i++) this.shelve(buildFighter('gunship', this.env, undefined, i));

    this.draw(0, []);
    this.moveCamera(0);
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  private layRocks(): THREE.InstancedMesh[] {
    const mat = rockSkin();
    const { rocks } = this.ride;
    const at = [0, 0, 0, 0];
    this.rockAt = rocks.map((o) => [o.shape, at[o.shape]++]);
    const meshes = rockShapes(this.phone ? 5 : 9).map((geo, k) => {
      const m = new THREE.InstancedMesh(geo, mat, Math.max(1, at[k]));
      m.count = at[k];
      m.frustumCulled = false;
      return m;
    });
    const o = new THREE.Object3D();
    rocks.forEach((rock, i) => {
      const [k, j] = this.rockAt[i];
      o.position.set(...rock.pos);
      o.rotation.set(i * 1.3, i * 2.1, 0);
      o.scale.setScalar(rock.r / ROCK_SIZE);
      o.updateMatrix();
      meshes[k].setMatrixAt(j, o.matrix);
    });
    return meshes;
  }

  /* ── What you press ───────────────────────────────────────── */

  lunge(): boolean {
    return lunge(this.ride);
  }

  /* ── Running ──────────────────────────────────────────────── */

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.camera.fov = this.camera.aspect < 1 ? 70 : 54;
    this.camera.updateProjectionMatrix();
  }

  start() {
    const loop = (now: number) => {
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
      this.last = now;
      const ratio = budgetFrame(this.budget, dt);
      if (ratio) {
        this.renderer.setPixelRatio(ratio);
        // A device that has to draw fewer pixels does without the glow too.
        if (ratio < 1) this.glow.on = false;
      }
      if (!standing()) this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  frame(dt: number) {
    this.step(dt);
    this.renderer.render(this.scene, this.camera);
    this.glow.draw(this.renderer, 'space', this.camera, SUN_DIR);
  }

  /** Everything of a frame but the drawing of it. */
  step(dt: number) {
    this.t += dt;
    stepSharkRide(this.ride, this.pad, dt);
    const events = takeSharkEvents(this.ride);
    this.draw(dt, events);
    this.moveCamera(dt);
    if (events.length > 0) {
      const { pos, yaw } = this.ride.shark;
      this.onEvents(events, { pos, yaw });
    }
    const say = events.map(sayOf).find(Boolean) ?? null;
    if (say || this.t - this.statusAt > 0.15) {
      this.statusAt = this.t;
      this.onStatus(this.status(say));
    }
  }

  status(say: string | null = null): SharkStatus {
    const { shark, pirates } = this.ride;
    return { pirates: pirates.length, ready: shark.lunge === 0 && shark.rest === 0, say };
  }

  private draw(dt: number, events: SharkEvent[]) {
    this.drawShark(dt, events);
    this.drawPirates(dt);
    for (const e of events) {
      if (e.type === 'pop') this.blasts.burst(e.pos, 26, 1.1);
      else if (e.type === 'eat') {
        this.blasts.burst(e.pos, 16, 0.7);
        this.shake = 0.8;
      } else if (e.type === 'smash') {
        this.blasts.burst(e.pos, 12 + e.r * 2, 1.2);
        this.dropRocks();
        this.shake = Math.max(this.shake, 0.3);
      } else if (e.type === 'bump') this.shake = Math.max(this.shake, 0.5);
      else if (e.type === 'clang') {
        this.blasts.burst(e.pos, 5, 0.35);
        this.shake = Math.max(this.shake, 0.35);
      }
    }
    this.blasts.update(dt);
    turnPlanet(this.saturn, this.t);
  }

  private drawShark(dt: number, events: SharkEvent[]) {
    const { shark: s, gaze, firing } = this.ride;
    const g = this.shark.group;
    g.position.set(...s.pos);
    // It banks into its turns.
    g.rotation.set(-s.pitch, s.yaw, s.turn * 0.55, 'YXZ');
    const fast = (s.speed - DRIFT) / (DASH - DRIFT);
    // Its tail beats faster as it goes faster.
    this.beat += dt * (0.8 + 1.6 * Math.max(0, fast));
    const want = s.lunge > 0 ? 1 : firing ? 0.45 : 0.12 + 0.06 * Math.sin(this.t * 0.9);
    this.jaw += (want - this.jaw) * (1 - Math.exp(-(s.lunge > 0 ? 14 : 5) * dt));
    // Shut with a snap on what it swallowed.
    if (events.some((e) => e.type === 'eat')) this.jaw = 0;
    this.shark.update({
      t: this.beat,
      pace: 0.55 + 0.45 * Math.min(1, Math.max(0, fast) + Math.abs(s.turn) * 0.4),
      bend: s.turn * 0.7,
      jaw: this.jaw,
      bank: s.turn,
    });
    this.fire += ((firing ? 1 : 0) - this.fire) * (1 - Math.exp(-22 * dt));
    // With nothing to burn the rays run on into the dark, nearly side by side.
    const at = V(...gaze.at);
    if (!gaze.on) at.sub(g.position).setLength(1600).add(g.position);
    this.shark.look(at, this.fire > 0.02 ? this.fire : 0);
    this.hit.visible = this.fire > 0.05 && gaze.on;
    this.hit.position.copy(at);
    this.hitLamp.intensity = this.hit.visible ? 420 * this.fire : 0;
    this.hit.scale.setScalar(0.85 + 0.15 * Math.sin(this.t * 40));

    // You point your gun where it looks.
    const way = this.shark.seat.worldToLocal(at.clone());
    const reach = (v: number, k: number) => Math.max(-k, Math.min(k, v));
    this.you.ride({
      grip: this.shark.grip.clone().sub(this.you.group.position),
      yaw: reach(Math.atan2(way.x, way.z), 1.1),
      tilt: reach(-Math.atan2(way.y, Math.hypot(way.x, way.z)), 0.7),
      up: Math.max(0.35, this.fire),
      kick: 0,
      lean: 0.16 + 0.35 * Math.max(0, fast),
      bank: -s.turn * 0.2,
    });
    this.you.flow(dt, saddle);
  }

  private shelve(v: FighterView) {
    v.group.visible = false;
    if (!v.group.parent) this.scene.add(v.group);
    this.spare.push(v);
  }

  private drawPirates(dt: number) {
    const { pirates, bolts } = this.ride;
    for (const [id, v] of this.pirates)
      if (!pirates.some((p) => p.id === id)) {
        this.pirates.delete(id);
        this.shelve(v);
      }
    const o = new THREE.Object3D();
    for (const p of pirates) {
      let v = this.pirates.get(p.id);
      if (!v) {
        v = this.spare.pop() ?? buildFighter('gunship', this.env, undefined, p.id);
        if (!v.group.parent) this.scene.add(v.group);
        v.group.visible = true;
        this.pirates.set(p.id, v);
      }
      v.group.position.set(...p.pos);
      const speed = Math.hypot(...p.vel);
      if (speed > 1) v.group.lookAt(p.pos[0] + p.vel[0], p.pos[1] + p.vel[1], p.pos[2] + p.vel[2]);
      v.damage(1 - p.hp / 0.9);
      v.update(this.t, dt, 0.6);
    }
    this.bolts.count = Math.min(BOLTS, bolts.length);
    for (let i = 0; i < this.bolts.count; i++) {
      const b = bolts[i];
      o.position.set(...b.pos);
      o.lookAt(b.pos[0] + b.vel[0], b.pos[1] + b.vel[1], b.pos[2] + b.vel[2]);
      o.updateMatrix();
      this.bolts.setMatrixAt(i, o.matrix);
    }
    this.bolts.instanceMatrix.needsUpdate = true;
  }

  /** Takes the broken rocks out of the drawing. */
  private dropRocks() {
    const none = new THREE.Matrix4().makeScale(0, 0, 0);
    this.ride.rocks.forEach((rock, i) => {
      if (rock.hp > 0) return;
      const [k, j] = this.rockAt[i];
      this.rocks[k].setMatrixAt(j, none);
      this.rocks[k].instanceMatrix.needsUpdate = true;
    });
  }

  /* ── The camera ───────────────────────────────────────────── */

  private moveCamera(dt: number) {
    const s = this.ride.shark;
    const lie = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(-s.pitch * 0.85, s.yaw, 0, 'YXZ'),
    );
    const fast = Math.max(0, (s.speed - DRIFT) / (DASH - DRIFT));
    const here = V(...s.pos);
    // Behind, above and a little to the side, so you, its eyes and the way ahead all show.
    const at = V(4.5, 9.5, -21 - 7 * fast)
      .applyQuaternion(lie)
      .add(here);
    const look = V(-0.5, 3.2, REACH * 0.12)
      .applyQuaternion(lie)
      .add(here);
    // Kept as an offset from the shark, so a lunge never leaves the camera far behind.
    const k = dt > 0 ? 1 - Math.exp(-5 * dt) : 1;
    this.camAt.lerp(at.sub(here), k);
    this.camLook.lerp(look.sub(here), dt > 0 ? 1 - Math.exp(-8 * dt) : 1);
    this.camera.position.copy(this.camAt).add(here);
    this.shake *= Math.exp(-6 * dt);
    this.camera.position.x += Math.sin(this.t * 71) * this.shake * 0.7;
    this.camera.position.y += Math.sin(this.t * 83) * this.shake * 0.7;
    this.camera.lookAt(this.camLook.clone().add(here));
    this.sky.position.copy(this.camera.position);
    const way = aheadOf(s.yaw, s.pitch);
    this.dust.update(this.camera.position, { alive: true, speed: s.speed }, way, fast);
    this.fill.position.copy(this.camera.position).add(V(0, 12, 0));
    this.fill.target.position.copy(here);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    dropPictures(this.renderer, this.scene);
    this.shark.dispose();
    this.you.dispose();
    for (const v of [...this.pirates.values(), ...this.spare]) v.dispose();
    this.blasts.dispose();
    this.glow.dispose();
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
