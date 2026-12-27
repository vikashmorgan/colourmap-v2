/**
 * Jackets and coats (docs/specs/drive-pirates.md), always worn open. Asked 2026-12-26: "cool jackets
 * … open jackets. Without the buttons being buttoned." One pattern: a body open down the front, turned
 * edges, broad lapels, a collar turned up behind the head, and two sleeves.
 */

import * as THREE from 'three';
import { body, egg, Hose, rod, type Solid, sheet, smooth, V } from '@/components/dali/solids';
import { mesh, type Paint } from './paint';

/** How a jacket is cut. */
export interface Cut {
  /** Where it ends (m over the floor), and how far a long one stands out there (0 to 1). */
  hem: number;
  flare: number;
  wide: [number, number][];
  /** How far round from the middle of the front it begins: it always stands open. */
  gap: (y: number) => number;
  /** How much wider the cuffs are; how high the collar stands. */ sleeve: number;
  collar: number;
  /** How deep the chest under it is, by its width. */ deep?: number;
  /** How thick the arms in it are, 1 for a man. */ arm?: number;
  /** Slit up the back to here, for a tail. */ vent?: number;
}
export interface Cloth {
  skin: THREE.Material;
  lining: THREE.Material;
  trim: THREE.Material;
}
/** An arm: its shoulder, its elbow, and where the sleeve ends. */
export type Arm = [THREE.Vector3, THREE.Vector3, THREE.Vector3];
/** What stands in the way under a coat at a height: points x, z round the legs. */
export type Room = (y: number) => [number, number][];

const STEP = 0.02;
/** The room the pieces of two legs take, as they are; `more` is how far the cloth keeps off them. */
export function roomFor(legs: THREE.Object3D[], more = 0.016): Room {
  const at = new Map<number, [number, number][]>();
  const v = V(0, 0, 0);
  for (const leg of legs) {
    leg.updateWorldMatrix(true, true);
    leg.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        const k = Math.round(v.y / STEP);
        const row = at.get(k) ?? [];
        if (!row.length) at.set(k, row);
        row.push([v.x, v.z]);
      }
    });
  }
  // Only the outermost of each height are kept, pushed out all round.
  const rows = new Map<number, [number, number][]>();
  for (const [k, row] of at)
    rows.set(
      k,
      Array.from({ length: 32 }, (_, i) => {
        const [c, s] = [Math.cos((i / 32) * 2 * Math.PI), Math.sin((i / 32) * 2 * Math.PI)];
        let best = row[0];
        for (const q of row) if (q[0] * s + q[1] * c > best[0] * s + best[1] * c) best = q;
        return [best[0] + s * more, best[1] + c * more];
      }),
    );
  // Cloth is stiff: it feels a knee a little above and below it.
  return (y) => {
    const k = Math.round(y / STEP);
    return [-2, -1, 0, 1, 2].flatMap((d) => rows.get(k + d) ?? []);
  };
}

/** How far out the tightest cloth round some points is, `a` round from the front of `z0`. */
function drape(points: [number, number][], z0: number) {
  const p = points
    .map(([x, z]): [number, number] => [x, z - z0])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (all: [number, number][]) => {
    const h: [number, number][] = [];
    for (const q of all) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2], h[h.length - 1]];
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(q);
    }
    return h.slice(0, -1);
  };
  const hull = [...half(p), ...half([...p].reverse())];
  return (a: number) => {
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    let far = 0;
    hull.forEach((q, i) => {
      const n = hull[(i + 1) % hull.length];
      const [ex, ez] = [n[0] - q[0], n[1] - q[1]];
      const det = ex * dz - ez * dx;
      if (Math.abs(det) < 1e-9) return;
      const u = (q[1] * dx - q[0] * dz) / det;
      const t = (ex * q[1] - ez * q[0]) / det;
      if (u >= -1e-6 && u <= 1 + 1e-6 && t > far) far = t;
    });
    return far;
  };
}

