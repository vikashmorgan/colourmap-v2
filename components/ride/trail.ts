/**
 * The road to the Rebel town, in the ride (docs/specs/drive-trails.md): the road and what stands
 * beside it, the town at its end, the evening that comes down, the two people who live along it, and
 * the way in. What happens when is lib/art/trail-arrival.ts.
 */

import * as THREE from 'three';
import { buildRebel, type RebelKind, type RebelView } from '@/components/mothership/rebels';
import { fromAfar } from '@/components/space/far-town';
import { AIR, inAir, setMood } from '@/components/space/mars-air';
import { SINK } from '@/components/space/mars-cacti';
import { MARS_SUNLIGHT } from '@/components/space/mars-props';
import { rebelTown } from '@/components/space/rebel-town';
import { rebelTrail, type TrailGround, type TrailView } from '@/components/space/rebel-trail';
import { type SandVeil, sandVeil } from '@/components/space/sand-veil';
import { inTown, REBEL_TOWN } from '@/lib/art/faction-towns';
import type { Post } from '@/lib/art/lizard-land';
import type { Vec2 } from '@/lib/art/lizard-ride';
import {
  duskAt,
  onTrail,
  STOPS,
  swing,
  TRAIL,
  toPlan,
  townFar,
  trailPosts,
} from '@/lib/art/rebel-trail';
import { type Arrival, type ArrivalEvent, newArrival, stepArrival } from '@/lib/art/trail-arrival';

/** Who lives along the road: the one at the bell's fire, and the one who minds the well. */
const FOLK: { kind: RebelKind; x: number; off: number; yaw: number; scale: number }[] = [
  { kind: 'nomad', x: -662, off: 14.5, yaw: -0.9, scale: 1.3 },
  { kind: 'hunter', x: -843, off: -13, yaw: 2.2, scale: 1.25 },
];
/** They are drawn from this near (m): each is as much to draw as a small house. */
const FOLK_NEAR = 95;
/** From farther off than this the road is only haze and dunes (m). */
const ROAD_NEAR = 1300;
/** The road's middle, for how far off you are from it. */
const MIDDLE = onTrail((TRAIL.from + TRAIL.gate) / 2);
/** Nothing new comes after you on the last stretch. */
const QUIET = STOPS.ribs.from;

export interface Shot {
  at: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
}

/** `near`: you are on the last half of the road, so the town may be fetched. */
export type TrailEvent = ArrivalEvent | 'near';

/** What the evening dims. */
export interface TrailLights {
  scene: THREE.Scene;
  sun: THREE.DirectionalLight;
  sky: THREE.HemisphereLight;
}

