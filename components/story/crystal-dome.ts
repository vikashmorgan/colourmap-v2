/**
 * The crystal domes of the lizard men (docs/specs/drive-story.md, "The camp"): copper crystal grown
 * over a frame, every pane cut like a stone, lit from inside. One drawing for all of them, whatever
 * their number, and one for the shards that hang over the chief's.
 */

import * as THREE from 'three';
import { AIR, AIR_GLSL } from '@/components/space/mars-air';

export interface Dome {
  /** The middle of its floor. */
  at: THREE.Vector3;
  /** Which way its door looks (a turn round y; 0 looks along +x). */
  turn: number;
  r: number;
  /** How high it is for its width: 1 is a half ball. */
  tall: number;
  /** How finely its frame is parted. */
  fine: number;
  seed: number;
}

type Tri = [THREE.Vector3, THREE.Vector3, THREE.Vector3];

/** Always the same number between 0 and 1 for the same place. */
const chance = (x: number, y: number, z: number, seed: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453;
  return n - Math.floor(n);
};

/** The door, in the dome's own sizes: how wide to each side and how high. */
export const DOOR = { wide: 0.36, high: 0.52 };

const grown = (d: Dome) => {
  const geo = new THREE.IcosahedronGeometry(1, d.fine);
  const p = geo.attributes.position;
  // Not quite regular, as nothing that grows is; the same corner moves the same way in every pane.
  const corner = (i: number) => {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4) / 1e4 + 0);
    const push = 1 + 0.07 * (chance(x, y, z, d.seed) - 0.5) * (1 + y);
    const side = 0.16 / (d.fine + 1);
    return new THREE.Vector3(
      x * push + side * (chance(y, z, x, d.seed) - 0.5),
      // A crystal points up a little at its crown.
      Math.max(-0.12, (y * push + 0.12 * Math.max(0, y) ** 4) * d.tall),
      z * push + side * (chance(z, x, y, d.seed) - 0.5),
    ).multiplyScalar(d.r);
  };
  const panes: Tri[] = [];
  for (let i = 0; i < p.count; i += 3) {
    if (p.getY(i) + p.getY(i + 1) + p.getY(i + 2) < -0.2) continue;
    panes.push([corner(i), corner(i + 1), corner(i + 2)]);
  }
  geo.dispose();
  return panes;
};

const middle = (t: Tri) =>
  new THREE.Vector3()
    .add(t[0])
    .add(t[1])
    .add(t[2])
    .multiplyScalar(1 / 3);

/** The panes that are there (the door and a few broken ones are not), and every edge of the frame
 * once, both in the dome's own space. */
export function domeParts(d: Dome): { panes: Tri[]; edges: [THREE.Vector3, THREE.Vector3][] } {
  const panes: Tri[] = [];
  const edges = new Map<string, [THREE.Vector3, THREE.Vector3]>();
  const key = (v: THREE.Vector3) =>
    v
      .toArray()
      .map((n) => n.toFixed(2))
      .join();
  for (const t of grown(d)) {
    const m = middle(t).divideScalar(d.r);
    if (m.x > 0.4 && Math.abs(m.z) < DOOR.wide && m.y < DOOR.high) continue;
    for (let i = 0; i < 3; i++) {
      const [a, b] = [t[i], t[(i + 1) % 3]];
      edges.set([key(a), key(b)].sort().join('/'), [a, b]);
    }
    // One in eleven has fallen in, low down more than high up.
    if (chance(m.x, m.y, m.z, d.seed + 3) > 0.91) continue;
    panes.push(t);
  }
  return { panes, edges: [...edges.values()] };
}

class Cutter {
  private pos: number[] = [];
  private nor: number[] = [];
  private home: number[] = [];
  private own: number[] = [];

  /** One flat face, standing in the glow of a lamp at `home` that reaches `reach`. */
  face(pts: THREE.Vector3[], out: THREE.Vector3, home: THREE.Vector3, reach: number, seed: number) {
    const n = new THREE.Vector3()
      .subVectors(pts[1], pts[0])
      .cross(new THREE.Vector3().subVectors(pts[2], pts[0]))
      .normalize();
    const turned = n.dot(out) < 0;
    if (turned) n.negate();
    const ring = turned ? [...pts].reverse() : pts;
    for (let i = 1; i < ring.length - 1; i++)
      for (const p of [ring[0], ring[i], ring[i + 1]]) {
        this.pos.push(p.x, p.y, p.z);
        this.nor.push(n.x, n.y, n.z);
        this.home.push(home.x, home.y, home.z, reach);
        this.own.push(seed);
      }
  }

  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('aHome', new THREE.Float32BufferAttribute(this.home, 4));
    g.setAttribute('aOwn', new THREE.Float32BufferAttribute(this.own, 1));
    return g;
  }
}

