/**
 * A hover bike in the Mars Rally (docs/specs/drive-bike.md, "In the Mars Rally"): the same bike with
 * your robot on it, where your ship would be. The race's own rules drive it.
 */

import * as THREE from 'three';
import { yourCape } from '@/components/mothership/your-robot';
import { type BikeBeam, bikeBeam } from '@/components/ride/bike-beam';
import type { BikeView } from '@/components/ride/bike-kit';
import { racerBody } from '@/components/riders/cast';
import { buildMount } from '@/components/riders/machines';
import { hangs, type Lean, needs, stepLean, upright } from '@/lib/art/bike-lean';
import { type BikeCoat, type BikeId, bikeOf } from '@/lib/art/bikes';
import { coatFor, goesLike, type RacerId, racerOf } from '@/lib/art/racers';
import { tumbled } from '@/lib/art/ride-flow';
import { RACERS, type Racer } from '@/lib/art/space-rally';
import { inAir } from './mars-air';
import type { Plume } from './race-launch';

/** How far its underside is over the sand, against the ship's own height there (m). */
const OVER = 0.6;
/** How much more of the sky its paint throws back than on the dunes. */
const BACKLIT = 2.4;
/** Metres a second at which its rider lies lowest. */
const FAST = 130;
/** How hard a curve the wheel right over asks for (radians a second). */
const STEERS = 0.3;

/** What a tumble turns round: the middle of bike and rider (m). */
const MIDDLE = new THREE.Vector3(0, 1.1, 0);

/** The mouths furthest back that blow backward: the two of a pair, or the one. */
function rearOf(jets: BikeView['jets']): Omit<Plume, 'group'> {
  const back = jets.filter((j) => !j.way || j.way.z < -0.8 * j.way.length());
  const own = back.length ? back : jets;
  const last = Math.min(...own.map((j) => j.at.z));
  const rear = own.filter((j) => j.at.z < last + 0.5);
  const at = rear.reduce((sum, j) => sum.add(j.at), new THREE.Vector3()).divideScalar(rear.length);
  return { at, spread: Math.max(...rear.map((j) => Math.abs(j.at.x - at.x))), size: 1 };
}

/** Yours wears what you painted it; nobody else's does. */
function paintOf(id: BikeId | 'own', who: RacerId, yours: boolean): BikeCoat {
  const own = racerOf(who).own?.coat;
  return own && (id === 'own' || !yours) ? own : coatFor(who, id as BikeId);
}

export class RallyBike {
  readonly group = new THREE.Group();
  readonly coat: BikeCoat;
  /** Where the fire of its engine leaves it (race-launch.ts). */
  readonly plume: Plume;
  /** How hard its engine is driven beyond the flame of the race: on the grid, and at the go. */
  rev = 0;
  /** Which racer you are on it; null when it is not yours. */
  private as: RacerId | null;
  private view: BikeView;
  /** Only yours: each is two more lights for everything on Mars to reckon with. */
  private beam: BikeBeam | null;
  private cape: ReturnType<typeof yourCape>;
  private burn = 0;
  private boost = 0;
  private lean: Lean = upright();
  private readonly flick: number;
  private over = new THREE.Vector3();

  constructor(
    /** A bike, or 'own': the machine that racer came with. */
    readonly id: BikeId | 'own',
    env: THREE.Texture | null,
    fine: boolean,
    /** Who races on it. */
    who: RacerId = 'you',
    /** Whether that is you. */
    yours = true,
  ) {
    this.as = yours ? who : null;
    this.flick = bikeOf(goesLike(who, id)).feel.flick;
    this.coat = paintOf(id, who, yours);
    this.view = buildMount(who, id, env, fine, this.coat);
    this.plume = { group: this.group, ...rearOf(this.view.jets) };
    this.beam = yours ? bikeBeam(this.view) : null;
    // The others are never as near as you, and six of them made fine would hold up the start.
    const body = racerBody(who, env, fine && yours);
    this.view.seat(body);
    this.view.update({ t: 0, burn: 0, boost: 0, steer: 0, lean: 0.3, roll: 0, bank: 0, look: 0 });
    this.cape = who === 'you' ? yourCape(body, env, fine) : null;
    this.group.add(this.view.group);
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      if (!(m instanceof THREE.MeshStandardMaterial) || m.transparent || m.userData.air) return;
      inAir(m, { ownSand: true });
      // You mostly look at its back, against the low sun.
      m.envMapIntensity *= BACKLIT;
    });
    this.group.visible = false;
  }

  /** Whether this is still that racer on that bike, in the paint and parts you gave it. */
  is(id: BikeId | 'own', as: RacerId = 'you') {
    if (this.id !== id || this.as !== as) return false;
    return JSON.stringify(this.coat) === JSON.stringify(paintOf(id, as, true));
  }

  /** `c` null puts it away. `turn` is the wheel, + to the right; `inside` when you look from its seat. */
  update(c: Racer | null, t: number, dt: number, turn: number, inside: boolean) {
    this.group.visible = !!c && !inside;
    if (!c || inside) return;
    const soft = 1 - Math.exp(-7 * dt);
    const pace = Math.min(1.2, c.speed / FAST);
    this.burn += (0.15 + 0.7 * Math.min(1, pace) - this.burn) * soft;
    this.boost += (Math.max(c.flame ? 1 : 0, this.rev) - this.boost) * soft;
    // Your robot goes over with the wheel; the bike with the race's own lean, which comes after.
    stepLean(this.lean, needs(c.speed, -turn * STEERS), -c.roll, dt, this.flick);
    this.lean.bike = -c.roll;
    this.group.position.set(...c.pos);
    // Leaning, its lower jet stays off the sand.
    this.group.position.y += OVER - RACERS[c.id].ride + Math.abs(Math.sin(c.roll)) * 0.62;
    // Crouched it sits low on its jets; a tumble off a wall turns it all the way round its own middle.
    const low = c.flow.crouch;
    this.group.position.y -= 0.35 * low;
    const [p, r] = tumbled(c.flow.tumble);
    this.group.rotation.set(-c.pitch - p, c.yaw, c.roll + r, 'YXZ');
    if (p || r)
      this.group.position.add(
        MIDDLE.clone().sub(this.over.copy(MIDDLE).applyEuler(this.group.rotation)),
      );
    this.view.update({
      t,
      burn: this.burn,
      boost: this.boost,
      steer: -turn,
      lean: 0.24 + 0.16 * pace + 0.12 * this.boost + 0.3 * low,
      roll: -c.roll,
      bank: hangs(this.lean),
      look: -turn * 0.3,
    });
    this.beam?.update(this.burn + 0.5 * this.boost);
    this.cape?.(dt, (_x, z) => (z < -0.7 ? 1.18 : 0.52));
  }

  dispose() {
    this.view.dispose();
  }
}
