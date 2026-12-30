/**
 * The hidden outpost in the story (docs/specs/drive-story.md, "The first village"): the town of
 * components/town/scene.ts with two more people in it, the camera of the talks, and the red light on
 * the mountain. What follows what is lib/art/outpost-tale.ts.
 */

import * as THREE from 'three';
import { buildRebel, type RebelView } from '@/components/mothership/rebels';
import { later } from '@/components/space/slices';
import { mouthOf } from '@/components/talk/framing';
import { NEON_FOLK } from '@/components/town/neon-folk';
import { TownScene } from '@/components/town/scene';
import type { Post } from '@/lib/art/faction-towns';
import type { MainCape } from '@/lib/art/main-cape';
import {
  answer,
  BEFORE,
  type Choice,
  COMES_IN,
  GUESTS,
  type Guest,
  goalOf,
  goOn,
  LOOKS,
  newTale,
  OUTSIDE,
  RADIO,
  type Stage,
  saidOf,
  stepTale,
  type TaleEvent,
  viewOf,
} from '@/lib/art/outpost-tale';
import { dropRoll } from '@/lib/art/roll';
import type { Answer } from '@/lib/art/story';
import type { Mouth } from '@/lib/art/talk';
import { Canyon } from './canyon';
import { deadRadio } from './dead-radio';
import { farTower } from './far-tower';
import type { Aim } from './hud';
import { Marker } from './marker';

export interface OutpostStatus {
  stage: Stage;
  /** What is said now, and by whom; no name is you. */
  line: { text: string; who?: string } | null;
  choices: Choice[];
  goal: Aim | null;
}

/** They are as tall as you are. */
const SIZE: Record<Guest, number> = { keeper: 1.5, hat: 1.36 };

/** How high their faces are (m). */
const FACE: Record<Guest, number> = { keeper: 3.35, hat: 2.9 };

/** He looks down at you until you are this far in (x in the plan). */
const WATCHED = -84;

