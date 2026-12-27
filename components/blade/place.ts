/**
 * Where a blade fight happens (docs/specs/drive-blade.md). A place is what stands round the floor
 * and what it does when a full push calls it; the fight itself is always at the middle, floor at 0.
 *
 * The first is the pirates' ball room: the great sphere hangs over the fight, and wakes to take
 * everyone's weight away.
 */

import * as THREE from 'three';
import { ballroom } from '@/components/mothership/rooms';
import {
  type Duel,
  type Fighter,
  type FoeKind,
  type Power,
  type Quest,
  type Vec2,
  WEIGHTLESS,
} from '@/lib/art/blade-duel';

export interface Hit {
  at: Vec2;
  /** 0..1. */
  power: number;
}

/** One that fights without a blade, as drawn. */
export interface BeastView {
  group: THREE.Group;
  kind: FoeKind;
  /** Poses and places it as the fight has it. */
  update(t: number, f: Fighter, dt: number): void;
  dispose(): void;
}

export interface Place {
  /** All there is to see. */
  group: THREE.Group;
  /** Where in it the fight stands, its middle at 0,0,0; the world's own middle when left out. */
  stage?: THREE.Object3D;
  /** It brings its own sun; the fight then adds only a thin light from behind. */
  sunlit?: boolean;
  /** How far there is something to see (m). */
  far?: number;
  power: Power;
  /** The place's own floor is drawn; otherwise the fight lays its dark mirror floor. */
  floor: boolean;
  /** Something low stands round the floor from this far out, this high: the camera looks over it. */
  rim?: { r: number; top: number };
  /** The ways the camera looks at its best here (radians): locked blades wheel round to one. */
  vistas?: number[];
  background: THREE.ColorRepresentation;
  fog: THREE.Fog | THREE.FogExp2 | null;
  step(t: number, dt: number, hits: Hit[], camera?: THREE.Camera): void;
  /** Draws its power at work: where, how long since the call (-1: at rest), and who called it. */
  force(at: Vec2, age: number, from: Vec2): void;
  /** How far from the camera you stand (m): its power must not hide you from there. */
  near?(away: number): void;
  /** It leads somewhere: its own rooms and its own order of who comes. */
  quest?: Quest;
  /** Who lives here: how many of each at once, and how to make one. */
  beasts?: {
    cast: [FoeKind, number][];
    build(kind: FoeKind, env: THREE.Texture | null, n: number): BeastView;
  };
  /** Every frame, the fight as it stands. */
  follow?(d: Duel, dt: number): void;
  /** Moves a spot for the camera to where it can stand. */
  eye?(at: THREE.Vector3): THREE.Vector3;
  /** Nobody is left to fight here: your blade goes out. */
  calm?(): boolean;
  /**
   * A view composed for this moment, in the fight's metres, and how much of the picture it has (0..1);
   * `gaze` is how far you have turned your head (radians: round, up).
   */
  shot?(d: Duel, dt: number, gaze: Vec2, tall: boolean): Shot | null;
  dispose?(): void;
}

export interface Shot {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  k: number;
}

/** Everything drifting up off the floor while the weight is gone. */
const MOTES = 260;

export function ballPlace(): Place {
  const room = ballroom();
  const group = new THREE.Group();
  group.add(room.group);
  // The switch and its post stand in the walkers' room, not in the fight; its floor is ours.
  room.switchAt.visible = false;
  room.group.traverse((o) => {
    if (o instanceof THREE.Mesh && o.geometry instanceof THREE.CircleGeometry && o.position.y === 0)
      o.visible = false;
    // The broken ring and the red line along its top sink into the floor, so the camera can stand
    // outside them and look in.
    if (o instanceof THREE.Mesh && o.geometry instanceof THREE.TorusGeometry)
      if (o.position.y === 1.2 || o.position.y === 2.6) o.position.y -= 1.8;
  });
  const pos = new Float32Array(MOTES * 3);
  const seed = Array.from({ length: MOTES }, (_, i) => {
    const a = i * 2.399;
    const r = 13 * Math.sqrt((i + 0.5) / MOTES);
    return [Math.sin(a) * r, Math.cos(a) * r, (i * 0.618) % 1];
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: new THREE.Color(1, 0.5, 0.22),
    size: 0.09,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(geo, mat);
  motes.frustumCulled = false;
  group.add(motes);
  let wake = 0;
  let age = -1;
  return {
    group,
    power: WEIGHTLESS,
    floor: false,
    rim: { r: 14.4, top: 1 },
    // The broken ring, open behind them.
    vistas: [0],
    background: '#070505',
    fog: new THREE.Fog('#070505', 26, 95),
    step(t, dt) {
      room.update(t);
      const up = age >= 0 && age < WEIGHTLESS.over - 0.5;
      wake += ((up ? 1 : 0) - wake) * Math.min(1, dt * (up ? 7 : 2.5));
      room.setLights(0.32 + wake * 0.9);
      mat.opacity = wake * 0.9;
      if (wake > 0.01) {
        seed.forEach(([x, z, s], i) => {
          const y = ((s + t * 0.22) % 1) * 5;
          pos.set([x + Math.sin(t + i) * 0.2, y, z + Math.cos(t * 0.8 + i) * 0.2], i * 3);
        });
        geo.attributes.position.needsUpdate = true;
      }
    },
    force(_at, a) {
      age = a;
    },
  };
}
