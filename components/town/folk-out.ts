/**
 * The people out in the towns (docs/specs/drive-towns.md, "People"). Whoever is near you is built
 * in full, on their own feet and busy with something; farther off, the same person is a small shape
 * of the same colours in the same pose (statue.ts), all those alike in one drawing.
 */

import * as THREE from 'three';
import { buildRebel, type RebelView } from '@/components/mothership/rebels';
import { inAir } from '@/components/space/mars-air';
import { Walker as Feet } from '@/components/space/walker';
import { ALIEN_DANCES, alienDance } from '@/lib/art/alien-dance';
import type { Deed } from '@/lib/art/faction-towns';
import { type Soul, soulAt } from '@/lib/art/town-people';
import type { Folk } from './folk';
import { statue } from './statue';

/** How many are built in full at most, how many of them are drawn at once, and how fine the far ones
 * are (m). */
const AS = {
  phone: { bodies: 6, most: 2, cell: 0.07 },
  most: { bodies: 11, most: 5, cell: 0.05 },
};
/** Nearer than this somebody is drawn in full (m). */
const NEAR = 30;
/** Whoever is busy is drawn in full as if they stood this much nearer (m). */
const BEFORE = 10;
/** Nearer than this they look at you (m), unless their work keeps their eyes on it. */
const SEES = 9;
/** How long it takes to go from standing into the dance (s). */
const INTO = 4;
const BUSY: readonly (Deed | undefined)[] = ['stir', 'mend', 'warm'];
/** Nobody stands between you and the camera (m). */
const CLOSE = 3.4;
/** The dances that reach into nobody of those they stand with. */
const CLEAR = ALIEN_DANCES.filter((d) => d !== 'river');
/** The moment the far ones are seen in (s). */
const AFAR = 20;
const NOBODY: ReadonlySet<number> = new Set();

export interface Ground {
  /** Where a place in the town's plan is in the world, and which way the town is turned. */
  world: (x: number, z: number) => [number, number];
  yaw: number;
  /** The sand's height, in the world and over the plan's own middle. */
  floor: (x: number, z: number) => number;
  plan: (x: number, z: number) => number;
  /** How big everybody here is. */
  size: number;
}

interface Body {
  v: RebelView;
  feet: Feet;
  /** Whose body it is now. */
  of: number;
  /** When they came to where they are (s). */
  since: number;
}
interface Far {
  mesh: THREE.InstancedMesh;
  move: THREE.InstancedBufferAttribute;
  /** Which of the people it draws. */
  who: number[];
}

export class FolkOut {
  readonly bodies: Body[] = [];
  readonly far: Far[] = [];
  private as: (typeof AS)['most'];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();
  private p = new THREE.Vector3();

  constructor(
    readonly souls: readonly Soul[],
    private ground: Ground,
    phone: boolean,
    /** Who they are: each soul is one of these. */
    private cast: readonly Folk[],
  ) {
    const as = phone ? AS.phone : AS.most;
    this.as = { ...as, bodies: Math.min(as.bodies, cast.length) };
  }

  /** Which of the bodies somebody has. */
  kind = (i: number) => this.souls[i].who % this.as.bodies;
  get kinds() {
    return this.as.bodies;
  }

  /** Builds one of them, and how each of those who look like that is seen from afar. */
  build(
    k: number,
    env: THREE.Texture | null,
    dressed: (v: RebelView, size: number) => RebelView,
    to: { world: THREE.Object3D; plan: THREE.Object3D },
  ) {
    const { kind, choice, manner, name } = this.cast[k];
    const { size, floor } = this.ground;
    const v = dressed(buildRebel(kind, env, choice, false), size);
    // Each is made the light way, on every screen: there are many of them. And the shadows are worked
    // out once, while they move.
    v.group.traverse((o) => {
      o.castShadow = false;
    });
    v.group.userData.folk = name;
    v.group.visible = false;
    const feet = new Feet({ leg: 1.1 * size, wide: 0.15 * size }, { floor }, manner);
    const body = { v, feet, of: -1, since: 0 };
    this.bodies[k] = body;
    to.world.add(v.group);
    const mine = this.souls.map((_, i) => i).filter((i) => this.kind(i) === k);
    // One shape for those who walk, one for those who stand about, and one for each thing they do.
    const alike = new Map<string, number[]>();
    for (const i of mine) {
      const { does, pace } = this.souls[i];
      const key = does ?? (pace ? 'walk' : 'stand');
      alike.set(key, [...(alike.get(key) ?? []), i]);
    }
    for (const who of alike.values()) {
      const s = this.souls[who[0]];
      this.arrive(body, who[0], 0);
      if (s.pace) v.update(0, 0);
      else {
        // From afar whoever dances just stands there; near you they begin.
        body.since = AFAR;
        this.pose(body, s, AFAR);
      }
      const g = statue(v.group, this.as.cell, undefined, true);
      const move = new THREE.InstancedBufferAttribute(new Float32Array(who.length * 2), 2);
      move.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('aMove', move);
      const mesh = new THREE.InstancedMesh(g, farSkin(), who.length);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.far.push({ mesh, move, who });
      to.plan.add(mesh);
    }
    body.of = -1;
    v.act(null, 0);
  }