/** Sews it onto `g`; gives back where on it a point at an angle and a height is. */
export function jacket(
  g: THREE.Group,
  p: Paint,
  cut: Cut,
  { skin, lining, trim }: Cloth,
  arms: Arm[],
  room?: Room,
) {
  const curve = new THREE.SplineCurve(cut.wide.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(
    120,
  );
  const wide = (y: number) => {
    const i = curve.findIndex((p) => p.y >= y);
    if (i < 0) return curve[120].x;
    if (i === 0) return curve[0].x;
    const [a, b] = [curve[i - 1], curve[i]];
    return a.x + ((b.x - a.x) * (y - a.y)) / Math.max(1e-6, b.y - a.y);
  };
  const hangs = new Map<number, (a: number) => number>();
  const on = (a: number, y: number, off = 0) => {
    const long = smooth(1.0, 0.5, y) * cut.flare;
    const fold =
      1 +
      0.07 * long * Math.sin(a * 9 + 1) +
      0.008 * Math.sin(y * 60 + Math.sin(a * 3) * 2) * smooth(1.35, 1.1, y);
    const r = wide(y) * fold + off;
    const sq = 1 + 0.26 * smooth(1.3, 1.5, y) * (1 - smooth(1.55, 1.64, y));
    const at = V(
      Math.sin(a) * r * sq,
      y,
      Math.cos(a) * r * ((cut.deep ?? 0.72) + 0.1 * long) - 0.005 - 0.01 * smooth(1.2, 1.5, y),
    );
    // Below the belt it hangs over the legs, never through them.
    if (!room || y > 0.98) return at;
    let far = hangs.get(y);
    if (!far) {
      const bare = Array.from({ length: 48 }, (_, i): [number, number] => {
        const b = (i / 48) * Math.PI * 2;
        return [
          Math.sin(b) * wide(y),
          Math.cos(b) * wide(y) * ((cut.deep ?? 0.72) + 0.1 * long) - 0.005,
        ];
      });
      far = drape([...bare, ...room(y)], -0.005);
      hangs.set(y, far);
    }
    const flat = Math.hypot(at.x, at.z + 0.005);
    const out =
      far(Math.atan2(at.x, at.z + 0.005)) + off + 0.005 * long * (1 + Math.sin(a * 9 + 1));
    const k = 1 + (Math.max(0, out - flat) * smooth(0.98, 0.9, y)) / flat;
    return at.set(at.x * k, y, (at.z + 0.005) * k - 0.005);
  };
  const metres = (geo: THREE.BufferGeometry, f: (u: number, v: number) => [number, number]) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ...f(uv.getX(i), uv.getY(i)));
    return geo;
  };
  const top = 1.625;
  const [R, A] = p.fine ? [64, 60] : [30, 24];
  /** Half of the slit up the back, as an angle: nothing over its top. */
  const slit = (y: number) => (cut.vent ? 0.34 * smooth(cut.vent, cut.vent - 0.3, y) : 0);
  // In two halves that meet down the back.
  for (const s of [-1, 1]) {
    const shell = (off: number) =>
      sheet(
        Array.from({ length: R + 1 }, (_, i) => {
          const y = cut.hem + ((top - cut.hem) * i) / R;
          const [from, to] = [cut.gap(y), Math.PI - slit(y)];
          const line = Array.from({ length: A + 1 }, (_, j) =>
            on(s * (from + ((to - from) * j) / A), y, off),
          );
          return s > 0 ? line : line.reverse();
        }),
      );
    mesh(
      metres(shell(0), (u, v) => [(s > 0 ? u : u - 1) * 0.64, v * (top - cut.hem)]),
      skin,
      g,
    );
    mesh(shell(-0.012), lining, g);
  }
  // Turned edges: down both fronts and round the hem.
  for (const s of [-1, 1]) {
    const line = Array.from({ length: 40 }, (_, i) => {
      const y = cut.hem + ((top - cut.hem) * i) / 39;
      return on(s * cut.gap(y), y, -0.005);
    });
    mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(line),
        p.fine ? 70 : 30,
        0.0075,
        p.fine ? 8 : 5,
      ),
      trim,
      g,
    );
    // The lapel: a broad fold with a sharp point, over the chest.
    const low = 1.12,
      high = 1.61;
    const ys = Array.from(
      { length: p.fine ? 44 : 18 },
      (_, i) => low + ((high - low) * i) / (p.fine ? 43 : 17),
    );
    const lap = sheet(
      [0, 0.25, 0.5, 0.75, 1].map((u) =>
        ys.map((y) => {
          const k = (y - low) / (high - low);
          const w =
            0.01 +
            0.135 *
              Math.sin(Math.min(1, k * 1.18) * Math.PI * 0.5) *
              (k > 0.86 ? 1 - (k - 0.86) * 5.5 : 1);
          return on(
            s * (cut.gap(y) + (u * w) / wide(y)),
            y + u * 0.02 * k,
            0.012 + 0.02 * Math.sin(Math.min(1, u * 1.2) * Math.PI),
          );
        }),
      ),
    );
    mesh(
      metres(lap, (u, v) => [v * 0.13, u * 0.5]),
      skin,
      g,
    );
    const edge = ys.map((y, i) => {
      const at = lap.attributes.position;
      const n = 4 * ys.length + i;
      return V(at.getX(n), at.getY(n), at.getZ(n));
    });
    mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(edge),
        p.fine ? 60 : 24,
        0.0045,
        p.fine ? 6 : 4,
      ),
      trim,
      g,
    );
  }
  for (const s of [-1, 1]) {
    const [from, to] = [cut.gap(cut.hem), Math.PI - slit(cut.hem)];
    const hem = Array.from({ length: 45 }, (_, j) =>
      on(s * (from + ((to - from) * j) / 44), cut.hem, -0.005),
    );
    // Round the hem, and up the slit.
    const vent = cut.vent ?? 0;
    for (let y = cut.hem + 0.04; y < vent; y += 0.04)
      hem.push(on(s * (Math.PI - slit(y)), y, -0.005));
    mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(hem),
        p.fine ? 110 : 44,
        0.0085,
        p.fine ? 8 : 5,
      ),
      trim,
      g,
    );
  }
  // The collar, turned up behind the head.
  const rows = [0, 0.15, 0.35, 0.6, 0.85, 1];
  const ring = (u: number) =>
    Array.from({ length: 81 }, (_, j) => {
      const o = 0.62;
      const a = o + ((Math.PI * 2 - 2 * o) * j) / 80;
      const back = smooth(0.6, 2.2, Math.min(a, Math.PI * 2 - a));
      const r = 0.135 + 0.05 * u + 0.02 * u * u * (1 - back);
      return V(
        Math.sin(a) * r * 1.12,
        1.585 + u * cut.collar * (0.62 + 0.38 * back),
        Math.cos(a) * r * 0.95 - 0.01,
      );
    });
  const col = metres(sheet(rows.map(ring)), (u, v) => [u * 0.95, v * cut.collar]);
  mesh(col, skin, g);
  mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(ring(1)),
      p.fine ? 100 : 40,
      0.0055,
      p.fine ? 8 : 5,
    ),
    trim,
    g,
  );
  // Sleeves.
  arms.forEach(([s, e, w], i) => {
    const L = s.distanceTo(e) + e.distanceTo(w);
    const fold = (u: number, a: number) =>
      0.007 * Math.exp(-(((u - 0.52) / 0.12) ** 2)) * Math.sin(u * 105 + Math.cos(a) * 1.7) +
      0.004 * smooth(0.75, 0.95, u) * Math.sin(u * 120 + Math.sin(a));
    const h = new Hose(
      p.fine ? 80 : 34,
      p.fine ? 28 : 14,
      (u, a) =>
        (cut.arm ?? 1) *
          (0.098 - 0.03 * smooth(0, 0.45, u) + cut.sleeve * smooth(0.5, 1, u)) *
          (0.35 + 0.65 * smooth(-0.01, 0.07, u)) +
        fold(u, a),
    );
    h.lay(
      [
        s.clone().add(V(i ? -0.05 : 0.05, 0.02, 0)),
        s
          .clone()
          .lerp(e, 0.3)
          .add(V(0, 0.006, 0)),
        s.clone().lerp(e, 0.88),
        e,
        e.clone().lerp(w, 0.12),
        e.clone().lerp(w, 0.6),
        w,
      ],
      V(0, 0, 1),
    );
    metres(h.geo, (u, v) => [u * 0.46, v * L]);
    mesh(h.geo, skin, g);
    const cuff = mesh(
      new THREE.TorusGeometry((0.066 + cut.sleeve) * (cut.arm ?? 1), 0.0075, 8, 40),
      trim,
      g,
    );
    cuff.position.copy(w);
    cuff.quaternion.setFromUnitVectors(V(0, 0, 1), w.clone().sub(e).normalize());
  });
  return on;
}