export class OutpostScene extends TownScene {
  onStory: (s: OutpostStatus) => void = () => {};
  onStage: (stage: Stage) => void = () => {};
  readonly tale = newTale();
  /** Where each of them stands now. */
  private places: Record<Guest, Post> = { keeper: { ...GUESTS.keeper }, hat: { ...GUESTS.hat } };
  /** A lamp on whoever speaks: the fire is behind them. */
  private face = new THREE.PointLight('#ffb070', 0, 9, 1.3);
  private heard: Answer | undefined;
  private shownAs = '';
  private asked = false;
  private gone = false;
  protected override drawn = false;
  private marker = new Marker();
  /** The rocks at its mouth, and who stands on them until you are in the crack. */
  private canyon: Canyon | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    opts: { cape?: MainCape; told?: Answer; autoplay?: boolean } = {},
  ) {
    super(canvas, { side: 'outpost', who: 'yellow', cape: opts.cape, autoplay: false });
    this.heard = opts.told;
    this.walker = { pos: [...COMES_IN.at], yaw: COMES_IN.yaw, speed: 0 };
    this.plan.add(this.face);
    this.snapCamera();
    if (opts.autoplay !== false) this.start();
  }

  protected override posts() {
    return Object.values(GUESTS);
  }

  protected override more() {
    later(() => this.scene.add(farTower()));
    later(() => {
      this.canyon = new Canyon(this.floor, false);
      this.scene.add(this.canyon.group);
    });
    this.inPlan(this.marker.group);
    later(() => {
      const radio = this.inPlan(deadRadio());
      radio.position.set(RADIO[0], this.ground(...RADIO), RADIO[1]);
      radio.rotation.y = GUESTS.keeper.yaw + Math.PI / 2;
    });
    later(() => {
      const { kind, choice } = NEON_FOLK.outpost[1];
      const v = buildRebel(kind, this.env, choice, !this.phone);
      this.bring('keeper', v, (t, look) => {
        v.update(t, 0);
        // He mends it until you speak to him, and goes back to it after.
        const busy = this.tale.stage !== 'keeper';
        v.act(busy ? 'mend' : null, t);
        v.look(busy ? 0 : look);
      });
    });
    later(() => {
      const v = buildRebel('detective', this.env, undefined, !this.phone);
      this.bring('hat', v, (t, look) => {
        v.update(t, 0);
        v.look(this.tale.stage === 'light' ? 0 : look);
      });
    });
  }

  private inPlan<T extends THREE.Object3D>(o: T): T {
    this.plan.add(o);
    return o;
  }

  private bring(who: Guest, v: RebelView, update: (t: number, look: number) => void) {
    this.dressed(v, SIZE[who]);
    v.group.name = who;
    // The shadows are worked out once, and they move.
    v.group.traverse((o) => {
      o.castShadow = false;
    });
    this.place(who, v.group);
    this.inPlan(v.group);
    this.named.push({ group: v.group, post: this.places[who], update, dispose: () => v.dispose() });
  }

  private place(who: Guest, group: THREE.Object3D) {
    const { x, z, yaw } = this.places[who];
    group.position.set(x, this.ground(x, z), z);
    group.rotation.y = yaw;
  }

  protected override walk(dt: number) {
    if (!this.drawn || !this.map) return;
    this.follow(stepTale(this.tale, this.walker.pos, dt, this.heard));
    const { stage } = this.tale;
    if (stage === 'in' || stage === 'lamp') super.walk(dt);
    else {
      this.walker.speed = 0;
      dropRoll(this.walker);
    }
    this.shine(dt);
    this.marker.show(goalOf(this.tale, this.walker.pos)?.at ?? null, this.ground);
    this.marker.update(this.camera);
    if (this.canyon)
      this.canyon.update(this.camera, this.walker.pos[0] < WATCHED && stage === 'in');
    this.say();
  }

  override roll(): boolean {
    const { stage } = this.tale;
    return (stage === 'in' || stage === 'lamp') && super.roll();
  }

  private follow(events: TaleEvent[]) {
    for (const { stage } of events) {
      this.pad = { x: 0, y: 0, run: false };
      if (stage === 'keeper' || stage === 'hat') this.face2face(stage);
      if (stage === 'light') this.goOutside();
      // Back at your shoulder after a talk, without flying there.
      this.snapCamera();
      this.onStage(stage);
    }
  }

  /** You stop where you can look at each other. */
  private face2face(who: Guest) {
    const { x, z } = this.places[who];
    this.walker.pos = [...BEFORE[who]];
    this.walker.yaw = Math.atan2(x - this.walker.pos[0], z - this.walker.pos[1]);
    this.turnTo(who, this.walker.yaw + Math.PI);
  }

  private turnTo(who: Guest, yaw: number) {
    this.places[who].yaw = yaw;
    const g = this.plan.getObjectByName(who);
    if (g) this.place(who, g);
  }

  private goOutside() {
    this.walker.pos = [...OUTSIDE.you];
    this.walker.yaw = LOOKS;
    [this.places.hat.x, this.places.hat.z] = OUTSIDE.hat;
    this.turnTo('hat', LOOKS);
  }

  /** The lamp stands between the two of you, over your shoulder; it comes and goes softly. */
  private shine(dt: number) {
    const { stage } = this.tale;
    const talks = stage === 'keeper' || stage === 'hat';
    if (talks) {
      const { x, z, yaw } = this.places[stage];
      this.face.position.set(
        x + Math.sin(yaw + 0.7) * 3.2,
        this.ground(x, z) + 3.9,
        z + Math.cos(yaw + 0.7) * 3.2,
      );
    }
    this.face.intensity += ((talks ? 16 : 0) - this.face.intensity) * Math.min(1, dt * 4);
  }

  protected override film() {
    // The first look is taken while the town is still being made ready.
    if (!this.tale) return null;
    const v = viewOf(this.tale, this.walker.pos, this.ground, this.camera.aspect < 1);
    return v && { at: new THREE.Vector3(...v.at), look: new THREE.Vector3(...v.look), fov: v.fov };
  }

  override frame(real: number) {
    super.frame(real);
    if (this.building || this.asked) return;
    this.asked = true;
    void this.open();
  }

  /** Every shader is made before the first picture, so that nobody stops to make one. */
  private async open() {
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.gone) return;
    this.opened = 0;
    this.snapCamera();
    this.drawn = true;
    this.say();
  }

  /** Where the face of whoever speaks is on the screen; null while nobody does. */
  mouth(): Mouth | null {
    const { stage } = this.tale;
    if (stage !== 'keeper' && stage !== 'hat') return null;
    const { x, z } = this.places[stage];
    const at = this.plan.localToWorld(new THREE.Vector3(x, this.ground(x, z) + FACE[stage], z));
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    return mouthOf(this.camera, { at, size: SIZE[stage] }, w, h);
  }

  answer(id: string) {
    answer(this.tale, id, this.heard);
    this.say();
  }

  /** The next line, or the end of the film. */
  goOn() {
    this.follow(goOn(this.tale, this.heard));
    this.say();
  }

  now(): OutpostStatus {
    const { pos, yaw } = this.walker;
    const goal = goalOf(this.tale, pos);
    const a = goal && yaw - Math.atan2(goal.at[0] - pos[0], goal.at[1] - pos[1]);
    return {
      stage: this.tale.stage,
      ...saidOf(this.tale, this.heard),
      goal:
        goal && a !== null
          ? { name: goal.name, far: goal.far, side: Math.atan2(Math.sin(a), Math.cos(a)) }
          : null,
    };
  }

  private say() {
    const s = this.now();
    const key = JSON.stringify([
      s.stage,
      s.line,
      s.choices.length,
      s.goal && [s.goal.name, s.goal.far, Math.round(s.goal.side * 20)],
    ]);
    if (key === this.shownAs) return;
    this.shownAs = key;
    this.onStory(s);
  }

  override dispose() {
    this.gone = true;
    this.marker.dispose();
    this.canyon?.dispose();
    super.dispose();
  }
}
