/**
 * Emperor Tantrum and his lobster in the dunes (docs/specs/drive-tantrum.md): the tracks and the word
 * that lead to him, the standoff's three shots, the wave of sand he makes, and the two of them. What
 * they do is lib/art/tantrum-boss.ts; how they look is lobster.ts and emperor.ts.
 */

import * as THREE from 'three';
import { disposeAll } from '@/components/drive/delta-rig';
import { FarBlast } from '@/components/space/far-blast';
import { inAir } from '@/components/space/mars-air';
import type { Vec2 } from '@/lib/art/lizard-ride';
import { type Boss, bossFoe, DANCE, RING, THROWN, watching, writing } from '@/lib/art/tantrum-boss';
import { BEAT, buildEmperor, moodOn } from './emperor';
import { buildLobster } from './lobster';
import { Tracks, Trail } from './tracks';

/** He and it are drawn bigger than a man and a car, to stand up to the lizard. */
export const LOBSTER_SIZE = 1.15;
export const EMPEROR_SIZE = 1.75;
/** His tracks and his word are drawn once you are this near (m), and stay for this long (s). */
const SHOWS = 125;
const STAY = 900;
/** The far explosion: how far behind him, how tall, and how deep its foot stands in the dunes (m). */
const FAR = { off: 2600, tall: 1200, deep: 12 };
/** Metres of a stride of the lobster, and of his own. */
const STRIDE = 3.4;
const STOMP = 1.7;

type Floor = (x: number, z: number) => number;
const near = (v: number, to: number, k: number, dt: number) =>
  v + (to - v) * (1 - Math.exp(-k * dt));
const UP = new THREE.Vector3(0, 1, 0);

/** Stands something on the sand, along its slope, facing `yaw`. */
function stand(g: THREE.Object3D, at: Vec2, y: number, yaw: number, floor: Floor, wide: number) {
  const [x, z] = at;
  const up = new THREE.Vector3(
    floor(x - wide, z) - floor(x + wide, z),
    2 * wide,
    floor(x, z - wide) - floor(x, z + wide),
  ).normalize();
  g.position.set(x, y, z);
  g.quaternion
    .setFromUnitVectors(UP, up)
    .multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw));
}

/** The wave of sand that rolls out of a slam. */
class Swell {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly n = 84;
  /** Its section, from the outside in: how far off the crest, and how high. */
  private readonly rows = [
    [1.9, -0.25],
    [0.7, 0.6],
    [0, 1],
    [-0.8, 0.5],
    [-2.6, -0.25],
  ];

