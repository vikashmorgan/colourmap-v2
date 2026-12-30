/**
 * A far place on its way (docs/specs/drive-space.md, "Round 46: no more freezes"): built in slices,
 * then made ready to draw piece by piece out of sight, so that nothing is left to do in the moment
 * you fall out into it. The start menu and the tunnel give it a little time each frame.
 */

import * as THREE from 'three';
import { Slices } from './slices';
import { dropCopies } from './spare';

/** The most to wait for the graphics card's own work before drawing anyway (ms). */
export const PATIENCE = 8000;

/** Whether every shader asked for so far is made. They are made beside the game; asking one for its
 * answer too early would stop it to wait. */
export const shadersMade = (renderer: THREE.WebGLRenderer) =>
  !!renderer.info.programs?.every((p) => (p as unknown as { isReady(): boolean }).isReady());

/** How often the shaders of what is newly built are asked for while the rest is still built (ms). */
const ASK_EVERY = 200;
/** How many pieces are readied at a go: each go looks up the lights once. */
const AT_A_GO = 24;

export class Arrival {
  private slices: Slices<THREE.Object3D[]>;
  private toCompile: THREE.Object3D[] | null = null;
  private toDraw: THREE.Object3D[] = [];
  private since = 0;
  private askedAt = 0;
  private asked = new Set<THREE.Object3D>();
  /** Whether every piece's place in the world is worked out. */
  private placed = false;

  /** `make` builds the place, unseen, and gives its groups: the children of each are its pieces. */
  constructor(make: () => THREE.Object3D[]) {
    this.slices = new Slices(make);
  }

  /** Builds at once whatever is still missing. What is not made ready yet shows all the same. */
  build() {
    if (this.slices.done) return;
    for (const g of this.slices.finish()) dropCopies(g);
  }

  /** Goes on for up to `ms`, one piece at the least. True once the place is ready to be seen. */
  work(
    ms: number,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ): boolean {
    const until = performance.now() + ms;
    if (!this.make(ms, renderer, scene, camera)) return false;
    return this.draw(until - performance.now(), renderer, scene, camera);
  }

  /** The first half: everything built, and every shader asked for. The graphics card makes those
   * beside the game, so they are asked for as soon as there is something to ask for. */
  make(
    ms: number,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ): boolean {
    const until = performance.now() + ms;
    const ask = (pieces: THREE.Object3D[]) => {
      // They stay where they stand: this only holds them together for the asking.
      const together = new THREE.Object3D();
      together.children = pieces;
      renderer.compile(together, camera, scene);
      this.since = performance.now();
    };
    do {
      if (!this.slices.done) {
        this.slices.next();
        if (performance.now() - this.askedAt < ASK_EVERY) continue;
        const fresh = piecesOf(this.slices.begun ?? []).filter((p) => !this.asked.has(p));
        for (const p of fresh) this.asked.add(p);
        if (fresh.length) ask(fresh);
        this.askedAt = performance.now();
        continue;
      }
      if (!this.toCompile) {
        // All of them once more: some were asked for before they were whole.
        this.toCompile = piecesOf(this.slices.finish());
        this.asked.clear();
        // One that looks at everything round it (the jungle's shade) is drawn last, with all of it.
        const all = this.toCompile.filter((p) => p.userData.wantsAll);
        this.toDraw = this.toCompile.filter((p) => !all.includes(p));
        for (const p of all) if (p.parent) this.toDraw.push(p.parent);
      }
      if (!this.toCompile.length) return true;
      const some = this.toCompile.splice(0, AT_A_GO);
      for (const p of some) dropCopies(p);
      ask(some);
    } while (performance.now() < until);
    return this.toCompile?.length === 0;
  }

  /** The second half, once `make` is through: each piece drawn out of sight when its shader is there. */
  draw(
    ms: number,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ): boolean {
    const until = performance.now() + ms;
    do {
      if (!this.toDraw.length) return true;
      if (!shadersMade(renderer) && performance.now() - this.since < PATIENCE) return false;
      // Nothing in it has moved since: worked out once, not again for each of a thousand pieces.
      if (!this.placed) scene.updateMatrixWorld();
      this.placed = true;
      const all = scene.matrixWorldAutoUpdate;
      scene.matrixWorldAutoUpdate = false;
      drawUnseen(this.toDraw.shift() as THREE.Object3D, renderer, scene, camera);
      scene.matrixWorldAutoUpdate = all;
    } while (performance.now() < until);
    return !this.toDraw.length;
  }
}

/** What a place is made of, two steps down: small enough to be drawn one at a time. */
function piecesOf(groups: THREE.Object3D[]): THREE.Object3D[] {
  return groups
    .flatMap((g) => g.children.filter((c) => !groups.includes(c)))
    .flatMap((c) => (c instanceof THREE.Group ? c.children : [c]));
}

/** Draws one piece alone into a corner a point wide, which the next picture covers: its shapes and
 * pictures are then with the graphics card. */
export function drawUnseen(
  piece: THREE.Object3D,
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
) {
  const undo: (() => void)[] = [];
  const set = <T extends object, K extends keyof T>(o: T, k: K, v: T[K]) => {
    if (o[k] === v) return;
    const was = o[k];
    o[k] = v;
    undo.push(() => {
      o[k] = was;
    });
  };
  // Only this piece and the lights: every other branch of the scene is hidden for the moment.
  const line = new Set<THREE.Object3D>();
  for (let o: THREE.Object3D | null = piece; o; o = o.parent) line.add(o);
  for (const o of line) {
    if (o !== piece)
      for (const c of o.children)
        if (!line.has(c) && !(c as THREE.Light).isLight) set(c, 'visible', false);
    set(o, 'visible', true);
  }
  piece.traverse((o) => {
    set(o, 'frustumCulled', false);
    if (!(o instanceof THREE.LOD)) return;
    // Both the near and the far way it is drawn.
    set(o, 'autoUpdate', false);
    for (const l of o.levels) set(l.object, 'visible', true);
  });
  const view = renderer.getViewport(new THREE.Vector4());
  renderer.setViewport(0, 0, 1, 1);
  renderer.render(scene, camera);
  renderer.setViewport(view);
  for (const back of undo.reverse()) back();
}
