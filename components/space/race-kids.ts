/**
 * The little robots with the flags, before the riders at the start of a race on Mars
 * (docs/specs/drive-race-start.md): small tin robots (components/small-robots/robot.ts) who run in for the
 * count, wave, and run for their lives at the last light. Where and when: lib/art/space-race-kids.ts.
 */

import * as THREE from 'three';
import { oneSkin } from '@/components/small-robots/one-skin';
import { type SmallView, smallRobot } from '@/components/small-robots/robot';
import type { RaceTrack } from '@/lib/art/race-track';
import { gaitOf, nextPhase, type P3 } from '@/lib/art/small-gaits';
import { DEFAULT_SMALL, SMALL_ROBOTS } from '@/lib/art/small-robots';
import { GROUNDS } from '@/lib/art/space-race-fans';
import { doingNow, KID_SIZE, kidsAt, kidTo, RUN } from '@/lib/art/space-race-kids';
import type { Rally } from '@/lib/art/space-rally';
import { inAir } from './mars-air';
import { type Flying, flagsView } from './race-flags';
import { later } from './slices';

/** Farther from them than this nobody makes them out (m). */
const SEEN = 420;
/** A racer this near makes them jump aside (m). */
const SCARE = 10;
/** Both hands on the pole, before the chest: left, right (their own metres). */
const HANDS: [P3, P3] = [
  [0.03, 0.66, 0.2],
  [-0.03, 0.54, 0.19],
];
const STROLL = 7;

type Place = (along: number, left: number) => { at: [number, number, number]; yaw: number };

export interface KidsView {
  group: THREE.Group;
  /** Where each stands now, over the desert floor. */
  readonly at: [number, number, number][];
  update(now: {
    rally: Rally | null;
    film: boolean;
    clear: boolean;
    /** Everybody goes back to the edges. */
    back: boolean;
    dt: number;
    eye: THREE.Vector3;
  }): void;
}

export function kidsView(track: RaceTrack, place: Place, phone = false): KidsView {
  const group = new THREE.Group();
  group.name = 'flag robots';
  const list = kidsAt(phone);
  const kids = list.map((kid, i) => ({
    kid,
    gait: gaitOf(kid.walk),
    view: null as SmallView | null,
    at: kidTo(track.id, kid, i, list.length, 'wait', 0),
    yaw: 0,
    phase: kid.beat,
    speed: 0,
    dodge: 0,
    flying: {
      at: new THREE.Vector3(),
      yaw: 0,
      flag: kid.flag,
      wild: 0.6,
      beat: kid.beat,
    } as Flying,
  }));
  const at = kids.map(() => [0, 0, 0] as [number, number, number]);
  for (const k of kids)
    later(() => {
      const build = SMALL_ROBOTS.find((r) => r.id === k.kid.id)?.build ?? DEFAULT_SMALL;
      const view = oneSkin(
        smallRobot({ ...build, walk: k.gait.id as typeof build.walk }, null, false),
      );
      view.group.scale.setScalar(KID_SIZE);
      view.group.traverse((o) => {
        const m = o instanceof THREE.Mesh ? o.material : null;
        if (m instanceof THREE.MeshStandardMaterial) inAir(m, { ownSand: true });
      });
      k.view = view;
      group.add(view.group);
    });
  const flags = flagsView(kids.map((k) => k.flying));
  group.add(flags.mesh);

  let race: Rally | null = null;
  let t = 0;
  const { close } = GROUNDS[track.id];
  const middle = new THREE.Vector3();

  return {
    group,
    at,
    update({ rally, film, clear, back, dt, eye }) {
      t += dt;
      const racing = !!rally && rally.phase !== 'grid';
      const doing = rally
        ? doingNow(track.id, { film, clear, count: rally.count, racing, back })
        : 'wait';
      if (rally !== race) {
        race = rally;
        kids.forEach((k, i) => {
          k.at = kidTo(track.id, k.kid, i, kids.length, doing === 'march' ? 'march' : 'wait', t);
          k.dodge = 0;
          k.speed = 0;
        });
      }
      const [x, y, z] = place(0, 0).at;
      group.visible = middle.set(x, y, z).setY(eye.y).distanceTo(eye) < SEEN;
      kids.forEach((k, i) => {
        const to = kidTo(track.id, k.kid, i, kids.length, doing, t);
        const [da, dl] = [to[0] - k.at[0], to[1] - k.at[1]];
        const far = Math.hypot(da, dl);
        const pace = doing === 'front' || doing === 'off' ? RUN : STROLL;
        // They slow down over the last steps.
        const speed = Math.min(pace, far * 7);
        const step = far > 1e-6 ? Math.min(1, (speed * dt) / far) : 0;
        k.at = [k.at[0] + da * step, k.at[1] + dl * step];
        k.speed += (speed - k.speed) * Math.min(1, dt * 12);
        const runs = k.speed > 1.2;
        const side = Math.sign(k.kid.front[1]);
        let spot = place(k.at[0], k.at[1] + side * k.dodge);
        let fright = 0;
        if (racing)
          for (const c of rally.racers)
            fright = Math.max(
              fright,
              SCARE - Math.hypot(c.pos[0] - spot.at[0], c.pos[2] - spot.at[2]),
            );
        // Never into the crowd behind them while it stands there.
        if (fright > 0)
          k.dodge = Math.min(
            back ? 20 : Math.max(0, close - 2 - Math.abs(k.at[1])),
            k.dodge + fright * Math.min(1, dt * 14),
          );
        else k.dodge *= Math.max(0, 1 - dt * 0.8);
        spot = place(k.at[0], k.at[1] + side * k.dodge);
        at[i] = spot.at;
        if (!group.visible || !k.view) return;

        // Before the riders they look at them; at the side, at the way and who comes.
        const looks = Math.abs(k.at[1]) < close - 10 ? Math.PI : (-side * Math.PI) / 2 - side * 0.5;
        const want = spot.yaw + (runs ? Math.atan2(dl, da) : looks);
        const turn = Math.atan2(Math.sin(want - k.yaw), Math.cos(want - k.yaw));
        k.yaw += turn * Math.min(1, dt * 11);
        k.phase = nextPhase(k.gait, k.phase, k.speed / KID_SIZE, 0, dt);
        // They cannot stand still: up and down on the spot.
        const hop = runs ? 0 : Math.abs(Math.sin(t * 5.2 + k.kid.beat * 9)) * 0.1 * KID_SIZE;
        const g = k.view.group;
        g.position.set(spot.at[0], spot.at[1] + hop, spot.at[2]);
        g.rotation.y = k.yaw;
        k.view.show(
          {
            phase: k.phase,
            speed: k.speed / KID_SIZE,
            go: Math.min(1, k.speed / 3),
            t,
            seed: k.kid.beat * 20,
          },
          undefined,
          HANDS,
        );
        const [s, c] = [Math.sin(k.yaw), Math.cos(k.yaw)];
        const [, up, out] = HANDS[1];
        k.flying.at.set(
          g.position.x + s * out * KID_SIZE,
          g.position.y + (up - 0.08) * KID_SIZE,
          g.position.z + c * out * KID_SIZE,
        );
        k.flying.yaw = k.yaw;
        k.flying.wild = runs ? 0.45 : 0.95;
      });
      flags.update();
    },
  };
}
