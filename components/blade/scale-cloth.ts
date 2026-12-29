/**
 * What the living lizard men wear (docs/specs/drive-blade.md): a leather belt and a strap over the
 * chest, bracers, cloth wound round the shins, a worn copper guard on one shoulder, and a long cloth
 * before and behind. Desert warriors: no plates of armour, no hoods, no masks.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { V3 } from '@/lib/art/blade-moves';
import { heldBy, type Lump, onto } from '@/lib/art/flesh';
import type { LancerKind } from './scale-skin';

const TAU = Math.PI * 2;
const CLOTH: Record<LancerKind, { cloth: string; edge: string; leather: string }> = {
  hunter: { cloth: '#6e3323', edge: '#a87f4a', leather: '#5e3a22' },
  stalker: { cloth: '#94734a', edge: '#5e2c1e', leather: '#4c2e1e' },
};
const HIDE = '#a87a4c';

type Worn = { geo: THREE.BufferGeometry; metal: boolean };

/** Holds a shape to the bones that hold the skin under it. */
function fasten(
  geo: THREE.BufferGeometry,
  lumps: Lump[],
  colour: string | ((u: number) => string),
) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const index = new Uint16Array(p.count * 4);
  const weight = new Float32Array(p.count * 4);
  const tint = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    heldBy(lumps, [p.getX(i), p.getY(i), p.getZ(i)]).forEach(([b, w], n) => {
      index[i * 4 + n] = b;
      weight[i * 4 + n] = w;
    });
    c.set(typeof colour === 'string' ? colour : colour(uv.getY(i))).toArray(tint, i * 3);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', p);
  out.setAttribute('normal', g.attributes.normal);
  out.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  out.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
  out.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  return out;
}

/** A band laid on the skin: `ray(a, w)` is a point outside it, `thick` how far it stands off. */
function band(
  lumps: Lump[],
  ray: (a: number, w: number) => V3,
  thick: (a: number, w: number) => number,
  cells: [number, number] = [48, 6],
) {
  const g = new THREE.PlaneGeometry(1, 1, ...cells);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) + 0.5) * TAU;
    const w = p.getY(i) * 2;
    // Its two edges are turned in to the skin.
    p.setXYZ(i, ...onto(lumps, ray(a, w), Math.abs(w) > 0.99 ? -0.004 : thick(a, w)));
  }
  g.computeVertexNormals();
  return g;
}

/** Round a rod from `a` to `b` of the body, between two shares of its length. */
const round =
  (a: V3, b: V3, from: number, to: number, r: number) =>
  (turn: number, w: number): V3 => {
    const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const x = new THREE.Vector3(0, 0, 1).cross(d).normalize();
    const z = d.clone().normalize().cross(x);
    const t = from + ((to - from) * (w + 1)) / 2;
    const p = new THREE.Vector3(...a).addScaledVector(d, t);
    // The other way round for one that points down, so its outside is out.
    p.addScaledVector(x, Math.cos(-turn) * r).addScaledVector(z, Math.sin(-turn) * r);
    return [p.x, p.y, p.z];
  };