  private place({ v, feet }: Body, [x, z]: readonly [number, number], yaw: number, dt: number) {
    const [wx, wz] = this.ground.world(x, z);
    v.group.position.set(wx, this.ground.floor(wx, wz), wz);
    v.group.rotation.y = yaw + this.ground.yaw;
    feet.go(v.group, dt);
  }

  /** A body becomes somebody else: they have just walked up to where they are. */
  private arrive(b: Body, i: number, t: number) {
    b.of = i;
    b.since = t;
    b.v.act(null, 0);
    const { at, yaw } = soulAt(this.souls[i], t);
    for (let k = 45; k >= -25; k--) {
      const d = Math.max(0, k) * 0.06;
      this.place(b, [at[0] - Math.sin(yaw) * d, at[1] - Math.cos(yaw) * d], yaw, 1 / 30);
    }
  }

  private pose({ v, feet, since }: Body, s: Soul, t: number) {
    v.update(t + s.lag * 9, 0, feet);
    if (s.does) v.act(s.does, t, s.lag * 30);
    else if (!s.pace && this.cast[s.who % this.as.bodies].dances)
      v.dance(alienDance(t, s.lag * 120, CLEAR), THREE.MathUtils.smoothstep(t - since, 0, INTO));
  }

  /** Puts everybody where they are at `t`, but for those `others` draws; tells where that is, for the
   * shadows under them. */
  draw(
    t: number,
    dt: number,
    you: readonly [number, number],
    camera: THREE.Vector3,
    others: ReadonlySet<number> = NOBODY,
  ) {
    const where = this.souls.map((s) => soulAt(s, t));
    const off = where.map(({ at }) => Math.hypot(at[0] - you[0], at[1] - you[1]));
    // The nearest first, those with something to do before the rest, and each body only once.
    const turn = off.map((d, i) => d - (this.souls[i].does ? BEFORE : 0));
    const full = new Map<number, number>();
    for (const i of off.map((_, k) => k).sort((a, b) => turn[a] - turn[b])) {
      if (full.size >= this.as.most) break;
      if (off[i] < NEAR && !others.has(i) && !full.has(this.kind(i))) full.set(this.kind(i), i);
    }
    const hidden = where.map(({ at }) => Math.hypot(at[0] - camera.x, at[1] - camera.z) < CLOSE);
    this.bodies.forEach((b, k) => {
      const i = full.get(k);
      b.v.group.visible = i !== undefined && !hidden[i];
      if (i === undefined) return;
      const s = this.souls[i];
      const { at, yaw } = where[i];
      if (b.of !== i) this.arrive(b, i, t);
      this.place(b, at, yaw, dt);
      this.pose(b, s, t);
      const to = Math.atan2(you[0] - at[0], you[1] - at[1]) - yaw;
      const sees = off[i] < SEES && !BUSY.includes(s.does);
      b.v.look(sees ? Math.atan2(Math.sin(to), Math.cos(to)) : 0);
    });
    for (const { mesh, move, who } of this.far) {
      who.forEach((i, n) => {
        const s = this.souls[i];
        const { at, yaw, pace } = where[i];
        const seen = full.get(this.kind(i)) !== i && !hidden[i] && !others.has(i);
        const stride = (t + s.lag * 9) * 5.2;
        this.q.setFromAxisAngle(this.s.set(0, 1, 0), yaw);
        this.p.set(
          at[0],
          this.ground.plan(...at) + 0.05 * pace * Math.abs(Math.cos(stride)),
          at[1],
        );
        mesh.setMatrixAt(
          n,
          this.m.compose(this.p, this.q, this.s.setScalar(seen ? this.ground.size : 0)),
        );
        move.setXY(n, stride, pace);
      });
      mesh.instanceMatrix.needsUpdate = true;
      move.needsUpdate = true;
    }
    return where;
  }

  dispose() {
    for (const { v } of this.bodies) v?.dispose();
    for (const { mesh } of this.far) mesh.dispose();
  }
}

/** Paint, cloth and bronze in one skin, whose legs swing from the hip. */
function farSkin(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
    metalness: 1,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aLeg; attribute float aShine; attribute vec2 aMove;
        varying float vShine;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vShine = aShine;
        float hip = max(0.0, 1.0 - position.y);
        transformed.z += aLeg * sin(aMove.x) * aMove.y * hip * 0.42;
        transformed.y += max(0.0, aLeg * cos(aMove.x)) * aMove.y * hip * 0.13;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vShine;')
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = min(vShine, 1.0) * 0.8;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nif (vShine > 1.5) totalEmissiveRadiance += vColor.rgb * 1.6;',
      );
  };
  mat.customProgramCacheKey = () => 'town-folk';
  return inAir(mat, { key: 'town-folk', ownSand: true });
}
