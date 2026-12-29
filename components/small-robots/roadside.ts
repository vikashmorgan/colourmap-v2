/**
 * The little ones on a road, drawn (docs/specs/drive-small-robots.md). For any road: give it the places
 * where they play. There is one band, which is wherever you are nearest to.
 *
 *   const band = new RoadBand(spots, env, { floor, hold, fine });
 *   scene.add(band.group);
 *   band.step(pos, dt);
 */

import * as THREE from 'three';
import { letGo } from '@/components/dali/solids';
import { join } from '@/components/pirates/paint';
import { bar, cog, hang, ring, type Site, turned } from '@/components/robots/kit';
import { gaitOf } from '@/lib/art/small-gaits';
import {
  newPlay,
  type Play,
  type RoadSpot,
  stepPlay,
  THINGS,
  type Thing,
} from '@/lib/art/small-play';
import { DEFAULT_SMALL, SMALL_ROBOTS, type SmallBuild } from '@/lib/art/small-robots';
import { type Ground, stand } from './helper';
import { smallSite } from './paint';
import { type SmallView, smallRobot } from './robot';
import { V } from './shapes';

/** Who plays there; the first two on a phone. */
const BAND = ['clink', 'dibs', 'nib'];
/** From farther off than this nobody sees them, and they may be somewhere else (m, at their own
 * size). */
export const SEEN = 110;

/** Nobody comes faster than this; who is put somewhere else did not ride there (m/s). */
const FAST = 90;

/** What lies about, its middle at 0 and its foot on the ground. */
const MAKE: Record<Thing['kind'], (s: Site) => void> = {
  wheel(s) {
    ring(s, s.g, 0.13, 0.032, 0, s.p.pad('#2e2622')).rotation.y = Math.PI / 2;
    for (const a of [0, Math.PI / 2]) {
      const spoke = hang(s.g, V(0, 0, 0), V(0, Math.cos(a), Math.sin(a)));
      bar(s, spoke, 0.011, -0.13, 0.13, s.p.worn(s.t.trim));
    }
  },
  can(s) {
    const o = hang(s.g, V(0, -0.1, 0), V(0, 1, 0));
    turned(
      s,
      o,
      [
        [0, 0],
        [0.075, 0],
        [0.08, 0.01],
        [0.072, 0.02],
        [0.072, 0.18],
        [0.08, 0.19],
        [0.068, 0.2],
        [0.062, 0.03],
        [0, 0.03],
      ],
      s.p.worn('#8a3a26', true),
    );
  },
  cog(s) {
    cog(s, s.g, 0.12, 12, 0.045, s.p.worn(s.t.trim));
  },
  pipe(s) {
    const o = hang(s.g, V(0, 0, 0), V(1, 0, 0));
    bar(s, o, 0.03, -0.2, 0.2, s.p.worn('#6d5a3e'));
    for (const x of [-0.19, 0.19]) bar(s, o, 0.043, x - 0.02, x + 0.02, s.p.worn(s.t.trim));
  },
  ball(s) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), s.p.worn('#c79a2e', true));
    s.g.add(m);
    ring(s, s.g, 0.12, 0.009, 0, s.p.worn(s.t.dark));
  },
};
/** How high the middle of each is when it lies there (m). */
const REST: Record<Thing['kind'], number> = {
  wheel: 0.16,
  can: 0.1,
  cog: 0.13,
  pipe: 0.045,
  ball: 0.12,
};

export class RoadBand {
  readonly group = new THREE.Group();
  play: Play | null = null;
  /** In their own metres, as all of the play is. */
  readonly spots: RoadSpot[];
  private kids: SmallView[];
  private builds: SmallBuild[];
  private things: Record<Thing['kind'], THREE.Group>;
  private fresh = true;
  private was: [number, number] | null = null;
  private speed = 0;

  constructor(
    spots: readonly RoadSpot[],
    env: THREE.Texture | null,
    private at: {
      floor: Ground['floor'];
      hold?(to: [number, number]): [number, number];
      fine?: boolean;
      rand?: () => number;
      /** How big they are, against a metre: everything they do grows with them. */
      scale?: number;
    },
  ) {
    const k = at.scale ?? 1;
    this.spots = spots.map(({ at: [x, z], yaw, flee }) => ({
      at: [x / k, z / k],
      yaw,
      flee: flee && { side: flee.side, off: flee.off / k },
    }));
    this.builds = BAND.slice(0, at.fine ? 3 : 2).map(
      (id) => SMALL_ROBOTS.find((r) => r.id === id)?.build ?? DEFAULT_SMALL,
    );
    // They are gone before you are close.
    this.kids = this.builds.map((b) => smallRobot(b, env, false));
    const site = smallSite({ ...DEFAULT_SMALL, wear: 'worn' }, env, false);
    const made = THINGS.map((kind) => {
      const g = new THREE.Group();
      MAKE[kind]({ ...site, g });
      return [kind, join(g)] as const;
    });
    this.things = Object.fromEntries(made) as Record<Thing['kind'], THREE.Group>;
    this.group.add(...this.kids.map((v) => v.group), ...made.map(([, g]) => g));
    for (const o of this.group.children) o.scale.setScalar(k);
    this.group.visible = false;
  }

  /** `at`: whoever comes along the road. */
  step(at: readonly [number, number], dt: number) {
    const { rand = Math.random, floor, hold, scale = 1 } = this.at;
    const pos: [number, number] = [at[0] / scale, at[1] / scale];
    const was = this.was ?? pos;
    const now = dt > 0 ? Math.min(FAST, Math.hypot(pos[0] - was[0], pos[1] - was[1]) / dt) : 0;
    this.speed += (now - this.speed) * Math.min(1, dt * 6);
    this.was = pos;
    const you = { pos, speed: this.speed };
    const away = ({ at }: RoadSpot) => Math.hypot(at[0] - you.pos[0], at[1] - you.pos[1]);
    if (!this.play || away(this.play.spot) > SEEN) {
      const next = this.spots.reduce((a, b) => (away(b) < away(a) ? b : a));
      this.group.visible = away(next) < SEEN;
      if (!this.group.visible) {
        this.play = null;
        return;
      }
      this.play = newPlay(
        next,
        this.builds.map((b) => gaitOf(b.walk)),
        rand,
      );
      this.fresh = true;
    }
    const { play } = this;
    const stop =
      hold &&
      ((to: [number, number]): [number, number] => {
        const [x, z] = hold([to[0] * scale, to[1] * scale]);
        return [x / scale, z / scale];
      });
    stepPlay(play, you, dt, rand, stop);
    play.kids.forEach((k, i) => {
      stand(this.kids[i], k.pal, floor, dt, { scale, fresh: this.fresh });
    });
    this.fresh = false;
    for (const t of play.things) {
      const g = this.things[t.kind];
      const [x, z] = [t.pos[0] * scale, t.pos[1] * scale];
      const low = floor(x, z) + REST[t.kind] * scale;
      if (t.by === null) g.position.set(x, low, z);
      else {
        // Between its hands, a little before them.
        const { group, pieces } = this.kids[t.by];
        const [a, b] = pieces.arms.map((arm) => arm[2].position);
        g.position.addVectors(a, b).multiplyScalar(0.5);
        g.position.z += 0.1;
        group.updateMatrix();
        g.position.applyMatrix4(group.matrix);
        g.position.y = Math.max(g.position.y, low);
      }
      g.position.y += t.up * scale;
      g.rotation.set(t.up > 0 ? t.spin : 0, t.spin, 0);
    }
  }

  dispose() {
    for (const v of this.kids) v.dispose();
    for (const g of Object.values(this.things)) letGo(g);
  }
}