  constructor() {
    const geo = new THREE.BufferGeometry();
    const k = this.rows.length;
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array((this.n + 1) * k * 3), 3),
    );
    const index: number[] = [];
    for (let i = 0; i < this.n; i++)
      for (let j = 0; j < k - 1; j++) {
        const a = i * k + j;
        index.push(a, a + 1, a + k, a + 1, a + k + 1, a + k);
      }
    geo.setIndex(index);
    const mat = new THREE.MeshStandardMaterial({
      color: '#b8602c',
      roughness: 1,
      side: THREE.DoubleSide,
    });
    inAir(mat, { ownSand: true });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'swell';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  update(ring: Boss['ring'], floor: Floor) {
    this.mesh.visible = !!ring;
    if (!ring) return;
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const high = 1.5 * Math.min(1, ring.r / 5) * Math.min(1, (RING.far - ring.r) / 8 + 0.1);
    for (let i = 0; i <= this.n; i++) {
      const a = ((i % this.n) / this.n) * Math.PI * 2;
      const rough = 1 + 0.25 * Math.sin(a * 13 + ring.r) + 0.15 * Math.sin(a * 29);
      this.rows.forEach(([out, up], j) => {
        const r = Math.max(0, ring.r + out);
        const [x, z] = [ring.at[0] + Math.sin(a) * r, ring.at[1] + Math.cos(a) * r];
        const y = floor(x, z) + (up > 0 ? up * high * rough : up);
        pos.setXYZ(i * this.rows.length + j, x, y, z);
      });
    }
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/** The dark under a body: the sun's own shadows fall only close round you. */
function shade(wide: number, long: number): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(1, 40),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p; void main() {
        p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 p; void main() {
        gl_FragColor = vec4(0.09, 0.025, 0.01, 0.62 * smoothstep(0.0, 0.75, 1.0 - length(p))); }`,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.12, 0.3);
  m.scale.set(wide, long, 1);
  return m;
}

/** Where a camera stands, what it looks at, and how wide it sees. */
export interface Shot {
  at: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
}

export class TantrumView {
  readonly group = new THREE.Group();
  readonly lobster: ReturnType<typeof buildLobster>;
  readonly emperor: ReturnType<typeof buildEmperor>;
  readonly tracks: Tracks;
  /** Not in his group: it still stands when he is gone. */
  readonly blast = new FarBlast();
  private swell = new Swell();
  /** The dark under his feet. */
  private under = shade(1.3, 1.3);
  private came: { claws: Trail; tail: Trail; next: number } | null = null;
  private goes: { claws: Trail; tail: Trail; feet: Trail } | null = null;
  private wrote = false;
  private of: Vec2[] | null = null;
  private step = 0;
  private stomp = 0;
  private pace = 0;
  private rear = 0;
  private slump = 0;
  private yaw = 0;

  constructor(
    env: THREE.Texture | null,
    sand: (x: number, z: number) => number | null,
    phone: boolean,
  ) {
    this.lobster = buildLobster(env);
    this.lobster.group.scale.setScalar(LOBSTER_SIZE);
    this.emperor = buildEmperor(env);
    for (const { group } of [this.lobster, this.emperor])
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const m = o.material as THREE.Material;
        if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
      });
    this.tracks = new Tracks(phone ? 900 : 1600, sand, STAY);
    this.lobster.group.add(shade(3.3, 4.4));
    this.group.add(this.under, this.lobster.group, this.swell.mesh, this.tracks.mesh);
    this.group.visible = false;
  }

  private trails() {
    return {
      claws: new Trail(this.tracks, 'paw', 1.5, 1.7),
      tail: new Trail(this.tracks, 'tail', 1),
      feet: new Trail(this.tracks, 'boot', 0.9, 0.3),
      next: 0,
    };
  }

  /** What he left in the sand, laid as you come near it, and what he leaves now. */
  private lay(b: Boss, you: Vec2) {
    if (this.of !== b.trail) {
      this.of = b.trail;
      this.came = this.trails();
      this.goes = this.trails();
      this.wrote = false;
    }
    const [came, goes] = [this.came, this.goes];
    if (!came || !goes) return;
    const close = (p: Vec2) => Math.hypot(p[0] - you[0], p[1] - you[1]) < SHOWS;
    while (came.next < b.trail.length && close(b.trail[came.next])) {
      const [x, z] = b.trail[came.next++];
      came.claws.go(x, z, true);
      came.tail.go(x, z, true);
    }
    if (!this.wrote && close(b.words.at)) {
      this.wrote = true;
      // Gone over twice, so that it is deep.
      for (const line of writing(b.words.at, b.words.yaw))
        for (const mark of ['furrow', 'furrow', 'tail'] as const) {
          const pen = new Trail(this.tracks, mark, mark === 'tail' ? 1 : 1.5);
          line.slice(1).forEach((to, i) => {
            const from = line[i];
            for (let k = 0; k <= 4; k++)
              pen.go(
                from[0] + ((to[0] - from[0]) * k) / 4,
                from[1] + ((to[1] - from[1]) * k) / 4,
                true,
              );
          });
        }
    }
    const down = b.phase !== 'foot' && b.phase !== 'beaten' && close(b.lobster.pos);
    goes.claws.go(...b.lobster.pos, down);
    goes.tail.go(...b.lobster.pos, down);
    if (b.man) goes.feet.go(...b.man.pos, b.act === 'chase');
  }

  update(b: Boss | null, you: Vec2, t: number, dt: number, floor: Floor) {
    this.group.visible = !!b;
    if (!b) return;
    this.lay(b, you);
    this.tracks.update(dt);
    this.swell.update(b.ring, floor);
    const { lobster: c, man } = b;
    const L = this.lobster;
    const E = this.emperor;
    L.group.visible = !man || (b.phase === 'thrown' && b.since < THROWN.gone);
    const speed = b.phase === 'thrown' ? 20 : Math.abs(b.pace);
    this.step += (Math.sign(b.pace || 1) * speed * dt * Math.PI) / STRIDE;
    this.pace = near(this.pace, Math.min(1, speed / 9), 6, dt);
    const buck = b.phase === 'thrown' && b.since < THROWN.buck;
    const up = b.act === 'wind' || b.act === 'raise' || buck;
    this.rear = near(this.rear, up ? 1 : b.act === 'charge' ? 0.35 : 0, up ? 7 : 14, dt);
    this.slump = near(this.slump, b.act === 'spent' ? 1 : 0, 9, dt);
    if (L.group.visible) {
      const hop = buck ? 1.6 * Math.abs(Math.sin((b.since / THROWN.buck) * Math.PI * 2)) : 0;
      // It dances under him: up and down, and from side to side.
      const beat = b.act === 'dance' ? Math.sin((t / BEAT) * Math.PI * 2) : 0;
      stand(L.group, c.pos, c.y + hop + 0.12 * Math.abs(beat), c.yaw, floor, 2.5);
      L.group.rotateZ(0.035 * beat);
      if (buck) L.group.rotateX(0.5 * Math.sin((b.since / THROWN.buck) * Math.PI * 4));
      L.update(t, { step: this.step, pace: this.pace, rear: this.rear, slump: this.slump });
    }
    const seat = man ? this.group : L.saddle;
    if (E.group.parent !== seat) {
      seat.add(E.group);
      E.group.rotation.set(0, 0, 0);
      E.group.position.set(0, 0, 0);
      E.group.scale.setScalar(man ? EMPEROR_SIZE : EMPEROR_SIZE / LOBSTER_SIZE);
    }
    this.under.visible = !!man;
    if (man) {
      stand(this.under, man.pos, floor(...man.pos) + 0.1, 0, floor, 1);
      this.under.rotateX(-Math.PI / 2);
      this.stomp += (b.pace * dt * Math.PI) / STOMP;
      this.yaw = man.yaw;
      E.group.position.set(man.pos[0], man.y, man.pos[1]);
      E.group.rotation.set(0, this.yaw, 0, 'YXZ');
      const mood = b.act === 'flee' ? 'fly' : (b.act as 'fly' | 'dazed' | 'chase' | 'dance');
      E.update(t, { mood, since: b.t, step: this.stomp, pace: Math.min(1, b.pace / 9) });
    } else {
      const mood = moodOn(b.act, b.t);
      E.update(t, { mood, since: b.t, step: this.step, pace: this.pace });
      // Hit, he jolts in the saddle.
      E.group.rotation.set(-0.25 * c.hurt, 0, 0);
    }
  }

  /** Far off, right behind him as the standoff's first shot sees him. */
  blow(b: Boss, you: Vec2, floor: Floor, tall: boolean) {
    const [x, z] = bossFoe(b).pos;
    const way = Math.atan2(x - you[0], z - you[1]) - (tall ? 0.06 : 0.115);
    const at = new THREE.Vector3(x + Math.sin(way) * FAR.off, 0, z + Math.cos(way) * FAR.off);
    this.blast.go(at.setY(floor(x, z) - FAR.deep), FAR.tall);
  }

  /** The camera on him, in the standoff and as he falls, or null when the ride's own follows you. */
  shot(b: Boss | null, you: { pos: Vec2; y: number }, floor: Floor, tall: boolean): Shot | null {
    if (!b || !watching(b)) return null;
    const over = (p: THREE.Vector3, up: number) => {
      p.y = Math.max(p.y, floor(p.x, p.z) + up);
      return p;
    };
    if (b.phase === 'hunt') {
      // Through a long lens, from your side: far off, all by himself, he dances.
      const { pos, y } = b.lobster;
      const way = new THREE.Vector3(you.pos[0] - pos[0], 0, you.pos[1] - pos[1]).normalize();
      const look = new THREE.Vector3(pos[0], y + 3.7, pos[1]);
      const at = look.clone().addScaledVector(way, 46 - (DANCE.show - (b.show ?? 0)) * 2);
      return { at: over(at.setY(y + 1.8), 1), look, fov: tall ? 18 : 12.5 };
    }
    if (b.phase !== 'stare') {
      const foe = b.man ?? b.lobster;
      const look = new THREE.Vector3(foe.pos[0], foe.y + 2, foe.pos[1]);
      if (b.phase === 'beaten') {
        const a = foe.yaw + 0.35;
        const way = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
        const at = look.clone().addScaledVector(way, 10 - b.since);
        return { at: over(at.setY(foe.y + 2.4), 1), look, fov: tall ? 52 : 36 };
      }
      // From the side of his flight, turning with him.
      const [x, z] = b.man?.from ?? foe.pos;
      const [s, c] = b.dir;
      const at = new THREE.Vector3(x + s * 7 + c * 17, foe.y, z + c * 7 - s * 17);
      return { at: over(at.setY(floor(at.x, at.z) + 2.2), 1), look, fov: tall ? 62 : 42 };
    }
    const Y = new THREE.Vector3(you.pos[0], you.y, you.pos[1]);
    const H = new THREE.Vector3(b.lobster.pos[0], b.lobster.y, b.lobster.pos[1]);
    const u = H.clone().sub(Y).setY(0).normalize();
    const n = new THREE.Vector3(u.z, 0, -u.x);
    const wide = tall ? 1.55 : 1;
    // Its first three shots take 5 s, the last one what is left.
    const k = b.since / 5;
    const from = (o: THREE.Vector3, along: number, side: number, up: number) => {
      const p = o.clone().addScaledVector(u, along).addScaledVector(n, side);
      p.y = Math.max(o.y + up, floor(p.x, p.z) + 0.7);
      return p;
    };
    if (k < 0.36) {
      // Low in the sand behind you: he comes up over your shoulder.
      const at = from(Y, -24 + 5 * k, tall ? 3.4 : 6.5, 1.7);
      return {
        at,
        look: from(H, 0, 0, 2.6)
          .lerp(Y, 0.12)
          .setY(H.y + 2.4),
        fov: 17 * wide,
      };
    }
    if (k < 0.62) {
      const head = this.emperor.head.getWorldPosition(new THREE.Vector3());
      const at = head
        .clone()
        .addScaledVector(u, -6.5 + (k - 0.36) * 4)
        .addScaledVector(n, 1.4);
      at.y = head.y - 0.7;
      return { at, look: head, fov: 19 * wide };
    }
    if (k >= 1) {
      // Low before him, his crabs in a row, and the whole sky burning behind them.
      const at = from(H, tall ? -21 : -17 + (k - 1) * 2, tall ? 1.5 : 3, 0.9);
      return { at, look: from(H, 0, tall ? 0 : -1, 5.4), fov: 44 * wide };
    }
    // From behind his crabs, down the line of claws to you.
    const at = from(H, 21 - (k - 0.62) * 5, tall ? 3.5 : 7, 2.6);
    return { at, look: from(Y, 8, 0, 2.2), fov: 32 * wide };
  }

  dispose() {
    this.lobster.dispose();
    this.emperor.dispose();
    this.tracks.dispose();
    this.blast.dispose();
    disposeAll(this.under);
    this.swell.mesh.geometry.dispose();
    this.swell.mesh.material.dispose();
  }
}
