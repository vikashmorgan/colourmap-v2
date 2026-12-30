/**
 * In the bikers' shop with the mechanic (docs/specs/drive-story-rebels.md). The room is ./shop-room.ts,
 * the talk lib/art/rebel-shop.ts: he grinds, he grieves over your bike, listens to it, and builds it.
 */

import * as THREE from 'three';
import { CHROME } from '@/components/biker-bar/games';
import { Sparks, Streaks } from '@/components/blade/light';
import { Kit, skin } from '@/components/lake/kit';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { yourBody } from '@/components/mothership/your-robot';
import { type BikeView, PARKED, TALL } from '@/components/ride/bike-kit';
import { buildHoverBike } from '@/components/ride/hover-bike';
import { later } from '@/components/space/slices';
import { SIZE } from '@/lib/art/biker-bar';
import {
  chooseTune,
  leaveShop,
  newShop,
  SHOP,
  type ShopEvent,
  TUNED,
  type Tune,
} from '@/lib/art/rebel-shop';
import {
  CROSSED,
  grieves,
  LAZY,
  laughs,
  listens,
  points,
  type Stance,
  speaks,
  stance,
  strides,
  wipes,
  works,
} from '@/lib/art/stance';
import type { Beat } from '@/lib/art/talk';
import { Actor } from './actor';
import { MECHANIC } from './overall';
import { BENCH, type BikerShop, bikerShop, HUNG, LIFT, wrench } from './shop-room';
import { type StageOpts, StageScene, type View } from './stage';

type XZ = [number, number];
const PI = Math.PI;
const ease = (u: number) => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};
/** Where he grinds, where he talks with you, and where he is behind the bike. */
const AT_BENCH: XZ = [BENCH.x - 0.45, BENCH.z + 0.7];
const HIS: XZ = [-0.75, 0.05];
const BEHIND: XZ = [0.15, -1.98];
const AT_BIKE: XZ = [0.2, -0.28];
const YOURS: XZ = [0.95, 0.35];
const ASIDE: XZ = [2.5, 0.1];
const facing = (a: XZ, b: XZ) => Math.atan2(b[0] - a[0], b[1] - a[1]);
/** Your way in through the door, and his from the bench round the nose of the bike. */
const WAYS = {
  you: { from: [-6.4, 1.5], by: [-1.6, 1.9], to: YOURS, time: 4.8 },
  him: { from: AT_BENCH, by: [-2.7, -0.9], to: HIS, time: 2.6 },
} as const;
type Way = (typeof WAYS)[keyof typeof WAYS];
const along = ({ from, by, to }: Way, k: number): XZ => {
  const at = (i: 0 | 1) => (1 - k) ** 2 * from[i] + 2 * k * (1 - k) * by[i] + k * k * to[i];
  return [at(0), at(1)];
};

const VIEWS: Record<string, View> = {
  enter: (s, tall) => ({
    at: [3.1 - 0.12 * s, 1.75, 2.9 - 0.1 * s],
    look: [-0.9 + 0.1 * s, 1.15, -0.5],
    fov: tall ? 74 : 54,
  }),
  bench: (s, tall) => ({
    at: [0.05 - 0.05 * s, 1.55, -1.75],
    look: [BENCH.x - 0.35, 1.42, BENCH.z + 0.5],
    fov: tall ? 66 : 48,
  }),
  listen: (s, tall) => ({
    at: [-1.35 + 0.08 * s, 1.3, 0.75],
    look: [0.15, 1.1, -0.65],
    fov: tall ? 62 : 45,
  }),
  work: (s, tall) => ({
    at: [-1.9 + 0.42 * s, 1.05 + 0.06 * s, 1.15 + 0.06 * s],
    look: [0.25, 1.08, -1.25],
    fov: tall ? 72 : 50,
  }),
  over: (s, tall) => ({
    at: [2.5, 1.7, 2.3 + 0.02 * s],
    look: [0, 1.1, -0.6],
    fov: tall ? 70 : 50,
  }),
};

export interface ShopStatus {
  tune: Tune;
}

export class ShopScene extends StageScene<ShopStatus> {
  onTale: (e: ShopEvent | { type: 'cough' | 'grind' }) => void = () => {};
  readonly run = newShop();
  protected views = VIEWS;
  private shop: BikerShop | null = null;
  private bikes = new Map<Tune | 'old', BikeView>();
  private hung: BikeView | null = null;
  private streaks = new Streaks(240);
  private sparks = new Sparks(240);
  private due = 0;
  private coughs = 0;
  /** How far he is on his way to you (s), once he has seen the bike. */
  private came = -1;

