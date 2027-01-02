/**
 * The hover bike, drawn (docs/specs/drive-bike.md). The rules are lib/art/bike-ride.ts; this puts the
 * bike and your robot on the lizard's dunes, marks the towns, and follows behind.
 */

import * as THREE from 'three';
import { groundBlob } from '@/components/drive/vehicles';
import { yourBody, yourCape } from '@/components/mothership/your-robot';
import { dropPictures, letGo } from '@/components/space/let-go';
import { inAir } from '@/components/space/mars-air';
import { lightMars } from '@/components/space/mars-night';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT } from '@/components/space/mars-props';
import { spaceEnv } from '@/components/space/props';
import { Dust } from '@/components/space/rally-fx';
import { hangs, needs, stepLean, upright } from '@/lib/art/bike-lean';
import {
  across,
  type Bike,
  type BikeEvent,
  type BikePad,
  FLOAT,
  feel,
  fireBoost,
  leap,
  NEAR_TOWN,
  newBike,
  REACH,
  STILL,
  STOPS,
  type Stop,
  stepBike,
  takeEvents,
  turnOver,
  ways,
} from '@/lib/art/bike-ride';
import { type BikeCoat, type BikeId, bikeOf, loadCoat } from '@/lib/art/bikes';
import { type Begin, START } from '@/lib/art/lizard-land';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { standing } from '@/lib/art/stand-still';
import { type BikeBeam, bikeBeam } from './bike-beam';
import type { BikeView } from './bike-kit';
import { buildHoverBike } from './hover-bike';
import { Ruts } from './ruts';
import { type RideWorld, rideWorld } from './world';

export interface BikeStatus {
  /** Kilometres an hour. */
  speed: number;
  burning: boolean;
  ready: boolean;
  /** The nearest town, how far (m, to the ten) and which way from your nose (degrees, + right). */
  way: { name: string; far: number; turn: number };
  /** The town you are at and may go into. */
  door: Stop | null;
}