/** What the crystal is like: see-through copper, its lamp seen in it, the sky on its faces. */
const skin = () =>
  new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `attribute vec4 aHome; attribute float aOwn;
      varying vec3 vW; varying vec3 vN; varying vec4 vHome; varying float vOwn;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        vN = mat3(modelMatrix) * normal; vHome = vec4((modelMatrix * vec4(aHome.xyz, 1.0)).xyz, aHome.w); vOwn = aOwn;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; varying vec3 vN; varying vec4 vHome; varying float vOwn; ${AIR_GLSL}
      void main(){
        vec3 rd = normalize(vW - cameraPosition);
        vec3 n = normalize(vN); if (dot(n, rd) > 0.0) n = -n;
        float face = -dot(n, rd);
        // The lamp, seen through the stone: every face bends the look its own way, so it breaks up.
        vec3 look = normalize(rd - n * 0.34 + 0.22 * (vec3(fract(vOwn * 7.13), fract(vOwn * 3.71), fract(vOwn * 5.37)) - 0.5));
        vec3 to = vHome.xyz - vW;
        float along = max(dot(to, look), 0.0);
        float miss = length(to - look * along) / vHome.w;
        float beat = 0.9 + 0.1 * sin(uAirT * 0.9 + vHome.x);
        float heart = exp(-miss * miss * 9.0) * beat;
        float warm = exp(-miss * 1.7) * beat;
        // Growth lines and clouds inside it.
        vec3 q = (vW - vHome.xyz) / vHome.w * 6.0;
        float grain = airNoise(vec2(dot(q, vec3(0.8, 0.3, -0.5)) * 9.0, vOwn * 40.0));
        float cloud = airNoise(q.xy * 1.3 + vOwn * 9.0) * 0.6 + airNoise(q.zy * 3.1) * 0.4;
        float up = clamp((vW.y - vHome.y) / vHome.w, 0.0, 1.6);
        float pane = fract(vOwn * 11.0);
        vec3 stone = mix(vec3(0.30, 0.062, 0.022), vec3(0.80, 0.27, 0.085), clamp(cloud * 0.6 + 0.4 * pane, 0.0, 1.0));
        float cut = 0.35 + 0.65 * smoothstep(-0.4, 0.9, dot(n, normalize(vec3(uSun.x, 0.55, uSun.z))));
        vec3 c = stone * cut * (0.75 - 0.40 * uLate) * (0.86 + 0.28 * grain);
        // Its lamp shines out through it: gold low down, red copper toward the crown.
        vec3 lit = mix(vec3(1.0, 0.47, 0.13), vec3(0.86, 0.17, 0.035), smoothstep(0.05, 1.05, up));
        c += lit * (0.30 + 0.95 * warm) * (0.40 + 0.75 * pane + 0.45 * cloud) * (0.8 + 0.35 * grain);
        c += vec3(1.0, 0.62, 0.26) * heart * 0.75;
        float edge = 0.06 + 0.94 * pow(1.0 - clamp(face, 0.0, 1.0), 4.0);
        vec3 back = reflect(rd, n);
        c = mix(c, marsSky(back) * 1.25, edge * 0.7);
        c += vec3(1.0, 0.80, 0.55) * pow(max(dot(back, uSun), 0.0), 40.0) * (1.4 - 0.4 * uLate);
        float a = clamp(0.46 + 0.26 * cloud + 0.4 * edge + 0.22 * pane + 0.15 * warm, 0.0, 0.95);
        // Sand has blown up against its foot.
        float foot = smoothstep(0.55, 0.0, vW.y - (vHome.y - vHome.w * 0.3) - 0.5 * airNoise(vW.xz * 0.9));
        c = mix(c, vec3(0.42, 0.18, 0.08) * (1.0 - 0.45 * uLate), foot * 0.85); a = mix(a, 1.0, foot * 0.85);
        gl_FragColor = vec4(marsAir(c, vW), a);
      }`,
    transparent: true,
    side: THREE.DoubleSide,
    // The far wall first, then the near one, so each is seen through the other.
    forceSinglePass: false,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });

const inPlace = (d: Dome) =>
  new THREE.Matrix4().makeRotationY(d.turn).setPosition(d.at.x, d.at.y, d.at.z);

/** Every dome's crystal. */
export function crystalDomes(domes: Dome[]): THREE.Mesh {
  const cut = new Cutter();
  for (const d of domes) {
    const m = inPlace(d);
    const lamp = new THREE.Vector3(0, d.r * 0.3, 0).applyMatrix4(m);
    domeParts(d).panes.forEach((t) => {
      const mid = middle(t);
      const u = chance(mid.x, mid.y, mid.z, d.seed);
      const out = new THREE.Vector3()
        .subVectors(t[1], t[0])
        .cross(new THREE.Vector3().subVectors(t[2], t[0]))
        .normalize();
      if (out.dot(mid) < 0) out.negate();
      // Cut like a stone: a flat table over three slopes.
      const keep = 0.58 + 0.2 * u;
      const lift = t[0].distanceTo(t[1]) * (0.05 + 0.13 * u);
      const top = t.map((p) => mid.clone().lerp(p, keep).addScaledVector(out, lift));
      const [w, h] = [t, top].map((r) => r.map((p) => p.clone().applyMatrix4(m)));
      const way = out.clone().transformDirection(m);
      cut.face(h, way, lamp, d.r, u);
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        const side = way
          .clone()
          .multiplyScalar(0.6)
          .add(
            w[i].clone().add(w[j]).multiplyScalar(0.5).sub(mid.clone().applyMatrix4(m)).normalize(),
          );
        cut.face([w[i], w[j], h[j], h[i]], side, lamp, d.r, (u + 0.31 * (i + 1)) % 1);
      }
    });
  }
  const mesh = new THREE.Mesh(cut.done(), skin());
  mesh.renderOrder = 5;
  mesh.userData.domes = domes.length;
  return mesh;
}

/** Long shards that hang in the air in a slow, tilted ring, its middle at its own zero. */
export function hangingShards(n: number, r: number, size: number): THREE.Mesh {
  const cut = new Cutter();
  const zero = new THREE.Vector3(0, -r * 0.35, 0);
  for (let i = 0; i < n; i++) {
    const u = chance(i, 1, 2, 5);
    const a = ((i + 0.5 * u) / n) * Math.PI * 2;
    const at = new THREE.Vector3(Math.cos(a) * r, (u - 0.5) * r * 0.16, Math.sin(a) * r);
    const long = size * (0.55 + 0.9 * chance(i, 4, 1, 5));
    const wide = long * 0.17;
    const lean = new THREE.Quaternion().setFromEuler(
      new THREE.Euler((u - 0.5) * 0.5, a, (chance(i, 7, 3, 5) - 0.5) * 0.5),
    );
    const put = (x: number, y: number, z: number) =>
      new THREE.Vector3(x, y, z).applyQuaternion(lean).add(at);
    const ring = (y: number, k: number) =>
      Array.from({ length: 6 }, (_, j) => {
        const b = (j / 6) * Math.PI * 2;
        return put(Math.cos(b) * k * (j % 2 ? 1 : 0.8), y, Math.sin(b) * k);
      });
    const [low, high] = [ring(-long * 0.12, wide), ring(long * 0.28, wide * 0.86)];
    const [foot, tip] = [put(0, -long * 0.6, 0), put(wide * 0.2, long * 0.55, 0)];
    for (let j = 0; j < 6; j++) {
      const k = (j + 1) % 6;
      const out = low[j].clone().add(low[k]).multiplyScalar(0.5).sub(at);
      const own = (u + j * 0.17) % 1;
      cut.face([low[j], low[k], high[k], high[j]], out, zero, r * 2.2, own);
      cut.face([foot, low[k], low[j]], out, zero, r * 2.2, own);
      cut.face([tip, high[j], high[k]], out, zero, r * 2.2, own);
    }
  }
  const mesh = new THREE.Mesh(cut.done(), skin());
  mesh.renderOrder = 6;
  return mesh;
}
