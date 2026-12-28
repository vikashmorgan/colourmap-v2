/**
 * The Canyon Race in the space scene (docs/specs/drive-canyon-race.md): the whole canyon behind the
 * capsule wall, always there over Mars, the three riders waiting on the grid, and while you race,
 * what the four of you throw up. The rules are lib/art/space-rally.ts on `CANYON_TRACK`.
 */

import * as THREE from 'three';
import { CANYON_TRACK } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { canyonHalf, hallAt, inCave, onCanyon, SCREE, wallHigh } from '@/lib/art/space-canyon-land';
import { type Rally, yourRacer } from '@/lib/art/space-rally';
import { capsulesView } from './canyon-capsules';
import { CanyonCast } from './canyon-cast';
import { crowd } from './canyon-crowd';
import { type DeepView, deepView } from './canyon-deep';
import { framesView } from './canyon-frames';
import { caveGlow } from './canyon-glow';
import { hulksView } from './canyon-hulks';
import { canyonRock, MIRROR } from './canyon-land';
import { linesView } from './canyon-lines';
import { type MineView, mineView } from './canyon-mine';
import { onBike } from './canyon-riders';
import { townView } from './canyon-town';
import { wreckView } from './canyon-wreck';
import { AIR } from './mars-air';
import { DUST, RacePack } from './race-pack';
import { later } from './slices';

const smooth = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** How much a place is down in the canyon (1) rather than out over the desert (0), and how deep it is
 * in the cave (m, negative outside). */
export function downIn(p: THREE.Vector3): { canyon: number; cave: number } {
  const { s, off } = onCanyon(p.x, p.z);
  const high = p.y - MARS_GROUND;
  const wall = wallHigh(s, off > 0 ? 1 : -1);
  const side = smooth(canyonHalf(s) + SCREE + 90, canyonHalf(s) + SCREE, Math.abs(off));
  return { canyon: side * smooth(wall * 1.9, wall * 0.9, high), cave: inCave(s) };
}

export class CanyonView {
  readonly group = new THREE.Group();
  /** 0..1: how deep in the cave the camera is, for the scene's own lights. */
  dark = 0;
  private mine: MineView | null = null;
  private deep: DeepView | null = null;
  private pack: RacePack | null = null;
  private cast: CanyonCast | null = null;
  private you = new THREE.Vector3();
  private mirrors: THREE.Object3D[] = [];

  constructor(env: THREE.Texture | null = null, phone = false) {
    this.group.userData.canyon = true;
    const lot = (build: () => THREE.Object3D) =>
      later(() => {
        this.group.add(build());
      });
    lot(() => canyonRock(phone));
    lot(() => caveGlow(phone));
    lot(() => {
      this.mine = mineView();
      return this.mine.group;
    });
    lot(() => {
      this.deep = deepView();
      return this.deep.group;
    });
    lot(framesView);
    lot(wreckView);
    lot(hulksView);
    lot(linesView);
    lot(townView);
    lot(capsulesView);
    lot(crowd);
    lot(() => {
      this.cast = new CanyonCast(env, phone);
      return this.cast.group;
    });
    lot(() => {
      const riders = (['seven', 'marrow', 'latch'] as const).map(
        (id) => [id, onBike(id, env, !phone)] as const,
      );
      this.pack = new RacePack(CANYON_TRACK, new Map(riders), phone ? DUST.phone : DUST.desk);
      return this.pack.group;
    });
    later(() =>
      this.group.traverse((o) => {
        if (o.userData.mirror) this.mirrors.push(o);
      }),
    );
  }

  /** `rally` is the race you are in when it is this one. */
  update(rally: Rally | null, t: number, dt: number, tall: number, camera: THREE.Camera) {
    const { canyon, cave } = downIn(camera.position);
    AIR.uCanyon.value = canyon * (1 - 0.5 * smooth(0, 160, cave));
    const { s } = onCanyon(camera.position.x, camera.position.z);
    this.dark = canyon * smooth(-20, 90, cave);
    AIR.uMine.value = canyon * smooth(0, 110, cave) * (1 - hallAt(s));
    // The still water's other side: only where there is water before you.
    for (const m of this.mirrors)
      m.visible = canyon > 0.3 && s > MIRROR.from - 170 && s < MIRROR.to - 45;
    this.mine?.update(rally && rally.phase === 'race' ? yourRacer(rally).next : -1);
    if (this.dark > 0) this.deep?.update(t);
    this.pack?.update(rally, t, dt, tall);
    if (rally) this.you.set(...yourRacer(rally).pos);
    else this.you.copy(camera.position);
    this.cast?.update(t, camera.position, this.you);
  }
}
