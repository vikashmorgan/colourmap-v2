/**
 * Walking inside a mothership (docs/specs/drive-mothership.md): the rooms from rooms.ts, the
 * Rebels and robots, your ship on its launch pod, and a camera that follows you. The rules (where
 * you can stand, gates, the seal, the launch) are in lib/art/mothership.ts.
 *
 * His words (2026-12-19): "the main hall with the ships and the triangular portal to get out …
 * the ships are on the sides, like aligned, left and right"; "the circular pod from which you take
 * off, and that's where you can choose your ship … you get a different ship on the pod".
 */

import * as THREE from 'three';
import { buildDoor, type DoorView } from '@/components/dali/door';
import { buildRobot, type RobotView } from '@/components/drive/robots';
import { glowSprite } from '@/components/drive/vehicles';
import { gunsOf } from '@/components/mothership/hand-guns';
import { type GunView, kickOf, RayFx } from '@/components/mothership/ray-guns';
import { REBEL_CAST } from '@/components/mothership/rebel-cast';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import {
  buildRebel,
  buildYou,
  type RebelKind,
  type RebelView,
} from '@/components/mothership/rebels';
import {
  ballroom,
  commandRoom,
  type HangarView,
  hangar,
  kit,
  liftPad,
  pillDoor,
  pirateTube,
  type RoomView,
  sacredRoom,
  temple,
} from '@/components/mothership/rooms';
import { buildSpaceCrab, type SpaceCrabView } from '@/components/mothership/space-crab';
import { onFoot } from '@/components/mothership/tumble';
import { yourBody } from '@/components/mothership/your-robot';
import { buildPirate, type PirateView } from '@/components/pirates/crew';
import { buildFighter, type FighterView } from '@/components/space/fighters';
import { dropPictures, letGo } from '@/components/space/let-go';
import { spaceEnv } from '@/components/space/props';
import { Walker } from '@/components/space/walker';
import { DOOR } from '@/lib/art/dali-stroll';
import type { MainCape } from '@/lib/art/main-cape';
import type { MainCharacter } from '@/lib/art/main-character';
import {
  act,
  archAt,
  beltAt,
  DALI_ARCH,
  FLY_AT,
  groundAt,
  IDLE,
  LAUNCH_TUNNEL,
  launchPose,
  nearThing,
  PARKED,
  PARKED_PAD,
  type Pad,
  padAt,
  pirateShip,
  type RoomId,
  rebelShip,
  roomOf,
  type Ship,
  type ShipEvent,
  type Side,
  STAIR,
  stairAt,
  stepShip,
  TEMPLE,
  TRIANGLE_GATE,
  WALKWAY,
  YOUR_PAD,
  YOUR_SHIP,
} from '@/lib/art/mothership';
import { PIRATES, type PirateId } from '@/lib/art/pirates';
import { robotById } from '@/lib/art/robots';
import { startRoll } from '@/lib/art/roll';
import { EMBER_KINDS, type EmberKind } from '@/lib/art/space';
import {
  armed,
  type CrabEvent,
  type CrabKind,
  crabsLeft,
  GUN_IDS,
  type GunId,
  type Invasion,
  muzzleOf,
  newInvasion,
  otherGun,
  stepInvasion,
} from '@/lib/art/space-crabs';
import { DEFAULT_SHIP_LOOK, type ShipLook } from '@/lib/art/space-paint';
import { isPhone } from '@/lib/art/space-quality';
import { standing } from '@/lib/art/stand-still';

export interface MothershipStatus {
  room: RoomId;
  /** What the action button says now, or null when nothing is in reach. */
  action: string | null;
  /** Standing by your ship on the pod: you can change ships there. */
  atPod: boolean;
  launching: boolean;
  /** The last thing said, and the events of this frame. */
  events: ShipEvent[];
  /** Your ray gun is out (the Rebel hangar), and which one it is. */
  armed: boolean;
  gun: GunId;
  /** Space crabs still to shoot in this invasion. */
  crabs: number;
}