  constructor(canvas: HTMLCanvasElement, opts: StageOpts = {}) {
    super(
      canvas,
      { size: SIZE, eye: [0.6, 1.6, 0.6], far: 420, exposure: 1.2, dark: '#120805' },
      opts,
    );
    this.scene.add(this.streaks.mesh);
    this.begin(SHOP);
  }

  protected build() {
    const few = this.phone;
    const fine = !few;
    later(() => {
      this.shop = bikerShop({ fine, few, size: SIZE });
      this.shop.dress(this.env);
      this.scene.add(this.shop.group);
    });
    const bike = (key: Tune | 'old') =>
      later(() => {
        const b = buildHoverBike(this.env, fine, 'vintage', key === 'old' ? undefined : TUNED[key]);
        b.group.scale.setScalar(1 / TALL);
        b.group.position.set(LIFT.at[0] - 0.25, LIFT.high - 0.12, LIFT.at[1]);
        b.group.rotation.y = -PI / 2;
        b.group.visible = key === 'old';
        shade(b.group);
        this.bikes.set(key, b);
        this.inside.add(b.group);
      });
    bike('old');
    bike('fast');
    bike('steady');
    later(() => {
      const b = buildHoverBike(this.env, false, 'chopper');
      b.group.scale.setScalar(1 / TALL);
      b.group.position.set(...HUNG.at);
      b.group.rotation.set(0.12, HUNG.yaw, 0.06);
      shade(b.group);
      this.hung = b;
      this.inside.add(b.group);
    });
    later(() =>
      this.add(
        'you',
        new Actor(
          yourBody(this.env, fine),
          { at: YOURS, yaw: facing(YOURS, HIS) },
          undefined,
          true,
        ),
      ),
    );
    later(() => {
      const him = new Actor(
        rebelRobot('plain', this.env, MECHANIC, fine),
        { at: AT_BENCH, yaw: PI },
        undefined,
        true,
      );
      this.add('mechanic', him);
      const k = new Kit(fine);
      wrench(k, 0, 0, 0, 0.26, CHROME);
      const tool = new THREE.Mesh(k.done(), skin(this.env, fine));
      tool.position.set(0, -0.1, 0.05);
      tool.rotation.x = PI / 2;
      him.fist.add(tool);
    });
  }

  answer(id: string) {
    for (const e of chooseTune(this.run, id)) this.onTale(e);
    super.answer(id);
  }
  protected onBeat(beat: Beat | null) {
    this.due = this.coughs = 0;
    if (beat?.id === 'hurt') this.came = 0;
    if (beat) return;
    this.talk = null;
    for (const e of leaveShop(this.run)) this.onTale(e);
  }

  protected act(dt: number) {
    const beat = this.talk?.beat ?? null;
    const s = this.talk?.s ?? 0;
    const grinds = beat ? ['enter', 'touch', 'work'].includes(beat.id) : false;
    if (this.came >= 0) this.came += dt;
    this.yours(beat, s, dt);
    this.him(beat, s, dt);
    this.showBikes(beat, s);
    this.grind(grinds, dt);
    this.streaks.clear();
    this.sparks.draw(dt, this.streaks);
    this.streaks.flush();
    this.shop?.update(this.clock, grinds && this.bright(s) ? 1 : 0);
  }
  /** He grinds, looks at it, and grinds on. */
  private bright = (s: number) => (s * 0.62) % 1 < 0.66;