/** Where a horn plate sits: its place, the way it faces, the way it points, its size. */
export interface Scute {
  p: THREE.Vector3;
  n: THREE.Vector3;
  along: THREE.Vector3;
  k: number;
}
/** Raised horn plates, as on a crocodile's back. */
export function scutes(g: THREE.Group, mat: THREE.Material, at: Scute[]) {
  const line = [
    [0.027, -0.004],
    [0.0262, 0.004],
    [0.018, 0.0095],
    [0.0085, 0.021],
    [0.002, 0.0325],
    [0.0001, 0.034],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const x = V(0, 0, 0);
  const z = V(0, 0, 0);
  const turn = new THREE.Matrix4();
  for (const q of at) {
    x.crossVectors(q.n, q.along).normalize();
    z.crossVectors(x, q.n);
    const o = mesh(new THREE.LatheGeometry(line, 14).scale(0.9, 1, 1.25), mat, g);
    o.quaternion.setFromRotationMatrix(turn.makeBasis(x, q.n, z));
    o.position.copy(q.p);
    o.scale.setScalar(q.k);
  }
}
/** What long hair falls on: his shoulders, his back and the collar. */
export const over = (arms: THREE.Vector3[][], hem: number): Solid => {
  const p: [Solid, number][] = [
    [egg([0, 1.35, -0.01], [0.235, 0.36, 0.175]), 0],
    [rod([-0.25, 1.53, -0.01], [0.25, 1.53, -0.01], 0.095), 0.06],
    [rod([0, 1.0, -0.02], [0, hem, -0.02], 0.17, 0.2), 0.1],
  ];
  for (const [s, e] of arms) p.push([rod([s.x, s.y, s.z], [e.x, e.y, e.z], 0.1, 0.08), 0.04]);
  const c: Solid = (x, y, z) => {
    const an = Math.abs(Math.atan2(x, z));
    return Math.max(
      Math.hypot(x / 1.14, z / 0.97) - 0.183,
      y - 1.595 - 0.045 * smooth(0.5, 1.7, an),
    );
  };
  const b = body(p);
  return (x, y, z) => Math.min(b(x, y, z), c(x, y, z));
};
