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
import { buildRobot, type RobotView } from '@/components/drive/robots';
import { glowSprite } from '@/components/drive/vehicles';
import { buildRebel, type RebelKind, type RebelView } from '@/components/mothership/rebels';
import {
  ballroom,
  commandRoom,
  hangar,
  kit,
  liftPad,
  pillDoor,
  pirateTube,
  type RoomView,
  sacredRoom,
  temple,
} from '@/components/mothership/rooms';
import { buildFighter, type FighterView } from '@/components/space/fighters';
import { spaceEnv } from '@/components/space/props';
import {
  act,
  IDLE,
  launchPose,
  nearThing,
  PARKED,
  type Pad,
  pirateShip,
  type RoomId,
  rebelShip,
  roomOf,
  type Ship,
  type ShipEvent,
  type Side,
  stepShip,
  TRIANGLE_GATE,
  YOUR_SHIP,
} from '@/lib/art/mothership';
import { robotById } from '@/lib/art/robots';
import { EMBER_KINDS, type EmberKind } from '@/lib/art/space';

export interface MothershipStatus {
  room: RoomId;
  /** What the action button says now, or null when nothing is in reach. */
  action: string | null;
  /** Standing by your ship on the pod: you can change ships there. */
  atPod: boolean;
  launching: boolean;
  /** The last thing said, and the events of this frame. */
  events: ShipEvent[];
}

/** Where the walkers pace up and down the hangar (x, z from, z to). */
const PACES: [RebelKind, number, number, number][] = [
  ['hunter', -12, 20, 150],
  ['lanternVisor', 12, 140, 30],
  ['lanternRim', -14, 110, 40],
];

/** Robots at work round your ship on the pod. */
const CREW = ['spindle', 'rusk', 'orbit'];

const BG = '#0b0907';

/** Ships are big next to a walker: parked ones and yours on the pod. */
const PARKED_SCALE = 2.1;
const POD_SCALE = 2.4;
const POD_R = 13;
const POD_Y = 5;

