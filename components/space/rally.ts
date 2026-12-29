/**
 * The Mars Rally in the space scene (docs/specs/drive-space.md, "Round 25: the Mars Rally"): the
 * ground and its flags, always there over Mars, the three cars waiting on the grid, and while you
 * race, everything the four of you throw up. The rules are lib/art/space-rally.ts.
 */

import * as THREE from 'three';
import { RALLY_TRACK } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { type Rally, yourRacer } from '@/lib/art/space-rally';
import { RALLY_CRYSTALS } from '@/lib/art/space-rally-crystals';
import type { FireSound } from '@/lib/art/space-rally-fire';
import { RALLY_HULLS, RALLY_LAND, RALLY_LIGHTS } from '@/lib/art/space-rally-ship';
import { rowsView } from './canyon-rows';
import { shipView } from './canyon-ship';
import { type CrystalField, crystalField } from './crystal-land';
import { type FansView, fansView } from './race-fans';
import { DUST, inCar, type Own, RacePack } from './race-pack';
import { CARS } from './rally-cars';
import { type RallyDust, rallyDust } from './rally-dust';
import { type FireView, fireView, mouthsCopper } from './rally-fire';
import { Dust } from './rally-fx';
import { AROUND, buttes, camps, lake, plain, stones } from './rally-land';
import { rallyLines } from './rally-lines';
import { type MinesView, minesView } from './rally-mines';
import { type WayView, wayView } from './rally-way';
import { type WorksView, worksView } from './rally-works';
import { later } from './slices';

/** Puffs of factory smoke in the air at most. */
export const SMOKE = 56;

export class RallyView {
  readonly group = new THREE.Group();
  private time = { value: 0 };
  /** The four of you, and what you throw up. */
  private pack: RacePack;
  private works: WorksView = worksView();
  private mines: MinesView;
  /** The gates, the lamps along the track and what the magma throws up. */
  private way: WayView;
  /** The fires that go off as you race past. */
  private fire: FireView;
  /** The rows of orange lamps, the dust and the last lap's storm. */
  private rows = rowsView(RALLY_LAND, RALLY_LIGHTS);
  private dust: RallyDust;
  /** Who came to the start (race-fans.ts); the scene moves them. */
  fans: FansView | null = null;
  /** What you hear of the fires this step. */
  heard: FireSound[] = [];
  /** The copper crystals, a field for each colony, so far ones are drawn the light way. */
  private crystals: CrystalField[] = RALLY_CRYSTALS.map((c) => {
    const f = crystalField(c.spots, { air: true });
    f.group.position.y = MARS_GROUND;
    return f;
  });
  /** The factories' smoke, always in the air. */
  private smoke = new Dust(SMOKE, 'smoke');
  private smokeOwed = 0;

  constructor(phone = false) {
    this.pack = new RacePack(
      RALLY_TRACK,
      new Map(CARS.map((id) => [id, inCar(id)])),
      phone ? DUST.phone : DUST.desk,
    );
    this.way = wayView(phone);
    this.fire = fireView(phone);
    this.group.userData.rally = true;
    for (const make of [
      plain,
      () => buttes(phone ? AROUND.phone : AROUND.desk),
      () => stones(phone ? 380 : 620),
      lake,
      () => camps(this.time),
      mouthsCopper,
      () => rallyLines(this.time),
      () => shipView(RALLY_HULLS),
    ])
      later(() => this.group.add(make()));
    later(() => {
      this.fans = fansView(RALLY_TRACK, phone);
      this.group.add(this.fans.group);
    });
    this.mines = minesView(this.time);
    this.group.add(this.way.group, this.fire.group, this.works.group, this.smoke.points);
    this.dust = rallyDust(phone);
    this.group.add(this.mines.group, this.rows.group, this.dust.group);
    this.group.add(...this.crystals.map((c) => c.group));
    this.group.add(this.pack.group);
  }

  /** `tall` is the picture's height in pixels, for the size of the puffs. */
  update(
    rally: Rally | null,
    t: number,
    dt: number,
    tall: number,
    camera?: THREE.Camera,
    own?: Own,
  ) {
    this.time.value = t;
    this.works.update(t);
    this.mines.update(t);
    this.way.update(rally && rally.phase === 'race' ? yourRacer(rally).next : -1);
    this.heard = this.fire.update(rally, t, dt);
    this.rows.update(rally);
    this.dust.update(rally ? yourRacer(rally) : null, dt);
    if (camera) for (const c of this.crystals) c.update(t, camera);
    this.breathe(dt, tall);
    this.pack.update(rally, t, dt, tall, own);
  }

  /** What goes off at the start this step (race-launch.ts). */
  get launched() {
    return this.pack.launch.heard;
  }

  /** The stacks smoke: one slow puff after another from each. */
  private breathe(dt: number, tall: number) {
    this.smokeOwed += dt * 0.9 * this.works.stacks.length;
    while (this.smokeOwed >= 1) {
      this.smokeOwed--;
      const from = this.works.stacks[Math.floor(Math.random() * this.works.stacks.length)];
      this.smoke.puff(from, new THREE.Vector3(-4, 9 + Math.random() * 3, 1.5), 15, 9);
    }
    this.smoke.update(dt, tall);
  }
}