/** Everything that lies on the skin, in one piece of cloth and leather and one of metal. */
export function dressed(
  kind: LancerKind,
  trunk: Lump[],
  all: Lump[],
  env: THREE.Texture | null,
): { geo: THREE.BufferGeometry; mat: THREE.Material }[] {
  const { cloth, edge, leather } = CLOTH[kind];
  const worn: Worn[] = [];
  const add = (
    geo: THREE.BufferGeometry,
    lumps: Lump[],
    colour: string | ((u: number) => string),
    metal = false,
  ) => worn.push({ geo: fasten(geo, lumps, colour), metal });
  const hem = (c: string) => (u: number) => (u < 0.14 || u > 0.86 ? edge : c);

  // The belt, broad, and a narrow one over it that has slipped to one side.
  const belt =
    (y: number, h: number, tip: number) =>
    (a: number, w: number): V3 => [
      Math.sin(a) * 0.24,
      y + w * h + tip * Math.sin(a),
      Math.cos(a) * 0.2,
    ];
  add(
    band(trunk, belt(0.045, 0.034, 0), () => 0.013),
    all,
    leather,
  );
  add(
    band(trunk, belt(0.03, 0.012, -0.022), () => 0.021),
    all,
    HIDE,
  );
  const buckle = onto(trunk, [0, 0.045, 0.2], 0.018);
  add(new THREE.TorusGeometry(0.03, 0.0065, 8, 24).translate(...buckle), trunk, '#c48a58', true);

  // The strap: over the right shoulder, down to the left hip.
  const [cos, sin] = [Math.cos(0.72), Math.sin(0.72)];
  const strap = (a: number, w: number): V3 => {
    const along = Math.cos(a) * 0.34;
    const off = w * 0.03;
    return [
      0.02 - along * cos * 0.75 + off * sin,
      0.3 + along * sin * 0.82 + off * cos,
      Math.sin(a) * 0.24,
    ];
  };
  add(
    band(all, strap, () => 0.013, [96, 6]),
    all,
    leather,
  );
  // Teeth of whatever it has beaten, along the strap.
  const skewer: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const at = onto(all, strap(0.95 + i * 0.24, 0), 0.02);
    skewer.push(
      new THREE.ConeGeometry(0.0075, 0.034, 8)
        .rotateX(Math.PI)
        .translate(at[0], at[1] - 0.012, at[2]),
    );
  }
  add(mergeGeometries(skewer), all, '#e6c79c');

  const rods = (bone: number) => all.filter((l) => l.bone === bone && l.b);
  for (const i of [0, 1]) {
    // Bracers: leather wound round the forearm.
    const [, fore] = rods(4 + i * 4 + 2);
    const own = all.filter((l) => l.bone >= 4 + i * 4 && l.bone < 8 + i * 4);
    if (fore?.b)
      add(
        band(
          own,
          round(fore.a, fore.b, 0.42, 0.92, 0.07),
          (a, w) => 0.006 + 0.004 * Math.abs(Math.sin(w * 8 + a / 2)),
          [28, 22],
        ),
        own,
        (u) => (u < 0.1 || u > 0.9 ? HIDE : leather),
      );
    // Cloth round the shins, from the ankle up.
    const [shin] = rods(12 + i * 4 + 2);
    const low = all.filter((l) => l.bone >= 12 + i * 4 && l.bone < 16 + i * 4);
    if (shin?.b)
      add(
        band(
          low,
          round(shin.a, shin.b, 0.5, 0.93, 0.08),
          (a, w) => 0.006 + 0.006 * Math.abs(Math.sin(w * 9 + a)),
          [28, 24],
        ),
        low,
        hem(cloth),
      );
  }

  if (kind === 'hunter') {
    // A scarf wound twice round the neck, its folds uneven.
    for (const [y, r, tip] of [
      [0.545, 0.024, 0.02],
      [0.585, 0.02, -0.012],
    ]) {
      const g = new THREE.TorusGeometry(1, 0.3, 10, 48);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [x, z, up] = [p.getX(i), p.getY(i), p.getZ(i)];
        const a = Math.atan2(x, z);
        const out = Math.hypot(x, z) - 1;
        const fold = 1 + 0.16 * Math.sin(a * 5 + y * 60) + 0.1 * Math.sin(a * 11);
        const at = onto(
          trunk,
          [Math.sin(a) * 0.2, y + tip * Math.cos(a), Math.cos(a) * 0.2],
          0.012,
        );
        const k = (r / 0.3) * fold;
        p.setXYZ(
          i,
          at[0] + Math.sin(a) * out * k,
          at[1] + up * k * 1.25,
          at[2] + Math.cos(a) * out * k,
        );
      }
      g.computeVertexNormals();
      add(g, all, cloth);
    }
  } else {
    // Beads and a feather on a cord.
    const beads: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU;
      const at = onto(
        trunk,
        [Math.sin(a) * 0.22, 0.52 - 0.05 * Math.cos(a) - 0.02, Math.cos(a) * 0.2],
        0.008,
      );
      beads.push(new THREE.SphereGeometry(i % 5 === 0 ? 0.0135 : 0.0095, 10, 8).translate(...at));
    }
    add(mergeGeometries(beads), all, '#d9a45c');
  }

  // One shoulder in worn copper: three lapping leaves, on the arm, so it lifts with it.
  const [cap] = rods(4);
  if (cap?.b) {
    const d = new THREE.Vector3(...cap.b).sub(new THREE.Vector3(...cap.a)).normalize();
    const arm = all.filter((l) => l.bone === 4);
    for (const n of [0, 1, 2]) {
      const g = new THREE.SphereGeometry(1, 28, 10, 0, TAU, 0, 1.12);
      const r = cap.r0 * (1.24 - n * 0.09);
      g.scale(r, r * 0.92, r);
      const tilt = new THREE.Vector3(d.x * 1.05, 0.62 - n * 0.42, 0).normalize();
      g.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tilt),
      );
      const at = new THREE.Vector3(...cap.a).addScaledVector(d, n * 0.045);
      g.translate(at.x, at.y, at.z);
      add(g, arm, n % 2 ? '#a86c42' : '#c48a58', true);
    }
  }

  const soft = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    envMap: env,
    side: THREE.DoubleSide,
  });
  const metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.85,
    envMap: env,
    side: THREE.DoubleSide,
  });
  return [false, true].map((m) => ({
    geo: mergeGeometries(worn.filter((w) => w.metal === m).map((w) => w.geo)),
    mat: m ? metal : soft,
  }));
}

