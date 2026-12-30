/**
 * A room of the story where people talk and something happens (docs/specs/drive-story-rebels.md): the
 * bikers' bar and their shop. It draws, builds in slices, runs a talk and puts the camera on whoever
 * speaks; what is in the room and what they do is in the scene that extends it.
 */

import * as THREE from 'three';
import { roomLight } from '@/components/jazz/skins';
import { Glow } from '@/components/space/glow';
import { dropPictures, letGo } from '@/components/space/let-go';
import { spaceEnv } from '@/components/space/props';
import { later, Slices } from '@/components/space/slices';
import {
  Framing,
  type Head,
  mouthOf,
  type Shot,
  type ShotName,
  shotOf,
} from '@/components/talk/framing';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { standing } from '@/lib/art/stand-still';
import { type Beat, type Mouth, type TalkChoice, TalkRun, upright } from '@/lib/art/talk';
import type { Actor } from './actor';

type P3 = [number, number, number];
/** A view of the room, `s` seconds into it, in the room's own metres. */
export type View = (s: number, tall: boolean) => { at: P3; look: P3; fov: number };

export interface StagePlace {
  /** The game's metres in one of the room's. */
  size: number;
  /** From where metal and glass see the room (as it is drawn). */
  eye: P3;
  far: number;
  exposure: number;
  dark: string;
}
export interface Talking {
  id: string;
  who?: string;
  says?: string;
  choices: readonly TalkChoice[];
}
export interface StageStatus {
  talk: Talking | null;
  /** Nobody speaks and nothing is yours to do: it runs as a film. */
  film: boolean;
}
export interface StageOpts {
  autoplay?: boolean;
  phone?: boolean;
}

/** Build this long (ms) before the page breathes. */
const PIECE = 14;
/** A robot of 1.8 m has a head of this size for the camera of a talk, whose robots stand 2.3 m. */
const HEAD = 0.78;
/** Nobody stands nearer to the camera than this, in the room's metres. */
const CLEAR = 0.62;
/** So near your own shoulder may come: an upright picture would show nothing else. */
const ROUND = { tall: 0.9, wide: 0.5 } as const;