  private stand(a: Actor, at: XZ, yaw: number) {
    a.group.position.set(at[0], 0, at[1]);
    a.group.rotation.y = yaw;
  }
  /** One step of a way; true while it lasts. */
  private walk(a: Actor, way: Way, s: number, end: number, off: number): boolean {
    const k = ease(s / way.time);
    const [p, q] = [along(way, k), along(way, Math.min(1, k + 0.02))];
    if (k > 0.99) {
      this.stand(a, way.to, end);
      return false;
    }
    const yaw = facing(p, q);
    const turn = ease((k - 0.8) / 0.2);
    this.stand(a, p, yaw + turn * Math.atan2(Math.sin(end - yaw), Math.cos(end - yaw)));
    a.lay(strides(this.clock, Math.min(1, s * 3) * ease((way.time - s) / 0.7), off));
    return true;
  }
  private yours(beat: Beat | null, s: number, dt: number) {
    const a = this.who('you');
    if (beat?.id === 'enter' && this.walk(a, WAYS.you, s, facing(YOURS, HIS), 0)) return;
    const t = this.clock;
    // While he builds you stand back, by the shelf.
    const at = beat?.id === 'work' ? ASIDE : YOURS;
    this.stand(a, at, facing(at, at === ASIDE ? LIFT.at : HIS));
    a.toward(
      beat?.id === 'listen' || beat?.id === 'work'
        ? LAZY
        : stance({ look: [0, 0.07 * Math.sin(t * 0.7), 0] }),
      dt,
    );
  }
  private him(beat: Beat | null, s: number, dt: number) {
    const a = this.who('mechanic');
    const t = this.clock;
    if (this.came < 0) {
      this.stand(a, AT_BENCH, PI);
      a.toward(works(t), dt);
      return;
    }
    if (this.walk(a, WAYS.him, this.came, facing(HIS, YOURS), 0.5)) {
      // He sees it on the way, and his hands go up.
      const [walks, sorry] = [a.now, grieves(t)];
      if (this.came > 0.9) a.lay({ ...walks, hands: sorry.hands, elbows: sorry.elbows });
      return;
    }
    if (beat?.id === 'listen') this.stand(a, AT_BIKE, PI - 0.25);
    if (beat?.id === 'work') this.stand(a, BEHIND, 0.12 * Math.sin(t * 0.8));
    const does: Record<string, (t: number) => Stance> = {
      grieves,
      listens,
      points,
      works,
      wipes,
      laughs,
    };
    const act = does[beat?.gesture ?? ''];
    a.toward(act ? act(t) : beat?.who ? speaks(t, 4) : CROSSED, dt, s < 0.05 ? 60 : 8);
  }

  private showBikes(beat: Beat | null, s: number) {
    const t = this.clock;
    const order = SHOP.findIndex((b) => b.id === beat?.id);
    const built = !beat || order > SHOP.findIndex((b) => b.id === 'work');
    const shown = built || (beat?.id === 'work' && s > 3.4) ? this.run.tune : 'old';
    // It coughs three times while he listens; once built it breathes evenly.
    let burn = built ? 0.3 : 0.04;
    if (beat?.id === 'listen') {
      const cough = [0.9, 1.7, 2.9].filter((c) => s > c);
      if (cough.length > this.coughs) {
        this.coughs = cough.length;
        this.onTale({ type: 'cough' });
      }
      const since = s - (cough.at(-1) ?? -9);
      burn = 0.06 + 0.75 * Math.exp(-since * 5);
    }
    for (const [key, b] of this.bikes) {
      b.group.visible = key === shown;
      if (key !== shown) continue;
      b.update({ ...PARKED, t, burn });
      const shake = beat?.id === 'listen' ? burn - 0.06 : 0;
      b.group.position.y = LIFT.high - 0.12 + 0.012 * shake * Math.sin(t * 70);
    }
    this.hung?.update({ ...PARKED, t: 0, burn: 0 });
  }
  private grind(on: boolean, dt: number) {
    const s = this.talk?.s ?? 0;
    if (!on || !this.bright(s) || dt <= 0) return;
    this.due -= dt;
    if (this.due > 0) return;
    this.due = 0.035;
    const at = this.who('mechanic').fist.getWorldPosition(new THREE.Vector3());
    const work = this.talk?.beat?.id === 'work';
    at.y -= 0.1;
    this.sparks.burst(at, 5, 6, new THREE.Vector3(work ? -0.7 : 0.9, 0.35, work ? 0.7 : 0.5));
    if (s < 0.1) this.onTale({ type: 'grind' });
  }

  protected watch() {
    return { view: VIEWS.over, s: 0 };
  }
  protected extra(): ShopStatus {
    return { tune: this.run.tune };
  }
  dispose() {
    for (const b of this.bikes.values()) b.dispose();
    this.hung?.dispose();
    super.dispose();
  }
}

function shade(g: THREE.Object3D) {
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && !(o.material as THREE.Material).transparent)
      o.castShadow = o.receiveShadow = true;
  });
}
