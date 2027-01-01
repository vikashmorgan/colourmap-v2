/**
 * Talking with the Twins at the gate (docs/specs/drive-rebel-twins.md): what is said now, and where it
 * is seen from. Everything in the town's own plan.
 */

import * as THREE from 'three';
import { TalkRun } from '@/lib/art/talk';
import { BEFORE_TWINS, speakerOf, TWINS, TWINS_TALK, type TwinName } from '@/lib/art/twins';

/** How high the middle of their heads is (m), and how big a head is against one of 2.3 m. */
export const TWIN_FACE = { high: 3.14, size: 1.6 } as const;

interface View {
  at: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
}

export class TwinsTalk {
  private run: TalkRun | null = null;
  private met = false;
  constructor(
    private ground: (x: number, z: number) => number,
    /** Another view begins: it is cut to. */
    private onCut: () => void,
  ) {}

  get on(): boolean {
    return !!this.run?.beat;
  }
  get speaker(): TwinName {
    return speakerOf(this.run?.beat ?? null);
  }
  get line() {
    return this.run?.line ?? null;
  }
  get choices() {
    return this.run?.choices ?? [];
  }

  begin() {
    this.run = new TalkRun(TWINS_TALK, this.met ? 'again' : 'hello');
    this.met = true;
    this.onCut();
  }

  /** Whatever moves the talk on; a view that changes with it is cut to. */
  private after(move: () => void) {
    const seen = this.view;
    move();
    if (this.view !== seen) this.onCut();
  }
  step(dt: number) {
    if (this.on) this.after(() => this.run?.step(dt));
  }
  goOn() {
    this.after(() => this.run?.goOn());
  }
  answer(id: string) {
    this.after(() => this.run?.answer(id));
  }

  /** Both of them while you choose, else whoever speaks. */
  private get view(): TwinName | 'both' | null {
    if (!this.on) return null;
    return this.choices.length ? 'both' : this.speaker;
  }

  face(who = this.speaker): THREE.Vector3 {
    const { x, z } = TWINS[who];
    return new THREE.Vector3(x, this.ground(x, z) + TWIN_FACE.high, z);
  }

  film(tall: boolean): View | null {
    const { view } = this;
    if (!view) return null;
    if (view === 'both') {
      const { x, z } = BEFORE_TWINS;
      const sand = this.ground(x, z);
      // Low behind you, with one of them on each side of you.
      return {
        at: new THREE.Vector3(x - (tall ? 11 : 7.4), sand + 2.3, z + 0.5),
        look: new THREE.Vector3(TWINS.dusk.x, sand + (tall ? 1.4 : 2.7), z),
        fov: tall ? 74 : 46,
      };
    }
    const face = this.face(view);
    const to = new THREE.Vector3(BEFORE_TWINS.x, face.y, BEFORE_TWINS.z).sub(face).normalize();
    return {
      at: face
        .clone()
        .addScaledVector(to, 4.1)
        .add(new THREE.Vector3(0, -0.5, 0)),
      look: face.clone().add(new THREE.Vector3(0, tall ? -0.35 : -0.25, 0)),
      fov: tall ? 50 : 36,
    };
  }

  /** Where a lamp stands for the view of now, and how bright: the evening sun is behind them. */
  lamp(): { at: THREE.Vector3; power: number } {
    const face = this.view === 'both' ? null : this.face();
    if (!face) {
      const { x, z } = BEFORE_TWINS;
      return { at: new THREE.Vector3(x + 1, this.ground(x, z) + 5.5, z), power: 20 };
    }
    const aside = this.speaker === 'dusk' ? 0.6 : -0.6;
    return { at: face.add(new THREE.Vector3(-3.4, 1.2, aside)), power: 40 };
  }
}