/** Where the walkers pace up and down the hangar (x, z from, z to). */
const PACES: [RebelKind, number, number, number, RobotChoice?][] = [
  ['hunter', -4, 20, 150],
  ['lanternVisor', 9.4, 140, 30],
  [REBEL_CAST.tallCaptain.kind, 4, 110, 40, REBEL_CAST.tallCaptain.choice],
];

/** How much bigger than life the pirates stand, next to you. */
const PIRATE_SCALE = 1.6;
/** They turn their heads to you from this far (m). */
const NOTICED = 14;

/** Robots at work round your ship on the pod. */
const CREW = ['spindle', 'rusk', 'orbit'];

const BG = '#0b0907';

/** Ships are big next to a walker: parked ones and yours on the pod. */
const PARKED_SCALE = 2.1;
const POD_SCALE = 2.4;
const POD_Y = 5;
/** Where the crew works round your ship, on the pad with it. */
const CREW_R = 9.6;
/** How high over the temple's stair the camera stays (m). */
const STAIR_CLEAR = 3;
/** How much bigger than life Dalí painted his door in the temple. */
const DOOR_SCALE = 5.2;
/** The launch camera: how far behind and above your ship it flies, and how wide it opens at full
 * boost. */
const LAUNCH_CAM = { back: 25, up: 4.4, close: 19, wide: 22 };