export abstract class StageScene<S extends object> {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.08, 90);
  /** Everybody and everything in the room's own metres. */
  readonly inside = new THREE.Group();
  readonly cast = new Map<string, Actor>();
  talk: TalkRun | null = null;
  onStatus: (s: S & StageStatus) => void = () => {};
  readonly ready: Promise<void>;
  readonly phone: boolean;
  protected clock = 0;
  protected env: THREE.Texture;
  protected views: Record<string, View> = {};
  /** Who stands for you in a talk. */
  protected you = 'you';
  private room: THREE.Texture | null = null;
  private building: Slices<void> | null;
  private budget: FrameBudget;
  private framing: Framing;
  private glow = new Glow();
  private open: () => void = () => {};
  private last = 0;
  private raf = 0;
  private asked = false;
  private drawn = false;
  private gone = false;
  private shownAs = '';
  private size = { w: 1, h: 1 };

  constructor(
    canvas: HTMLCanvasElement,
    readonly place: StagePlace,
    opts: StageOpts = {},
  ) {
    this.phone = opts.phone ?? isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.phone,
      powerPreference: 'high-performance',
    });
    this.renderer = r;
    this.camera.far = place.far;
    this.framing = new Framing(this.camera);
    this.budget = newBudget(startStep(window.devicePixelRatio || 1, this.phone));
    r.setPixelRatio(RATIO_STEPS[this.budget.step]);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = place.exposure;
    r.shadowMap.enabled = !this.phone;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.glow.on = !this.phone;
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.background = new THREE.Color(place.dark);
    this.inside.scale.setScalar(place.size);
    this.scene.add(this.inside);
    this.ready = new Promise((done) => {
      this.open = done;
    });
    this.building = new Slices(() => {
      this.build();
      later(() => this.still());
    });
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  /** What is in it, piece by piece (slices.ts). */
  protected abstract build(): void;
  /** What everybody does now, and what comes of it. */
  protected abstract act(dt: number): void;
  /** Where the camera is while nobody talks; with `s` seconds since the view was last changed. */
  protected abstract watch(): { view: View; s: number };
  /** A beat of the talk begins, or the talk is over. */
  protected abstract onBeat(beat: Beat | null): void;
  /** What this place has to say besides the talk. */
  protected abstract extra(): S;

  /** Lamps that hang still throw their shadows once; only those named `live` go on. */
  private still() {
    this.scene.traverse((o) => {
      const { shadow } = o as THREE.SpotLight;
      if (!shadow || o.name === 'live') return;
      shadow.autoUpdate = false;
      shadow.needsUpdate = true;
    });
  }

  /** Somebody of the cast, once he is built. */
  who(name: string): Actor {
    const a = this.cast.get(name);
    if (!a) throw new Error(`Nobody here is called ${name}`);
    return a;
  }
  protected add(name: string, a: Actor): Actor {
    this.cast.set(name, a);
    this.inside.add(a.group);
    return a;
  }

  /* ── The talk ─────────────────────────────────────────────── */

  protected begin(beats: readonly Beat[]) {
    this.talk = new TalkRun(beats, beats[0].id, (beat) => {
      this.framing.cut();
      this.onBeat(beat);
    });
  }
  next() {
    this.talk?.goOn();
    this.say();
  }
  answer(id: string) {
    this.talk?.answer(id);
    this.say();
  }
  /** Past a film. */
  skip() {
    if (this.talk?.beat && !this.talk.beat.says) this.talk.step(60);
    this.say();
  }
  private headOf(name: string): Head {
    const a = this.who(name);
    return { at: a.face(), size: HEAD * this.place.size * a.group.scale.x };
  }
  /** Where the face of whoever speaks is on the screen. */
  speaks(): Mouth | null {
    const who = this.talk?.beat?.who;
    if (!who || !this.cast.has(who)) return null;
    return mouthOf(this.camera, this.headOf(who), this.size.w, this.size.h);
  }

  now(): S & StageStatus {
    const beat = this.talk?.beat ?? null;
    const talk =
      beat?.says !== undefined
        ? {
            id: beat.id,
            who: beat.who,
            says: this.talk?.line?.text,
            choices: this.talk?.choices ?? [],
          }
        : null;
    return { ...this.extra(), talk, film: beat !== null && !talk };
  }
  protected say() {
    if (!this.drawn) return;
    const s = this.now();
    const key = JSON.stringify(s);
    if (key === this.shownAs) return;
    this.shownAs = key;
    this.onStatus(s);
  }

  /* ── The camera ───────────────────────────────────────────── */

  private toWorld({ at, look, fov }: ReturnType<View>): Shot {
    const w = (p: P3) => new THREE.Vector3(...p).multiplyScalar(this.place.size);
    return { at: w(at), look: w(look), fov };
  }
  private frameUp(dt: number) {
    const { w, h } = this.size;
    const tall = upright(this.size);
    const { talk } = this;
    const beat = talk?.beat;
    const who = beat?.who;
    if (talk && beat && who) {
      const [him, you] = [this.headOf(who), this.headOf(this.you)];
      const own = this.views[beat.shot ?? ''];
      const shot = own
        ? this.toWorld(own(talk.s, tall))
        : shotOf((beat.shot ?? 'close') as ShotName, him, you, talk.s, tall);
      this.framing.update(dt, shot, him, you, talk.choices.length > 0, w, h);
    } else {
      const { view, s } =
        beat && this.views[beat.shot ?? '']
          ? { view: this.views[beat.shot ?? ''], s: talk?.s ?? 0 }
          : this.watch();
      const shot = this.toWorld(view(s, tall));
      this.framing.leave();
      this.camera.fov = shot.fov;
      this.camera.position.copy(shot.at);
      this.camera.lookAt(shot.look);
      this.camera.updateProjectionMatrix();
      this.camera.updateMatrixWorld();
    }
    this.makeRoom(who, (talk?.choices.length ?? 0) > 0);
  }
  /** Whoever would fill the picture with his back, or stands before whoever speaks, steps aside. */
  private makeRoom(who: string | undefined, choosing: boolean) {
    const { size } = this.place;
    const eye = this.camera.position;
    const round = ROUND[upright(this.size) ? 'tall' : 'wide'] * size;
    const to = who ? this.who(who).face() : null;
    const way = to ? to.clone().sub(eye).setY(0) : null;
    const far = way?.length() ?? 0;
    for (const [name, a] of this.cast) {
      const f = a.face().sub(eye).setY(0);
      let hides = f.length() < CLEAR * size;
      if (way && far > 0) {
        const along = f.dot(way) / far;
        const beside = Math.sqrt(Math.max(0, f.lengthSq() - along * along));
        if (along > 0 && along < far - 0.2 * size && beside < 0.42 * size) hides = true;
      }
      // Past your shoulder you see your shoulder, but not while an upright picture still goes round it.
      const yours = choosing && name === this.you;
      a.group.visible = yours ? f.length() > round : !hides || name === who;
    }
  }

  /* ── The clock ────────────────────────────────────────────── */

  resize(w: number, h: number) {
    this.size = { w: Math.max(1, w), h: Math.max(1, h) };
    this.renderer.setSize(this.size.w, this.size.h, false);
    this.camera.aspect = this.size.w / this.size.h;
    this.camera.updateProjectionMatrix();
  }
  start() {
    const loop = (now: number) => {
      const dt = this.last ? (now - this.last) / 1000 : 1 / 60;
      this.last = now;
      if (!standing()) this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  /** Everything still to build, at once. */
  finish() {
    this.building?.finish();
    this.building = null;
  }

  frame(real: number) {
    const dt = Math.min(0.05, real);
    if (this.building) {
      const from = performance.now();
      while (this.building && performance.now() - from < PIECE) {
        this.building.next();
        if (this.building.done) this.building = null;
      }
      return;
    }
    if (!this.asked) {
      this.asked = true;
      this.step(0);
      void this.show();
    }
    if (!this.drawn) return;
    const ratio = budgetFrame(this.budget, real);
    if (ratio !== null) {
      this.renderer.setPixelRatio(ratio);
      // A device that has to draw fewer pixels does without the glow too.
      if (ratio < 1) this.glow.on = false;
    }
    this.step(dt);
    this.draw();
  }
  /** One step of everything, without a picture. */
  step(dt: number) {
    this.clock += dt;
    this.talk?.step(dt);
    this.act(dt);
    this.frameUp(dt);
    this.say();
  }
  draw() {
    this.renderer.render(this.scene, this.camera);
    this.glow.draw(this.renderer, 'jungle', this.camera, null);
  }

  private async show() {
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    this.wearRoom();
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.gone) return;
    this.drawn = true;
    this.say();
    this.open();
  }
  /** Metal and glass throw back this room, not the sky they were made under. */
  private wearRoom() {
    this.inside.visible = false;
    const eye = new THREE.Vector3(...this.place.eye).multiplyScalar(this.place.size);
    this.room = roomLight(this.renderer, this.scene, eye);
    this.inside.visible = true;
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[])
        if (m.envMap === this.env) m.envMap = this.room;
    });
    this.scene.environment = this.room;
  }

  dispose() {
    this.gone = true;
    dropPictures(this.renderer, this.scene);
    cancelAnimationFrame(this.raf);
    this.building = null;
    this.glow.dispose();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite))
        return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
    });
    this.env.dispose();
    this.room?.dispose();
    letGo(this.renderer);
  }
}