const SHADE = 13;
/** Left alone this long (s), the camera goes slowly round it. */
const ALONE = 5;
/** What it turns over round (m). */
const MIDDLE = new THREE.Vector3(0, 1.1, 0);
const SUN = new THREE.Vector3(...MARS_LIGHT);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A thin column of light over a town, to steer by. */
function beacon(): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true);
  geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      vertexShader: `varying float vH; varying vec3 vN; varying vec3 vE;
        void main(){ vH = position.y; vec4 p = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal); vE = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying float vH; varying vec3 vN; varying vec3 vE;
        void main(){ float f = pow(abs(dot(normalize(vN), normalize(vE))), 2.0);
          gl_FragColor = vec4(vec3(1.0, 0.62, 0.26) * f * pow(1.0 - vH, 1.6) * 0.55, 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  m.scale.set(4, 260, 4);
  return m;
}

export class BikeScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.1, 26000);
  readonly world: RideWorld;
  readonly bike: Bike;
  readonly phone: boolean;
  view!: BikeView;
  pad: BikePad = { ...STILL };
  onStatus: (s: BikeStatus) => void = () => {};
  onEvents: (events: BikeEvent[]) => void = () => {};
  /** Every frame, for the engine's sound. */
  onRun: (b: Bike, gas: number) => void = () => {};
  protected body!: ReturnType<typeof yourBody>;
  private cape!: ReturnType<typeof yourCape>;
  protected dust: Dust;
  protected ruts: Ruts;
  private glow: THREE.Mesh;
  private beam!: BikeBeam;
  protected fill = new THREE.HemisphereLight();
  protected sun = new THREE.DirectionalLight(MARS_SUNLIGHT.sun, MARS_SUNLIGHT.power);
  protected env: THREE.Texture;
  private budget: FrameBudget;
  protected t = 0;
  private last = 0;
  private raf = 0;
  private statusAt = -1;
  private height = 1;
  private wide = 58;
  private lean = upright();
  private nose = 0;
  /** How the ground lies under it: up ahead, and over sideways (radians); the camera's own share. */
  private side = 0;
  private hill = 0;
  /** How far the camera is behind the bike's own height as it rises and drops (m). */
  private heave = 0;
  private burn = 0.1;
  private boost = 0;
  private shake = 0;
  private alone = 0;
  private round = 0;
  private owed = 0;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      autoplay?: boolean;
      bike?: BikeId;
      /** What hangs on it; left out, what you chose in the garage. */
      coat?: BikeCoat;
      world?: RideWorld;
      begin?: Begin;
      /** No columns of light over the towns. */
      plain?: boolean;
      /** Half the square of sand round you that takes shadows on a computer (m), for a place where
       * big things stand close by. */
      shade?: number;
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
    const wide = this.phone ? SHADE : (opts.shade ?? SHADE);
    [cam.left, cam.right, cam.top, cam.bottom] = [-wide, wide, wide, -wide];
    [cam.near, cam.far] = [1, 120];
    const size = this.phone ? 512 : wide > SHADE ? 2048 : 1536;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.bias = -0.001;
    this.sun.shadow.normalBias = 0.02;

    this.world = opts.world ?? rideWorld();
    const { at, yaw } = opts.begin ?? START;
    this.bike = newBike(this.world.land, at, yaw);
    this.world.ground.around(...at, true);
    this.mount(opts.bike ?? 'racer', opts.coat);
    this.dust = new Dust(this.phone ? 160 : 360);
    this.glow = groundBlob('#ff8a3a', 3.4, 6, true, 0.35);
    this.ruts = new Ruts(this.phone ? 2600 : 7000, this.world.ground.sand);
    this.scene.add(this.world.group, this.dust.points, this.glow, this.ruts.mesh);
    for (const s of opts.plain ? [] : STOPS) {
      const b = beacon();
      b.position.set(s.at[0], this.world.land.floor(...s.at) - 2, s.at[1]);
      this.scene.add(b);
    }
    this.draw(0, []);
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  /** Puts you on another bike, where you are. */
  mount(id: BikeId, coat: BikeCoat = loadCoat(id)) {
    if (this.view) {
      this.scene.remove(this.view.group);
      this.view.dispose();
    }
    this.bike.feel = bikeOf(id).feel;
    this.view = buildHoverBike(this.env, !this.phone, id, coat);
    this.beam = bikeBeam(this.view);
    this.body = yourBody(this.env, !this.phone);
    this.view.seat(this.body);
    this.view.update({
      t: this.t,
      burn: 0,
      boost: 0,
      steer: 0,
      lean: 0.3,
      roll: 0,
      bank: 0,
      look: 0,
    });
    this.cape = yourCape(this.body, this.env, !this.phone);
    warm(this.view.group);
    this.scene.add(this.view.group);
  }

  /* ── What you press ───────────────────────────────────────── */

  /** Off the ground; pressed again up there, it turns over. */
  leap(): boolean {
    return leap(this.bike) || turnOver(this.bike, this.pad.x);
  }

  fire(): boolean {
    const done = fireBoost(this.bike);
    this.sendStatus(true);
    return done;
  }

  /* ── Running ──────────────────────────────────────────────── */

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.height = Math.max(1, h);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.wide = this.camera.aspect < 1 ? 68 : 54;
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
    const b = this.bike;
    stepBike(b, this.world.land, this.pad, dt);
    const events = takeEvents(b);
    this.world.ground.around(...b.pos);
    const busy = this.pad.x !== 0 || this.pad.y !== 0 || Math.abs(b.speed) > 1 || b.air;
    this.alone = busy ? 0 : this.alone + dt;
    this.draw(dt, events);
    this.moveCamera(dt);
    this.world.update(this.t, this.camera);
    lightMars(this.scene, this.sun, this.fill);
    this.beam.update(this.burn + 0.5 * this.boost);
    this.ruts.update(dt);
    this.dust.update(dt, this.height * RATIO_STEPS[this.budget.step]);
    if (events.length > 0) this.onEvents(events);
    this.onRun(b, this.pad.y);
    this.sendStatus(false);
  }

  private draw(dt: number, events: BikeEvent[]) {
    const b = this.bike;
    const { floor } = this.world.land;
    for (const e of events) {
      if (e.type === 'touch') {
        this.burst(e.pos, this.phone ? 8 : 18, 1.6 + 1.6 * e.hard, 3 + 5 * e.hard);
        this.shake = Math.max(this.shake, 0.5 * e.hard);
      } else if (e.type === 'boost') this.shake = Math.max(this.shake, 0.5);
      else if (e.type === 'bump') this.shake = 0.7 * e.hard;
      else if (e.type === 'landing' && !e.clean) this.shake = 1;
    }
    const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
    const front = floor(b.pos[0] + s * REACH, b.pos[1] + c * REACH);
    const back = floor(b.pos[0] - s * REACH, b.pos[1] - c * REACH);
    // Close to the sand it lies along it; in the air it points where it flies, and comes round to
    // the slope it is about to land on.
    const near = b.air ? clamp(1 - (b.y - FLOAT - floor(...b.pos)) / 3, 0, 1) : 1;
    const flies = clamp(Math.atan2(b.vy, Math.max(12, b.speed)), -0.45, 0.5);
    const slope = flies + (Math.atan2(front - back, REACH * 2) - flies) * near;
    // Never on end, not even against a rock too steep to climb.
    const lies = clamp(slope, -0.7, 0.7);
    // It lifts its nose as it pulls away, and dips it to brake.
    const pull = b.boost > 0 ? 0.09 : this.pad.y < 0 && b.speed > 4 ? -0.09 : 0.03 * this.pad.y;
    const k = dt > 0 ? 1 - Math.exp(-(b.air ? 3.5 : 10) * dt) : 1;
    this.nose += (lies + pull - this.nose) * k;
    // On a hillside it lies along it sideways too; in the air it comes level.
    const over = near * clamp(across(this.world.land, b.pos, b.yaw), -0.6, 0.6);
    this.side += (over - this.side) * (dt > 0 ? 1 - Math.exp(-(b.air ? 2.5 : 9) * dt) : 1);
    // Your robot goes over as you steer; the bike follows as the curve begins.
    stepLean(
      this.lean,
      needs(b.speed, -this.pad.x * b.feel.turn),
      needs(b.speed, b.turn),
      dt,
      b.feel.flick,
    );
    const roll = this.lean.bike;
    const idle = 1 - clamp(Math.abs(b.speed) / 10, 0, 1);
    const g = this.view.group;
    // Leaning, its lower jet stays off the sand.
    const lift = Math.abs(Math.sin(roll)) * 0.62;
    g.position.set(b.pos[0], b.y + lift + 0.035 * Math.sin(this.t * 2.3) * idle, b.pos[1]);
    g.rotation.set(
      -this.nose + 0.01 * Math.sin(this.t * 1.7) * idle,
      b.yaw,
      -roll + this.side + 0.015 * Math.sin(this.t * 1.3) * idle,
      'YXZ',
    );
    if (b.trick) this.turned(g, b.trick);

    const gas = b.boost > 0 ? 1 : Math.max(0, this.pad.y);
    const soft = 1 - Math.exp(-7 * dt);
    this.burn += (0.1 + 0.75 * gas - this.burn) * soft;
    this.boost += ((b.boost > 0 ? 1 : 0) - this.boost) * soft;
    const pace = clamp(Math.abs(b.speed) / b.feel.cruise, 0, 1.6);
    this.view.update({
      t: this.t,
      burn: this.burn,
      boost: this.boost,
      steer: clamp(b.turn, -1, 1),
      lean: 0.2 + 0.2 * Math.min(1, pace) + 0.16 * this.boost,
      roll,
      bank: hangs(this.lean),
      look: clamp(b.turn * 0.35, -0.5, 0.5) + 0.35 * this.round * Math.sin(this.t * 0.6),
    });
    this.cape?.(dt, behind);

    const under = floor(...b.pos);
    this.glow.position.set(b.pos[0], under + 0.12, b.pos[1]);
    // Laid along the ground, whichever way that leans.
    this.glow.rotation.set(-Math.atan2(front - back, REACH * 2), b.yaw, this.side, 'YXZ');
    this.glow.rotateX(-Math.PI / 2);
    (this.glow.material as THREE.MeshBasicMaterial).opacity =
      (0.16 + 0.2 * this.burn) * clamp(1.6 - (b.y - under) / 3, 0, 1);

    // And they blow their furrows into it, deeper the harder they burn and the nearer they are.
    const blow = b.speed > 1.5 ? clamp(1.5 - (b.y - under) / 1.6, 0, 1) : 0;
    this.ruts.go('you', b.pos[0], b.pos[1], blow * (0.72 + 0.28 * Math.max(gas, this.boost)));

    // The jets throw the sand up behind it, more in a slide and under the boost.
    if (b.y - under < 2.6) {
      const slide = Math.abs(Math.sin(b.yaw - b.heading));
      this.owed +=
        dt * (this.phone ? 0.5 : 1) * (3 + 34 * pace + 50 * slide * pace + 24 * this.boost);
      while (this.owed >= 1) {
        this.owed--;
        const side = Math.random() < 0.5 ? -1 : 1;
        const lag = 1.3 + Math.random() * b.speed * dt;
        const at = new THREE.Vector3(
          b.pos[0] - s * lag + c * side * 0.6,
          0,
          b.pos[1] - c * lag - s * side * 0.6,
        );
        at.y = floor(at.x, at.z) + 0.2;
        const out = side * rand(0.6, 2.6) * (0.5 + pace);
        const go = new THREE.Vector3(
          -s * 5 * pace + c * out,
          rand(0.6, 1.6) * (0.6 + pace),
          -c * 5 * pace - s * out,
        );
        this.dust.puff(at, go, rand(0.8, 1.6) * (0.8 + pace + 0.6 * this.boost), rand(0.9, 1.9));
      }
    }
    const at = this.sun.target.position.set(Math.round(b.pos[0]), b.y, Math.round(b.pos[1]));
    this.sun.position.copy(at).addScaledVector(SUN, 60);
  }

  /** All the way round the middle of bike and rider: over backwards, or round to a side. */
  private turned(g: THREE.Object3D, { id, way, u }: NonNullable<Bike['trick']>) {
    const a = 2 * Math.PI * u * u * (3 - 2 * u);
    const middle = MIDDLE.clone().applyQuaternion(g.quaternion);
    if (id === 'flip') g.rotateX(-a);
    else g.rotateZ(-way * a);
    g.position.add(middle.sub(MIDDLE.clone().applyQuaternion(g.quaternion)));
  }

  /** A ring of sand thrown up from a place. */
  private burst(at: [number, number, number], n: number, size: number, speed: number) {
    const p = new THREE.Vector3(...at);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.2, 0.2);
      const go = new THREE.Vector3(Math.sin(a) * speed, rand(0.6, 2), Math.cos(a) * speed);
      this.dust.puff(p, go, size * rand(0.7, 1.3), rand(0.8, 1.6));
    }
  }

  /* ── The camera ───────────────────────────────────────────── */

  private camWant() {
    const b = this.bike;
    const { floor } = this.world.land;
    const e = this.round * this.round * (3 - 2 * this.round);
    const way = b.yaw + Math.PI + 0.12 + e * (0.9 + 0.16 * (this.alone - ALONE));
    const far = 6.6 + 1.6 * this.boost + 0.6 * e;
    const at = new THREE.Vector3(b.pos[0] + Math.sin(way) * far, 0, b.pos[1] + Math.cos(way) * far);
    // It goes with the hill: low behind you on the way up, high over your shoulder on the way down.
    const hill = this.hill * (1 - e);
    at.y = Math.max(b.y + 2.5 - 1.2 * e - 0.6 * far * Math.sin(hill), floor(at.x, at.z) + 0.8);
    const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
    const on = 6 * (1 - e);
    const rise = clamp(
      feel(this.world.land, [b.pos[0] + s * 14, b.pos[1] + c * 14], b.yaw) + FLOAT - b.y,
      -4,
      4,
    );
    const look = new THREE.Vector3(
      b.pos[0] + s * on,
      b.y + 1.15 + (0.2 * rise + 0.55 * on * Math.tan(this.hill)) * (1 - e),
      b.pos[1] + c * on,
    );
    // Kept from where it is, so that it eases round but never falls behind.
    const it = new THREE.Vector3(b.pos[0], b.y, b.pos[1]);
    return { at: at.sub(it), look: look.sub(it), it };
  }

  private snapCamera() {
    const w = this.camWant();
    this.camAt.copy(w.at);
    this.look.copy(w.look);
    this.camera.position.copy(w.it).add(this.camAt);
    this.camera.lookAt(w.it.add(this.look));
  }

  private moveCamera(dt: number) {
    const round = this.alone > ALONE ? 1 : 0;
    this.round = clamp(this.round + (round ? 0.4 : -1.6) * dt, 0, 1);
    const b = this.bike;
    // What the ground does at your place, or your own fall once you fly.
    const hill = b.air ? 0.6 * Math.atan2(b.vy, Math.max(20, b.speed)) : Math.atan(b.grade);
    this.hill += (clamp(hill, -0.5, 0.5) - this.hill) * (1 - Math.exp(-3.5 * dt));
    // It comes after you: you rise and drop in the picture, and not only the land round you.
    this.heave += (clamp(-0.09 * b.vy, -1.1, 0.9) - this.heave) * (1 - Math.exp(-6 * dt));
    const w = this.camWant();
    this.camAt.lerp(w.at, 1 - Math.exp(-4.5 * dt));
    this.look.lerp(w.look, 1 - Math.exp(-9 * dt));
    this.camera.position.copy(w.it).add(this.camAt);
    this.camera.position.y = Math.max(
      this.camera.position.y + this.heave * (1 - this.round),
      this.world.land.floor(this.camera.position.x, this.camera.position.z) + 0.7,
    );
    const fov = this.wide + 18 * clamp((this.bike.speed - this.bike.feel.cruise * 0.6) / 50, 0, 1);
    if (Math.abs(fov - this.camera.fov) > 0.05) {
      this.camera.fov += (fov - this.camera.fov) * (1 - Math.exp(-4 * dt));
      this.camera.updateProjectionMatrix();
    }
    this.shake *= Math.exp(-6 * dt);
    if (this.shake > 0.01) {
      this.camera.position.x += Math.sin(this.t * 71) * this.shake * 0.2;
      this.camera.position.y += Math.sin(this.t * 83) * this.shake * 0.2;
    }
    // It leans a little with you, and with the hillside.
    const tilt = this.lean.bike * 0.18 - this.side * 0.3;
    const { yaw } = this.bike;
    this.camera.up.set(
      -Math.cos(yaw) * Math.sin(tilt),
      Math.cos(tilt),
      Math.sin(yaw) * Math.sin(tilt),
    );
    w.it.y += 0.6 * this.heave * (1 - this.round);
    this.camera.lookAt(w.it.add(this.look));
  }

  status(): BikeStatus {
    const b = this.bike;
    const [near] = ways(b);
    return {
      speed: Math.round(Math.abs(b.speed) * 3.6),
      burning: b.boost > 0,
      ready: b.boost === 0 && b.rest === 0,
      way: {
        name: near.stop.name,
        far: Math.round(near.far / 10) * 10,
        turn: Math.round((-near.turn * 180) / Math.PI / 5) * 5,
      },
      door: near.far < NEAR_TOWN ? near.stop : null,
    };
  }

  private sendStatus(now: boolean) {
    if (!now && this.t - this.statusAt < 0.15) return;
    this.statusAt = this.t;
    this.onStatus(this.status());
  }

  dispose() {
    dropPictures(this.renderer, this.scene);
    cancelAnimationFrame(this.raf);
    this.view.dispose();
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

/** What a cape falls on behind the rider, in the robot's own space: the hump of the tail. */
const behind = (_x: number, z: number) => (z < -0.7 ? 1.18 : 0.52);

/** Puts it in the Mars air, with its gold rim, and gives it a shadow. */
function warm(g: THREE.Object3D) {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.Material;
    if (!(m instanceof THREE.MeshStandardMaterial) || m.transparent) return;
    o.castShadow = true;
    o.receiveShadow = true;
    if (!m.userData.air) inAir(m, { ownSand: true });
  });
}
