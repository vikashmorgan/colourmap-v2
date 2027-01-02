/**
 * Runs the end of a race (docs/specs/drive-race-finale.md) in the game: fetches who comes while you
 * race, lets you roll on a moment after the line, then plays the party and the cup, and goes on
 * dancing behind the result. The picture is race-finale.ts, who does what lib/art/race-finale.ts.
 */

import * as THREE from 'three';
import { racerBody } from '@/components/riders/cast';
import {
  CUP_UP,
  finaleShots,
  fiveAt,
  lengthFor,
  PARTS,
  ROLL_ON,
  type Role,
  startOf,
} from '@/lib/art/race-finale';
import { type Casting, castingFor, comersFor, nameFor, OWN } from '@/lib/art/race-finale-cast';
import type { RaceTrack } from '@/lib/art/race-track';
import { type DroneView, droneAt } from '@/lib/art/space-race-opening';
import { newRally, type Rally, standings } from '@/lib/art/space-rally';
import { loadRobot } from '@/lib/my-robot';
import { loadParty, shapeOf } from './party-shape';
import { type FinaleView, finaleView } from './race-finale';

/** Fetched once the start is behind you (s into the race). */
const FETCH_AT = 5;

/** Something to hear, at the moment it happens. */
export type FinaleCue = 'begin' | 'five' | 'applause';

export class FinaleShow {
  readonly group = new THREE.Group();
  /** The race as the crowd by the track sees it: about to begin, so that all of them are close. */
  readonly crowd: Rally;
  private readonly view: FinaleView;
  private state: 'racing' | 'rolling' | 'on' | 'over' = 'racing';
  private fetched = false;
  private missing = 0;
  private t = 0;
  private place = 1;
  /** The files did not come: only the result. */
  private off = false;
  private casting: Casting = castingFor(['you'], '');

  /** The robot you had when it was made: another one needs another party. */
  private readonly robot = JSON.stringify(loadRobot());

  /** `as` is who you race as, '' in your ship. */
  constructor(
    readonly track: RaceTrack,
    readonly as: string,
    private readonly phone: boolean,
    /** Everybody has come: a good time to make them ready to draw. */
    private readonly onReady: (group: THREE.Object3D) => void = () => {},
  ) {
    this.crowd = newRally(track);
    this.view = finaleView(track, phone);
    this.group.add(this.view.group);
    // Your own robot is only here, not in a file.
    if (castingFor(['you'], as).you === OWN)
      this.view.add(OWN, shapeOf(racerBody('you', null, !phone), phone ? 'far' : 'near'));
  }

  /** Whether it is still the party for that race, that racer and your robot as it looks now. */
  is(track: RaceTrack, as: string): boolean {
    return this.track === track && this.as === as && this.robot === JSON.stringify(loadRobot());
  }

  /** Back to the start, for another race. */
  reset() {
    this.state = 'racing';
    this.t = 0;
    this.off = false;
    this.view.update(null);
  }

  /** The picture is on the party: nobody races. */
  get on(): boolean {
    return !this.off && (this.state === 'on' || this.state === 'over');
  }
  /** Not yet time for the result. */
  get waiting(): boolean {
    return this.state === 'rolling' || this.state === 'on';
  }
  /** Seen, or there is none. */
  get over(): boolean {
    return this.state === 'over';
  }
  /** You may go on to the result. */
  get film(): boolean {
    return this.state === 'on';
  }

  private async fetch() {
    this.fetched = true;
    const { near, far } = comersFor(this.track.rivals, this.as);
    const all = [
      ...near.map((name) => [name, this.phone ? 'far' : 'near'] as const),
      ...far.map((name) => [name, 'far'] as const),
    ];
    this.missing = all.length;
    // One after the other: you are racing.
    for (const [name, detail] of all)
      try {
        this.view.add(name, await loadParty(name, detail));
        this.missing--;
      } catch (e) {
        console.warn(`${name} does not come to the end of the race`, e);
      }
    this.onReady(this.view.group);
  }

  /** One step, after the race's own. What is to be heard now, if anything. */
  step(rally: Rally, dt: number): FinaleCue | null {
    if (rally.phase === 'race' && rally.time > FETCH_AT && !this.fetched) this.fetch();
    if (rally.phase !== 'done') return null;
    if (this.state === 'racing') {
      this.state = 'rolling';
      this.t = 0;
    }
    const was = this.t;
    this.t += dt;
    if (this.state === 'rolling') {
      if (this.t < ROLL_ON) return null;
      const order = standings(rally);
      this.place = order.indexOf('you') + 1;
      this.casting = castingFor(order, this.as);
      this.t = 0;
      // Without everybody there is no party: the result comes at once.
      const come = this.fetched && this.missing === 0;
      this.state = come ? 'on' : 'over';
      this.off = !come;
      this.show();
      return come ? 'begin' : null;
    }
    if (this.off) return null;
    if (this.state === 'on' && this.t >= lengthFor(this.place)) this.state = 'over';
    this.show();
    const past = (at: number | null) => at !== null && was < at && this.t >= at;
    if (past(fiveAt(this.place))) return 'five';
    if (past(startOf(this.place, 'cup') + CUP_UP)) return 'applause';
    return null;
  }

  private show() {
    const { place, t } = this;
    const who = (role: Role) => nameFor(this.casting, role, place);
    this.view.update(this.off ? null : { place, t, who });
  }

  /** You have seen enough: the cup is up, and the result comes. */
  end() {
    if (this.state !== 'on') return;
    this.state = 'over';
    this.t = Math.max(this.t, lengthFor(this.place) - PARTS.cup * 0.25);
    this.show();
  }

  /** What the drone sees, or null while the race has the picture. It stays where it ends. */
  look(): DroneView | null {
    if (!this.on) return null;
    const end = lengthFor(this.place) - 1e-3;
    return droneAt(this.track, finaleShots(this.place), Math.min(this.t, end));
  }

  dispose() {
    this.view.dispose();
    this.group.removeFromParent();
  }
}