const ease = (k: number) => k * k * (3 - 2 * k);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export class RideTrail {
  readonly group = new THREE.Group();
  readonly posts: Post[];
  readonly arrival: Arrival = newArrival();
  private road: TrailView;
  private town: THREE.Group;
  private townY: number;
  private townDeep: number;
  private veil: SandVeil = sandVeil();
  private folk: { v: RebelView; pos: Vec2 }[];
  private was: number | null = null;
  private told = false;
  /** Where the camera stands to see the whole skyline, and what it looks at. */
  private wide: { at: THREE.Vector3; look: THREE.Vector3 };
  private floor: (x: number, z: number) => number;

  constructor(
    ground: TrailGround,
    env: THREE.Texture | null,
    /** Half the square of sand round you that takes real shadows; 0 where a phone has none to spare. */
    private shade: number,
  ) {
    const T = REBEL_TOWN;
    this.floor = ground.floor;
    this.road = rebelTrail(ground, shade > 0);
    this.town = fromAfar(rebelTown(ground.floor));
    this.townY = this.town.position.y;
    this.townDeep = ground.sinks(T.x, T.z);
    this.folk = FOLK.map(({ kind, x, off, yaw, scale }) => {
      const v = buildRebel(kind, env);
      const pos = onTrail(x, off);
      v.group.position.set(pos[0], ground.floor(...pos), pos[1]);
      v.group.rotation.y = T.yaw + yaw;
      v.group.scale.setScalar(scale);
      v.group.visible = false;
      v.group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.castShadow = true;
        const m = o.material as THREE.Material;
        if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
      });
      return { v, pos };
    });
    this.group.add(
      this.road.group,
      this.town,
      this.veil.mesh,
      ...this.folk.map(({ v }) => v.group),
    );
    this.posts = [
      ...trailPosts(ground.floor),
      ...this.folk.map(({ pos }) => ({ x: pos[0], z: pos[1], r: 0.8, top: 1e4 })),
    ];
    const spot = (x: number, y: number, off: number) => {
      const [wx, wz] = inTown(T, x, swing(x) + off);
      return new THREE.Vector3(wx, ground.floor(wx, wz) + y, wz);
    };
    this.wide = { at: spot(TRAIL.wide - 2, 12, -7), look: spot(-110, 13, 16) };
  }

  /** You are at `pos`; `busy` while something is after you. */
  step(t: number, dt: number, pos: Vec2, y: number, busy: boolean): TrailEvent[] {
    const [x, z] = toPlan(pos);
    const along = this.was === null || dt <= 0 ? 0 : (x - this.was) / dt;
    this.was = x;
    const off = z - swing(x);
    const out: TrailEvent[] = stepArrival(
      this.arrival,
      { x, off, along, far: townFar(pos), busy },
      dt,
    );
    if (!this.told && townFar(pos) < -STOPS.bell.x) {
      this.told = true;
      out.push('near');
    }
    this.road.group.visible = Math.hypot(pos[0] - MIDDLE[0], pos[1] - MIDDLE[1]) < ROAD_NEAR;
    if (this.road.group.visible) this.road.update(t, pos);
    this.road.shadeNear(Math.round(pos[0]), y, Math.round(pos[1]), this.shade);
    for (const { v, pos: at } of this.folk) {
      v.group.visible = Math.hypot(pos[0] - at[0], pos[1] - at[1]) < FOLK_NEAR;
      if (v.group.visible) v.update(t, 0);
    }
    (this.town.userData.tick as (t: number) => void)(t);
    return out;
  }

  /** No new crabs come while you ride the last stretch, so nothing spoils the first look. */
  quiet(pos: Vec2): boolean {
    const [x, z] = toPlan(pos);
    return x > QUIET && Math.abs(z - swing(x)) < 60;
  }

  /** The evening where you are, once the camera stands where it will. */
  light(pos: Vec2, camera: THREE.PerspectiveCamera, { scene, sun, sky }: TrailLights) {
    const d = duskAt(townFar(pos));
    AIR.uDusk.value = d;
    sun.intensity = MARS_SUNLIGHT.power * (1 - 0.3 * d);
    sky.intensity = MARS_SUNLIGHT.fill * (1 - 0.35 * d);
    scene.environmentIntensity = 1 - 0.3 * d;
    // Far off the dunes lie down, and the town with them.
    const { x, z } = camera.position;
    const gone = THREE.MathUtils.smoothstep(townFar([x, z]), SINK[0], SINK[1]);
    this.town.position.y = this.townY - this.townDeep * gone;
    this.veil.cover(this.arrival.sand, camera.aspect);
  }

  /** Where the camera is while it draws back, from where it would be behind you; else null. */
  shot(you: Shot, aspect: number): Shot | null {
    const { pull, since } = this.arrival;
    if (pull <= 0) return null;
    const k = ease(pull);
    const at = you.at.clone().lerp(this.wide.at, k);
    at.y += 0.3 * Math.max(0, since) * k;
    at.y = Math.max(at.y, this.floor(at.x, at.z) + 1.4);
    // On the way out it looks down at you, so you never leave the picture.
    const dip = Math.sin(Math.PI * k);
    const look = you.look.clone().lerp(this.wide.look, k);
    look.y -= 16 * dip;
    // A narrow phone sees as wide a piece of the skyline as it can.
    const lens = Math.min(72, Math.max(40, (Math.atan(Math.tan(0.36) / aspect) * 360) / Math.PI));
    return { at, look, fov: mix(you.fov, lens, k) + 10 * dip };
  }

  dispose() {
    for (const { v } of this.folk) v.dispose();
    this.road.dispose();
    setMood(null);
  }
}