export class MothershipScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
  ship: Ship;
  side: Side;
  kind: EmberKind;
  pad: Pad = { ...IDLE };
  onStatus: (s: MothershipStatus) => void = () => {};
  private env: THREE.Texture | null;
  private you: RebelView;
  private rooms: RoomView[] = [];
  private doors: ReturnType<typeof pillDoor>[] = [];
  private sacred: ReturnType<typeof sacredRoom> | null = null;
  private shrine: ReturnType<typeof temple> | null = null;
  private ball: ReturnType<typeof ballroom> | null = null;
  private rebels: { v: RebelView; pace?: [number, number, number]; guard?: boolean }[] = [];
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
    opts: { side?: Side; ship?: EmberKind; autoplay?: boolean } = {},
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
    this.ship = this.side === 'rebels' ? rebelShip() : pirateShip();
    this.scene.add(new THREE.HemisphereLight('#5a4a3a', '#0a0806', 0.6));
    this.padGlow = glowSprite('#ff8a3a', 34, 0.25);
    this.you = buildRebel('lanternBall', this.env);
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
    this.rooms.push(h, c, this.sacred, this.shrine);
    for (const v of this.rooms) this.scene.add(v.group);
    this.scene.add(corridor(8, 0, -20), corridor(7, -76, -102));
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
      const stand = liftPad();
      stand.scale.set(0.95, 1, 0.95);
      stand.position.set(x, 0, z);
      this.scene.add(stand);
    });
    // Your pod: a bigger lit disc; the ship you pick sits on it.
    const podBase = liftPad();
    podBase.scale.set(POD_R / 9, 1.6, POD_R / 9);
    this.pod.position.set(YOUR_SHIP[0], 0, YOUR_SHIP[1]);
    this.pod.add(podBase);
    this.padGlow.position.set(0, 0.6, 0);
    this.pod.add(this.padGlow);
    this.scene.add(this.pod);
    this.setShip(this.kind);
    for (const [kind, x, z0, z1] of PACES) {
      const v = buildRebel(kind, this.env);
      v.group.position.set(x, 0, z0);
      this.scene.add(v.group);
      this.rebels.push({ v, pace: [x, z0, z1] });
    }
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
  }

  private buildPirates() {
    this.scene.fog = new THREE.Fog(BG, 40, 160);
    this.ball = ballroom();
    const tube = pirateTube();
    this.rooms.push(this.ball, tube);
    this.scene.add(this.ball.group, tube.group);
  }

  /** Puts a ship on the pod (the one you will fly). */
  setShip(kind: EmberKind) {
    this.kind = kind;
    if (this.yours) {
      this.pod.remove(this.yours.group);
      this.yours.dispose();
    }
    this.yours = buildFighter(kind, this.env);
    this.yours.group.position.set(0, POD_Y, 0);
    this.yours.group.scale.setScalar(POD_SCALE);
    this.pod.add(this.yours.group);
    this.sendStatus(true);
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

  /* ── Running ──────────────────────────────────────────────── */

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    // Portrait phones see more of the hall.
    this.camera.fov = this.camera.aspect < 1 ? 74 : 62;
    this.camera.updateProjectionMatrix();
  }

  start() {
    const loop = (now: number) => {
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
      this.last = now;
      this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  frame(dt: number) {
    this.t += dt;
    stepShip(this.ship, this.pad, dt);
    this.flush();
    this.draw(dt);
    this.renderer.render(this.scene, this.camera);
  }

  private flush() {
    this.sendStatus(this.ship.events.length > 0);
  }

  private draw(dt: number) {
    const t = this.t;
    const s = this.ship;
    for (const v of this.rooms) v.update(t);
    s.gates.forEach((g, i) => this.doors[i]?.setOpen(g.open));
    this.sacred?.setOpen(s.sealOpen ? Math.min(1, s.stairs * 2) : 0, s.stairs);
    this.shrine?.setHoly(s.holy);
    this.ball?.setLights(s.lights);
    // You.
    const y = this.you.group;
    y.position.set(s.you.pos[0], s.you.y, s.you.pos[1]);
    y.rotation.y = s.you.yaw;
    y.visible = s.launch < 0;
    this.you.update(t, Math.min(1, Math.abs(s.you.speed) / 6));
    for (const r of this.rebels) {
      if (r.pace) {
        const [x, z0, z1] = r.pace;
        const len = Math.abs(z1 - z0);
        const u = (t * 2.2) % (len * 2);
        const fwd = u < len;
        const z = z0 + Math.sign(z1 - z0) * (fwd ? u : len * 2 - u);
        r.v.group.position.set(x, 0, z);
        r.v.group.rotation.y = Math.sign(z1 - z0) > 0 === fwd ? 0 : Math.PI;
        r.v.update(t, 0.6);
      } else r.v.update(t, 0);
    }
    for (const r of this.robots) {
      if (r.a < 0) {
        r.v.update(t, 0);
        continue;
      }
      const a = r.a + t * 0.25;
      r.v.group.position.set(
        YOUR_SHIP[0] + Math.sin(a) * (POD_R + 3),
        0,
        YOUR_SHIP[1] + Math.cos(a) * (POD_R + 3),
      );
      r.v.group.rotation.y = a + Math.PI / 2;
      r.v.update(t, 0.5);
    }
    for (const f of this.parked) f.update(t, dt, 0);
    this.padGlow.material.opacity = 0.2 + 0.08 * Math.sin(t * 2);
    if (this.yours) {
      // On the pod the ship idles side-on; in the launch it lifts, lines up and boosts out.
      const g = this.yours.group;
      if (s.launch >= 0) {
        const p = launchPose(s.launch);
        // From the pod in the side row it slides out over the free middle as it lines up.
        g.position.set(
          (TRIANGLE_GATE[0] - YOUR_SHIP[0]) * p.align,
          POD_Y + p.lift * 9,
          p.boost * (TRIANGLE_GATE[1] - YOUR_SHIP[1] + 60),
        );
        g.rotation.set(0, (1 - p.align) * (Math.PI / 2), 0);
        this.yours.update(t, dt, p.boost > 0 ? 1 : 0.2);
      } else {
        g.position.set(0, POD_Y + Math.sin(t * 1.4) * 0.15, 0);
        g.rotation.set(0, Math.PI / 2, 0);
        this.yours.update(t, dt, 0);
      }
    }
    this.moveCamera(dt);
  }

  private camWant(): { at: THREE.Vector3; look: THREE.Vector3 } {
    const s = this.ship;
    if (s.launch >= 0 && this.yours) {
      const p = this.yours.group.getWorldPosition(new THREE.Vector3());
      return {
        at: new THREE.Vector3(p.x - 6, p.y + 6, Math.min(p.z - 30, TRIANGLE_GATE[1] - 36)),
        look: p,
      };
    }
    const yaw = s.you.yaw;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const head = new THREE.Vector3(s.you.pos[0], s.you.y + 2.4, s.you.pos[1]);
    return {
      at: new THREE.Vector3(head.x - fx * 7.5, head.y + 2.2, head.z - fz * 7.5),
      look: head.clone().add(new THREE.Vector3(fx * 6, 0, fz * 6)),
    };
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
    const k = Math.min(1, dt * 5);
    this.camAt.lerp(w.at, k);
    this.look.lerp(w.look, Math.min(1, dt * 8));
    this.camera.position.copy(this.camAt);
    this.camera.lookAt(this.look);
  }

  status(): MothershipStatus {
    const near = nearThing(this.ship);
    return {
      room: roomOf(this.ship),
      action: near?.label ?? null,
      atPod: near?.id === 'ship',
      launching: this.ship.launch >= 0,
      events: [...this.ship.events],
    };
  }

  private sendStatus(now: boolean) {
    if (!now && this.t - this.statusAt < 0.15) return;
    this.statusAt = this.t;
    this.onStatus(this.status());
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    for (const r of this.rebels) r.v.dispose();
    for (const r of this.robots) r.v.dispose();
    for (const f of this.parked) f.dispose();
    this.yours?.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m.dispose();
      }
    });
    this.env?.dispose();
    this.renderer.dispose();
  }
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