export class MothershipScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
  ship: Ship;
  side: Side;
  kind: EmberKind;
  /** The paint on your ship. */
  paint: ShipLook;
  pad: Pad = { ...IDLE };
  onStatus: (s: MothershipStatus) => void = () => {};
  /** Every frame's crab and gun events, for the sound. */
  onCrabs: (events: CrabEvent[]) => void = () => {};
  /** Fire is held down. */
  fire = false;
  invasion: Invasion = newInvasion();
  private crabs = new Map<number, SpaceCrabView>();
  /** Crabs built and waiting to be used again, so a drop never stutters. */
  private spare: SpaceCrabView[] = [];
  /** What you hold: both guns, one of them showing. */
  private hand = new THREE.Group();
  private guns: Record<GunId, GunView> | null = null;
  private fx: RayFx | null = null;
  private aimUp = 0;
  private aimTilt = 0;
  private sinceShot = 9;
  private spin = 0;
  private shake = 0;
  private env: THREE.Texture | null;
  private who: MainCharacter;
  private cape: MainCape;
  private you: RebelView;
  private feet: Walker;
  private rooms: RoomView[] = [];
  private hall: HangarView | null = null;
  private doors: ReturnType<typeof pillDoor>[] = [];
  private sacred: ReturnType<typeof sacredRoom> | null = null;
  private shrine: ReturnType<typeof temple> | null = null;
  private door: DoorView | null = null;
  private ball: ReturnType<typeof ballroom> | null = null;
  private rebels: {
    v: RebelView;
    pace?: [number, number, number];
    guard?: boolean;
    feet?: Walker;
  }[] = [];
  private phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  private pirates: PirateView[] = [];
  /** Pirates still to come in, one a frame, so the ship opens at once. */
  private coming: PirateId[] = [];
  private key = new THREE.SpotLight('#ffc48a', 0, 60, 0.5, 0.9, 1.2);
  private robots: { v: RobotView; a: number }[] = [];
  private parked: FighterView[] = [];
  private yours: FighterView | null = null;
  private pod = new THREE.Group();
  private padGlow: THREE.Sprite;
  private t = 0;
  private last = 0;
  private raf = 0;
  private statusAt = -1;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      side?: Side;
      ship?: EmberKind;
      look?: ShipLook;
      who?: MainCharacter;
      cape?: MainCape;
      autoplay?: boolean;
    } = {},
  ) {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    this.renderer = r;
    this.env = spaceEnv(r);
    this.scene.background = new THREE.Color(BG);
    this.scene.environment = this.env;
    this.side = opts.side ?? 'rebels';
    this.kind = opts.ship ?? 'manta';
    this.paint = opts.look ?? DEFAULT_SHIP_LOOK;
    this.ship = this.side === 'rebels' ? rebelShip() : pirateShip();
    this.scene.add(new THREE.HemisphereLight('#5a4a3a', '#0a0806', 0.6));
    this.padGlow = glowSprite('#ff8a3a', 34, 0.25);
    this.who = opts.who ?? 'lantern';
    this.cape = opts.cape ?? 'none';
    this.you = buildYou(this.who, this.env, !this.phone, this.cape);
    this.feet = this.onFeet();
    this.scene.add(this.you.group);
    if (this.side === 'rebels') this.buildRebels();
    else this.buildPirates();
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  /* ── Building ─────────────────────────────────────────────── */

  private buildRebels() {
    this.scene.fog = new THREE.Fog(BG, 60, 260);
    const h = hangar();
    const c = commandRoom();
    this.sacred = sacredRoom();
    this.shrine = temple();
    this.hall = h;
    this.rooms.push(c, this.sacred, this.shrine);
    for (const v of [h, ...this.rooms]) this.scene.add(v.group);
    this.scene.add(corridor(8, 0, -20), corridor(7, -76, -102));
    // Dalí's painted door, always open, a hand off the floor in its arch.
    this.door = buildDoor(this.env);
    const { pos, yaw } = archAt(DALI_ARCH, 1.2);
    this.door.group.position.set(pos[0], TEMPLE.y + (DOOR.tall + DOOR.off) * DOOR_SCALE, pos[1]);
    this.door.group.rotation.y = yaw;
    this.door.group.scale.setScalar(DOOR_SCALE);
    this.door.update(1, 1);
    this.scene.add(this.door.group);
    // Doors with their lance guards, one Nomad on each side, facing down the corridor.
    const k = kit();
    for (const g of this.ship.gates) {
      const d = pillDoor(k, g.width, 12);
      d.group.position.set(g.pos[0], 0, g.pos[1]);
      this.scene.add(d.group);
      this.doors.push(d);
      for (const sx of [-1, 1]) {
        const v = buildRebel('nomad', this.env);
        v.group.position.set(g.pos[0] + sx * (g.width / 2 + 2.2), 0, g.pos[1] + 3);
        this.scene.add(v.group);
        this.rebels.push({ v, guard: true });
      }
    }
    // The ships aligned down both sides, noses to the gate.
    PARKED.forEach(([x, z], i) => {
      const f = buildFighter(EMBER_KINDS[(i + 1) % EMBER_KINDS.length], this.env);
      f.group.position.set(x, 4, z);
      f.group.scale.setScalar(PARKED_SCALE);
      this.scene.add(f.group);
      this.parked.push(f);
      const stand = liftPad(PARKED_PAD);
      stand.position.set(x, 0, z);
      this.scene.add(stand);
    });
    // Your pod: a bigger lit disc; the ship you pick sits on it.
    this.pod.position.set(YOUR_SHIP[0], 0, YOUR_SHIP[1]);
    this.pod.add(liftPad(YOUR_PAD));
    this.padGlow.position.set(0, 1.8, 0);
    this.pod.add(this.padGlow);
    this.scene.add(this.pod);
    this.setShip(this.kind);
    PACES.forEach(([kind, x, z0, z1, choice], i) => {
      const v = buildRebel(kind, this.env, choice, !this.phone);
      v.group.position.set(x, 0, z0);
      this.scene.add(v.group);
      // Each has a swagger of their own, and none in step with another.
      const feet = new Walker(
        { leg: 1.1, wide: 0.15 },
        { floor: (fx, fz) => padAt([fx, fz]) },
        { sway: [1.3, 0.8, 1.1][i % 3], arms: [1.1, 0.85, 1][i % 3], late: i * 3.7 },
      );
      this.rebels.push({ v, pace: [x, z0, z1], feet });
    });
    CREW.forEach((id, i) => {
      const v = buildRobot(robotById(id), this.env);
      this.scene.add(v.group);
      this.robots.push({ v, a: (i / CREW.length) * Math.PI * 2 });
    });
    const warden = buildRobot(robotById('warden'), this.env);
    const at = this.ship.things.find((t) => t.id === 'commander')?.pos ?? [0, 0];
    warden.group.position.set(at[0], 1.2, at[1]);
    warden.group.rotation.y = -Math.PI / 2;
    this.scene.add(warden.group);
    this.robots.push({ v: warden, a: -1 });
    this.hand.name = 'your guns';
    this.arm();
    this.fx = new RayFx();
    this.scene.add(this.fx.group);
    // The first wave's crabs are made now, while the hall loads.
    for (let i = 0; i < 3; i++) this.shelve(buildSpaceCrab('scuttler', this.env, i));
    this.shelve(buildSpaceCrab('golden', this.env));
  }

  private buildPirates() {
    this.scene.fog = new THREE.Fog(BG, 40, 160);
    this.ball = ballroom();
    const tube = pirateTube();
    this.rooms.push(this.ball, tube);
    this.scene.add(this.ball.group, tube.group);
    // One low warm lamp from the side, so they stand out of the dark.
    this.key.position.set(16, 8, -40);
    this.key.target.position.set(-2, 2, -23);
    this.scene.add(this.key, this.key.target);
    const [first, ...rest] = PIRATES.map((p) => p.id);
    this.bringIn(first);
    this.coming = rest;
  }

  private bringIn(id: PirateId) {
    const who = PIRATES.find((p) => p.id === id);
    if (!who) return;
    // On a phone they wear far fewer hairs.
    const v = buildPirate(id, this.env, !this.phone);
    v.group.scale.multiplyScalar(PIRATE_SCALE);
    v.group.position.set(who.at[0], 0, who.at[1]);
    v.group.rotation.y = who.yaw;
    const under = footShadow(2.1);
    under.position.set(who.at[0], 0.03, who.at[1]);
    this.scene.add(v.group, under);
    this.pirates.push(v);
  }

  /** The pirates breathe, and turn their heads to you when you come near. */
  private drawPirates(t: number) {
    const next = this.coming.shift();
    if (next) this.bringIn(next);
    this.key.intensity = 130 + 420 * this.ship.lights;
    const [x, z] = this.ship.you.pos;
    for (const v of this.pirates) {
      const { x: px, z: pz } = v.group.position;
      const turn = Math.atan2(x - px, z - pz) - v.group.rotation.y;
      const near = Math.hypot(x - px, z - pz) < NOTICED;
      v.update(t, near ? Math.atan2(Math.sin(turn), Math.cos(turn)) : 0);
    }
  }

  /** Puts a ship on the pod (the one you will fly). */
  setShip(kind: EmberKind) {
    this.kind = kind;
    if (this.yours) {
      this.pod.remove(this.yours.group);
      this.yours.dispose();
    }
    this.yours = buildFighter(kind, this.env, undefined, 0, this.paint, () =>
      yourBody(this.env, !this.phone),
    );
    this.yours.group.position.set(0, POD_Y, 0);
    this.yours.group.scale.setScalar(POD_SCALE);
    this.pod.add(this.yours.group);
    this.sendStatus(true);
  }

  /** Paints the ship on the pod. */
  setLook(look: ShipLook) {
    this.paint = look;
    this.setShip(this.kind);
  }

  /** Changes who you are, on the spot, whatever you hold still in your hand. */
  setWho(who: MainCharacter) {
    if (this.who === who) return;
    this.who = who;
    this.dress();
  }

  /** Changes your cape, on the spot. */
  setCape(cape: MainCape) {
    if (this.cape === cape) return;
    this.cape = cape;
    this.dress();
  }

  private dress() {
    const old = this.you;
    this.hand.removeFromParent();
    this.scene.remove(old.group);
    old.dispose();
    this.you = buildYou(this.who, this.env, !this.phone, this.cape);
    this.feet = this.onFeet();
    if (this.guns) this.arm();
    this.scene.add(this.you.group);
  }

  /** Your own feet, on whatever floor is at your height. */
  private onFeet(): Walker {
    const { ship } = this;
    return new Walker(this.you.build, {
      floor: (x, z) => groundAt(ship, [x, z], ship.you.y)?.y ?? ship.you.y,
    });
  }

  /** Puts both of your guns in your hand, one of them showing. */
  private arm() {
    for (const o of [...this.hand.children]) {
      o.removeFromParent();
      o.traverse((m) => {
        if (!(m instanceof THREE.Mesh)) return;
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      });
    }
    this.guns = gunsOf(this.who, this.env, !this.phone);
    for (const id of GUN_IDS) this.hand.add(this.guns[id].group);
    this.you.hold(this.hand);
  }

  /** The next or previous ship on the pod. */
  stepShip(dir: number): EmberKind {
    const i = EMBER_KINDS.indexOf(this.kind);
    const n = EMBER_KINDS.length;
    this.setShip(EMBER_KINDS[(((i + dir) % n) + n) % n]);
    return this.kind;
  }

  /** The action button. */
  act(): boolean {
    const done = act(this.ship);
    if (done) this.flush();
    return done;
  }

  /** Rolls the way the stick points. */
  roll(): boolean {
    return this.ship.launch < 0 && startRoll(this.ship.you, this.pad);
  }

  /** Changes gun. */
  swapGun(): GunId {
    this.invasion.gun = otherGun(this.invasion.gun);
    this.sendStatus(true);
    return this.invasion.gun;
  }

  private shelve(v: SpaceCrabView) {
    v.group.visible = false;
    if (!v.group.parent) this.scene.add(v.group);
    this.spare.push(v);
  }

  private takeCrab(kind: CrabKind, look: number): SpaceCrabView {
    const i = this.spare.findIndex((v) => v.kind === kind);
    const v = i >= 0 ? this.spare.splice(i, 1)[0] : buildSpaceCrab(kind, this.env, look);
    if (!v.group.parent) this.scene.add(v.group);
    v.group.visible = true;
    return v;
  }

  /* ── Running ──────────────────────────────────────────────── */

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.camera.fov = this.fov();
    this.camera.updateProjectionMatrix();
  }

  /** Portrait phones see more of the hall. */
  private fov() {
    return this.camera.aspect < 1 ? 74 : 62;
  }

  start() {
    const loop = (now: number) => {
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
      this.last = now;
      if (!standing()) this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** The ship stands still while you are in the throne room. */
  pause() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  resume() {
    if (this.raf) return;
    this.last = 0;
    this.start();
  }

  frame(dt: number) {
    this.t += dt;
    stepShip(this.ship, this.pad, dt);
    // A button let go off-screen never leaves the gun firing in the next room.
    if (!armed(this.ship)) this.fire = false;
    stepInvasion(this.invasion, this.ship, { fire: this.fire, steer: this.pad.x }, dt);
    this.flush();
    this.draw(dt);
    this.renderer.render(this.scene, this.camera);
  }

  private flush() {
    const told = this.invasion.events.some((e) => e.type === 'wave' || e.type === 'clear');
    this.sendStatus(this.ship.events.length > 0 || told);
  }

  private draw(dt: number) {
    const t = this.t;
    const s = this.ship;
    for (const v of this.rooms) v.update(t);
    this.hall?.update(t, s.launch < 0 ? 0 : launchPose(s.launch).boost);
    s.gates.forEach((g, i) => this.doors[i]?.setOpen(g.open));
    this.sacred?.setOpen(s.sealOpen ? Math.min(1, s.stairs * 2) : 0, s.stairs);
    this.shrine?.setHoly(s.holy);
    this.ball?.setLights(s.lights);
    if (this.ball) this.drawPirates(t);
    // You.
    const y = this.you.group;
    y.position.set(s.you.pos[0], s.you.y, s.you.pos[1]);
    y.rotation.set(0, s.you.yaw, 0);
    y.visible = s.launch < 0;
    // The walkway takes your feet along with you.
    if (s.launch < 0) this.feet.steps.carried(0, beltAt(s, s.you.pos) * WALKWAY.speed * dt);
    onFoot(this.you, this.feet, s.you.roll, t, dt);
    this.drawFight(dt);
    this.you.flow(dt);
    for (const r of this.rebels) {
      if (r.pace) {
        const [x, z0, z1] = r.pace;
        const len = Math.abs(z1 - z0);
        const u = (t * 2.2) % (len * 2);
        const fwd = u < len;
        const z = z0 + Math.sign(z1 - z0) * (fwd ? u : len * 2 - u);
        r.v.group.position.set(x, padAt([x, z]), z);
        r.v.group.rotation.y = Math.sign(z1 - z0) > 0 === fwd ? 0 : Math.PI;
        r.feet?.go(r.v.group, dt);
        r.v.update(t, 0.6, r.feet);
      } else r.v.update(t, 0);
    }
    for (const r of this.robots) {
      if (r.a < 0) {
        r.v.update(t, 0);
        continue;
      }
      const a = r.a + t * 0.25;
      const [x, z] = [YOUR_SHIP[0] + Math.sin(a) * CREW_R, YOUR_SHIP[1] + Math.cos(a) * CREW_R];
      r.v.group.position.set(x, padAt([x, z]), z);
      r.v.group.rotation.y = a + Math.PI / 2;
      r.v.update(t, 0.5);
    }
    for (const f of this.parked) f.update(t, dt, 0);
    this.padGlow.material.opacity = 0.2 + 0.08 * Math.sin(t * 2);
    if (this.yours) {
      // On the pod the ship idles side-on; in the launch it lifts, lines up and boosts out.
      const g = this.yours.group;
      // Its seat is yours: empty while you walk about.
      this.yours.board(s.launch >= 0);
      if (s.launch >= 0) {
        const p = launchPose(s.launch);
        // From the pod in the side row it slides out over the free middle as it lines up.
        g.position.set(
          (TRIANGLE_GATE[0] - YOUR_SHIP[0]) * p.align,
          POD_Y + p.lift * (FLY_AT - POD_Y),
          p.boost * (TRIANGLE_GATE[1] - YOUR_SHIP[1] + LAUNCH_TUNNEL.long * 0.96),
        );
        // It leans into the slide and comes level as it lines up.
        g.rotation.set(
          0,
          (1 - p.align) * (Math.PI / 2),
          -0.32 * Math.sin(Math.PI * p.align),
          'YXZ',
        );
        this.yours.update(t, dt, p.boost > 0 ? 1 : 0.2);
      } else {
        g.position.set(0, POD_Y + Math.sin(t * 1.4) * 0.15, 0);
        g.rotation.set(0, Math.PI / 2, 0);
        this.yours.update(t, dt, 0);
      }
    }
    this.moveCamera(dt);
  }

  /** Your gun, the crabs, the shots and what they hit. */
  private drawFight(dt: number) {
    const { guns, fx, invasion: inv } = this;
    if (!guns || !fx) return;
    const out = armed(this.ship);
    this.sinceShot += dt;
    if (inv.events.some((e) => e.type === 'shot')) this.sinceShot = 0;
    // The gun comes up while there is something to shoot, or while you fire.
    const up =
      out && !this.ship.you.roll && (this.fire || inv.target !== null || this.sinceShot < 1);
    this.aimUp += ((up ? 1 : 0) - this.aimUp) * Math.min(1, dt * 14);
    const target = inv.crabs.find((c) => c.id === inv.target);
    const view = target && this.crabs.get(target.id);
    let tilt = 0;
    if (target && view) {
      const m = muzzleOf(this.ship);
      const d = Math.hypot(target.pos[0] - m[0], target.pos[1] - m[2]);
      tilt = Math.atan2(m[1] - (target.y + 1.2), Math.max(1, d));
    }
    this.aimTilt += (tilt - this.aimTilt) * Math.min(1, dt * 12);
    this.you.aim(this.aimUp, this.aimTilt, kickOf(inv.gun, this.sinceShot));
    this.spin += dt * (this.sinceShot < 0.25 ? 26 : 1.5);
    for (const id of GUN_IDS) {
      guns[id].group.visible = out && id === inv.gun;
      guns[id].update(Math.max(0, 1 - this.sinceShot * 4), this.spin);
    }
    this.you.group.updateMatrixWorld(true);
    const tip = guns[inv.gun].tip.getWorldPosition(new THREE.Vector3());
    fx.mouth = guns[inv.gun].mouth;
    for (const e of inv.events) {
      fx.on(e, tip);
      if (e.type === 'nip') this.shake = e.kind === 'brute' ? 0.7 : 0.4;
      if (e.type === 'pop') this.shake = Math.max(this.shake, e.kind === 'brute' ? 0.45 : 0.15);
    }
    for (const [id, v] of this.crabs) {
      if (inv.crabs.some((c) => c.id === id)) continue;
      this.crabs.delete(id);
      this.shelve(v);
    }
    for (const c of inv.crabs) {
      let v = this.crabs.get(c.id);
      if (!v) {
        v = this.takeCrab(c.kind, c.id);
        this.crabs.set(c.id, v);
      }
      v.group.position.set(c.pos[0], padAt(c.pos) + c.y, c.pos[1]);
      v.group.rotation.y = c.yaw;
      v.update(this.t, c);
    }
    fx.update(dt, inv.bolts, this.camera.position);
    if (inv.events.length > 0) this.onCrabs(inv.events);
  }

  private camWant(): { at: THREE.Vector3; look: THREE.Vector3 } {
    const s = this.ship;
    if (s.launch >= 0 && this.yours) {
      // Behind your ship down the hall's free middle, then after it through the gate and down the
      // tunnel, closing up as the walls come in.
      const p = this.yours.group.getWorldPosition(new THREE.Vector3());
      const { align, boost } = launchPose(s.launch);
      const back = LAUNCH_CAM.back + (LAUNCH_CAM.close - LAUNCH_CAM.back) * Math.sqrt(boost);
      const side = (p.x - TRIANGLE_GATE[0]) * 0.22;
      return {
        at: new THREE.Vector3(TRIANGLE_GATE[0] + side, p.y + LAUNCH_CAM.up, p.z - back),
        look: new THREE.Vector3(p.x * (1 - 0.3 * align), p.y + 1.4, p.z + 30 * align),
      };
    }
    const yaw = s.you.yaw;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const head = new THREE.Vector3(s.you.pos[0], s.you.y + 2.4, s.you.pos[1]);
    const at = new THREE.Vector3(head.x - fx * 7.5, head.y + 2.2, head.z - fz * 7.5);
    // Down the steep stair the steps behind you are higher than your head: over them, never under.
    const [x, z] = s.you.pos;
    const onStair = s.sealOpen && Math.abs(x) <= STAIR.x && z < STAIR.z0 && z > STAIR.z1 - 8;
    if (onStair && at.z > z) at.y = Math.max(at.y, stairAt(at.z) + STAIR_CLEAR);
    return { at, look: head.clone().add(new THREE.Vector3(fx * 6, 0, fz * 6)) };
  }

  private snapCamera() {
    const w = this.camWant();
    this.camAt.copy(w.at);
    this.look.copy(w.look);
    this.camera.position.copy(this.camAt);
    this.camera.lookAt(this.look);
  }

  private moveCamera(dt: number) {
    const w = this.camWant();
    const s = this.ship;
    // At full boost the camera is tied to your ship: a loose one would be left behind.
    const pose = s.launch >= 0 ? launchPose(s.launch) : null;
    // Boarding at the gate, your ship is far behind you: cut to it, never a flight through the hall.
    if (pose && s.launch < 0.1 && w.at.distanceTo(this.camAt) > 45) {
      this.camAt.copy(w.at);
      this.look.copy(w.look);
    }
    const tie = pose ? 5 + 60 * pose.boost : 5;
    this.camAt.lerp(w.at, pose ? 1 - Math.exp(-tie * dt) : Math.min(1, dt * tie));
    this.look.lerp(w.look, pose ? 1 - Math.exp(-(tie + 3) * dt) : Math.min(1, dt * 8));
    if (pose) {
      this.camera.fov = this.fov() + LAUNCH_CAM.wide * pose.boost;
      this.camera.updateProjectionMatrix();
      this.shake = Math.max(this.shake, 0.25 * pose.boost);
    }
    this.camera.position.copy(this.camAt);
    this.shake *= Math.exp(-7 * dt);
    if (this.shake > 0.01) {
      this.camera.position.x += Math.sin(this.t * 71) * this.shake * 0.4;
      this.camera.position.y += Math.sin(this.t * 83) * this.shake * 0.4;
    }
    this.camera.lookAt(this.look);
  }

  status(): MothershipStatus {
    const near = nearThing(this.ship);
    return {
      room: roomOf(this.ship),
      action: near?.label ?? null,
      atPod: near?.id === 'ship',
      launching: this.ship.launch >= 0,
      events: [...this.ship.events, ...this.news()],
      armed: armed(this.ship),
      gun: this.invasion.gun,
      crabs: this.invasion.wait >= 0 ? 0 : crabsLeft(this.invasion),
    };
  }

  /** The invasion's own lines, said like the rest. */
  private news(): ShipEvent[] {
    return this.invasion.events.flatMap((e): ShipEvent[] => {
      if (e.type === 'wave') return [{ type: 'say', text: 'Space crabs! Dropping in.' }];
      if (e.type === 'clear') return [{ type: 'say', text: 'Hangar clear.' }];
      return [];
    });
  }

  private sendStatus(now: boolean) {
    if (!now && this.t - this.statusAt < 0.15) return;
    this.statusAt = this.t;
    this.onStatus(this.status());
  }

  dispose() {
    dropPictures(this.renderer, this.scene);
    cancelAnimationFrame(this.raf);
    for (const r of this.rebels) r.v.dispose();
    for (const v of this.pirates) v.dispose();
    for (const r of this.robots) r.v.dispose();
    for (const f of this.parked) f.dispose();
    this.yours?.dispose();
    for (const v of [...this.crabs.values(), ...this.spare]) v.dispose();
    this.fx?.dispose();
    this.door?.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m.dispose();
      }
    });
    this.env?.dispose();
    letGo(this.renderer);
  }
}