const [COLS, ROWS] = [8, 12];

/** The long cloth before and behind: it hangs from the belt, swings, and lies over a lifted knee. */
export class Loin {
  readonly group = new THREE.Group();
  private sheets: {
    mesh: THREE.Mesh;
    side: 1 | -1;
    long: number;
    wide: number;
    bow: number;
    v: number;
  }[] = [];
  private t = 0;

  constructor(kind: LancerKind, env: THREE.Texture | null) {
    const { cloth, edge } = CLOTH[kind];
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      envMap: env,
      side: THREE.DoubleSide,
    });
    for (const side of [1, -1] as const) {
      const g = new THREE.PlaneGeometry(1, 1, COLS, ROWS);
      const n = g.attributes.position.count;
      const tint = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / (COLS + 1));
        const col = i % (COLS + 1);
        const rim = row > ROWS - 3 && row < ROWS;
        const c = new THREE.Color(rim || col === 0 || col === COLS ? edge : cloth);
        c.multiplyScalar(0.88 + 0.16 * Math.sin(col * 2.3)).toArray(tint, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(tint, 3));
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      mesh.name = side > 0 ? 'front cloth' : 'back cloth';
      this.group.add(mesh);
      const long = (kind === 'hunter' ? 0.46 : 0.56) * (side > 0 ? 1 : 0.8);
      this.sheets.push({ mesh, side, long, wide: side > 0 ? 0.2 : 0.18, bow: 0, v: 0 });
    }
    this.step(0, [new THREE.Vector3(0.1, -0.45, 0), new THREE.Vector3(-0.1, -0.45, 0)]);
  }

  /** `knees`: where they are, seen from the hips. */
  step(dt: number, knees: THREE.Vector3[]) {
    this.t += dt;
    for (const s of this.sheets) {
      const out = Math.max(
        ...knees.map((k) => Math.atan2(k.z * s.side, Math.max(0.12, -k.y + 0.1))),
      );
      // The back one hangs over the root of the tail.
      const want = Math.max(
        s.side > 0 ? 0.05 : 0.5,
        Math.min(1.35, out * (s.side > 0 ? 0.92 : 0.8)),
      );
      s.v += ((want - s.bow) * 90 - s.v * 11) * Math.min(dt, 1 / 30);
      s.bow += s.v * Math.min(dt, 1 / 30);
      if (s.bow < want - 0.12) s.bow = want - 0.12;
      const p = s.mesh.geometry.attributes.position as THREE.BufferAttribute;
      const l = s.long / ROWS;
      let [y, z] = [0.03, 0.118];
      for (let r = 0; r <= ROWS; r++) {
        const u = r / ROWS;
        if (r > 0) {
          // Bent out near the belt, falling straighter toward the hem.
          const a = s.bow * (1 - 0.75 * u * u) + 0.05 * Math.sin(this.t * 2.3 - u * 4) * u;
          y -= Math.cos(a) * l;
          z += Math.sin(a) * l;
        }
        for (let c = 0; c <= COLS; c++) {
          const x = (c / COLS) * 2 - 1;
          const fold = 0.011 * Math.sin(x * 6 + 1) * u - 0.03 * x * x * (1 - u * 0.6);
          p.setXYZ(
            r * (COLS + 1) + c,
            (x * s.wide * (0.92 + 0.12 * u)) / 2,
            y,
            (z + fold) * s.side,
          );
        }
      }
      p.needsUpdate = true;
      s.mesh.geometry.computeVertexNormals();
    }
  }
}