/** The dark under somebody's feet, gone at its rim, `r` across (m). */
export function footShadow(r: number): THREE.Mesh {
  const geo = new THREE.CircleGeometry(r, 32);
  const shade = new Float32Array(geo.attributes.position.count * 4);
  shade[3] = 0.62;
  geo.setAttribute('color', new THREE.BufferAttribute(shade, 4));
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** A straight corridor along z: floor, walls, a low roof and two lines of orange light. */
export function corridor(width: number, zA: number, zB: number): THREE.Group {
  const k = kit();
  const g = new THREE.Group();
  const len = Math.abs(zA - zB);
  const mid = (zA + zB) / 2;
  const H = 12;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, len), k.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.01, mid);
  g.add(floor);
  for (const sx of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.8, H, len), k.wall);
    wall.position.set(sx * (width / 2 + 0.4), H / 2, mid);
    g.add(wall);
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), k.neon);
    line.position.set(sx * (width / 2 - 0.1), 0.1, mid);
    g.add(line);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 1.6, 0.8, len), k.wall);
  roof.position.set(0, H + 0.4, mid);
  g.add(roof);
  const l = new THREE.PointLight('#ff9a50', 60, 30, 1.8);
  l.position.set(0, H - 2, mid);
  g.add(l);
  return g;
}
