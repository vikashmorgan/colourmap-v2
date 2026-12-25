/**
 * The hover ship's frames (docs/specs/drive-game.md, "Ship frames"): the hull's whole shape.
 *
 * 2026-12-17: "work on spaceships from drive app … to improve designs". The first ship was a lens
 * of a hull with a cone for a nose; these are smooth lofted bodies (one surface drawn through
 * cross-sections from nose to tail), each edged with a fine line of light in the fire's colour:
 *
 * - Manta: a flying wing, one flowing surface from a sharp nose to broad rounded wings, a raised
 *   spine down the middle and two small fins at the back.
 * - Dart: a slender needle fuselage with thin swept delta wings, canards at the nose and two fins
 *   leaning out at the tail.
 *
 * The Classic lens stays in components/drive/vehicles.ts. All frames keep the old ship's footprint
 * (nose ahead at about z 5.5, tail at z -0.4, the reactors' places) so every cockpit, core and
 * reactor fits on every frame.
 */

import * as THREE from 'three';

import type { FrameId, TailId } from '@/lib/art/drive-design';

/** One cross-section of a lofted body: half-width, height above and depth below its centre line. */
export interface Station {
  z: number;
  w: number;
  top: number;
  bot: number;
  y: number;
}

const spow = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;

/**
 * Resample control stations into `count` smooth ones (a Catmull-Rom through every value), so a
 * handful of numbers draws a flowing body with no kinks.
 */
export function smoothStations(ctrl: Station[], count: number): Station[] {
  const a = new THREE.CatmullRomCurve3(
    ctrl.map((s) => new THREE.Vector3(s.z, s.w, s.top)),
    false,
    'centripetal',
  );
  const b = new THREE.CatmullRomCurve3(
    ctrl.map((s) => new THREE.Vector3(s.z, s.bot, s.y)),
    false,
    'centripetal',
  );
  const out: Station[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const p = a.getPoint(t);
    const q = b.getPoint(t);
    out.push({
      z: p.x,
      w: Math.max(0, p.y),
      top: Math.max(0, p.z),
      bot: Math.max(0, q.y),
      y: q.z,
    });
  }
  return out;
}

/**
 * A closed surface through the stations (front to back), each a superellipse of exponent `n`
 * (2 an ellipse, higher squarer). The seam's normals are joined, so the surface reads as one piece.
 */
export function loft(stations: Station[], n = 2, seg = 48): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const e = 2 / n;
  const ring = seg + 1;
  for (const [i, s] of stations.entries()) {
    for (let j = 0; j <= seg; j++) {
      const th = (j / seg) * Math.PI * 2;
      const c = Math.cos(th);
      const sn = Math.sin(th);
      pos.push(s.w * spow(c, e), s.y + (sn >= 0 ? s.top : s.bot) * spow(sn, e), s.z);
      uv.push(j / seg, i / (stations.length - 1));
    }
  }
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * ring + j;
      const b = a + ring;
      // Front to back with +z forward: this winding faces outward.
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Join the seam (the first and last vertex of every ring sit at the same place).
  const nrm = g.getAttribute('normal') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < stations.length; i++) {
    const a = i * ring;
    const b = a + seg;
    v.set(nrm.getX(a) + nrm.getX(b), nrm.getY(a) + nrm.getY(b), nrm.getZ(a) + nrm.getZ(b));
    v.normalize();
    nrm.setXYZ(a, v.x, v.y, v.z);
    nrm.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/** The outer edge of a lofted body on one side (its widest line), as a curve for a light line. */
export function edgeCurve(stations: Station[], side: 1 | -1, lift = 0): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    stations.filter((s) => s.w > 0.02).map((s) => new THREE.Vector3(side * s.w, s.y + lift, s.z)),
  );
}

/** A fine line of light along a curve. */
function lightLine(curve: THREE.Curve<THREE.Vector3>, mat: THREE.Material, r = 0.018) {
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, r, 6, false), mat);
  m.renderOrder = 4;
  return m;
}

/** A flat fin: a thin rounded slab cut to a planform (in its own x-y plane). */
function fin(pts: [number, number][], thick: number, mat: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(...pts[0]);
  for (const p of pts.slice(1)) shape.lineTo(...p);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: true,
    bevelThickness: thick * 0.5,
    bevelSize: thick * 0.6,
    bevelSegments: 3,
    curveSegments: 4,
  });
  g.translate(0, 0, -thick / 2);
  return new THREE.Mesh(g, mat);
}

export interface FrameMats {
  paint: THREE.Material;
  dark: THREE.Material;
  trim: THREE.Material;
  /** The light lines' material (the ship recolours it with the fire). */
  light: THREE.Material;
}

/* ── Manta ─────────────────────────────────────────────────── */

const MANTA_WING: Station[] = [
  { z: 5.7, w: 0, top: 0, bot: 0, y: 0.42 },
  { z: 5.0, w: 0.45, top: 0.12, bot: 0.08, y: 0.42 },
  { z: 3.9, w: 1.05, top: 0.18, bot: 0.12, y: 0.44 },
  { z: 2.6, w: 1.95, top: 0.16, bot: 0.1, y: 0.47 },
  { z: 1.4, w: 2.45, top: 0.12, bot: 0.08, y: 0.5 },
  { z: 0.5, w: 2.3, top: 0.09, bot: 0.06, y: 0.52 },
  { z: -0.1, w: 1.6, top: 0.08, bot: 0.05, y: 0.52 },
  { z: -0.45, w: 0, top: 0, bot: 0, y: 0.52 },
];

const MANTA_SPINE: Station[] = [
  { z: 5.2, w: 0, top: 0, bot: 0, y: 0.45 },
  { z: 4.4, w: 0.42, top: 0.22, bot: 0.16, y: 0.46 },
  { z: 3.0, w: 0.78, top: 0.36, bot: 0.24, y: 0.5 },
  { z: 1.6, w: 0.8, top: 0.4, bot: 0.24, y: 0.52 },
  { z: 0.3, w: 0.55, top: 0.3, bot: 0.18, y: 0.54 },
  { z: -0.3, w: 0, top: 0, bot: 0, y: 0.55 },
];

function manta(body: THREE.Group, m: FrameMats, bare: boolean) {
  const wing = smoothStations(MANTA_WING, 40);
  body.add(new THREE.Mesh(loft(wing, 2.2, 56), m.paint));
  // Light along both wing edges, nose to tail.
  for (const side of [1, -1] as const) body.add(lightLine(edgeCurve(wing, side), m.light));
  if (bare) return;
  const spine = smoothStations(MANTA_SPINE, 32);
  body.add(new THREE.Mesh(loft(spine, 2.4, 40), m.paint));
  // A dark belly under the spine, where the hover field sits.
  const belly = smoothStations(
    MANTA_SPINE.map((s) => ({ ...s, w: s.w * 0.85, top: 0.02, bot: s.bot + 0.06, y: s.y - 0.04 })),
    24,
  );
  body.add(new THREE.Mesh(loft(belly, 2, 32), m.dark));
}

/* ── Dart ──────────────────────────────────────────────────── */

const DART_BODY: Station[] = [
  { z: 6.1, w: 0, top: 0, bot: 0, y: 0.45 },
  { z: 5.2, w: 0.26, top: 0.2, bot: 0.14, y: 0.46 },
  { z: 3.8, w: 0.5, top: 0.36, bot: 0.24, y: 0.5 },
  { z: 2.2, w: 0.62, top: 0.44, bot: 0.28, y: 0.52 },
  { z: 0.8, w: 0.55, top: 0.36, bot: 0.24, y: 0.54 },
  { z: -0.1, w: 0.32, top: 0.22, bot: 0.16, y: 0.55 },
  { z: -0.4, w: 0, top: 0, bot: 0, y: 0.55 },
];

const DART_WING: Station[] = [
  { z: 3.5, w: 0, top: 0, bot: 0, y: 0.47 },
  { z: 3.0, w: 0.75, top: 0.07, bot: 0.05, y: 0.47 },
  { z: 1.9, w: 1.6, top: 0.07, bot: 0.05, y: 0.48 },
  { z: 0.7, w: 2.35, top: 0.05, bot: 0.04, y: 0.49 },
  { z: 0.15, w: 2.4, top: 0.04, bot: 0.03, y: 0.5 },
  { z: -0.05, w: 0, top: 0, bot: 0, y: 0.5 },
];

function dart(body: THREE.Group, m: FrameMats, bare: boolean) {
  const wing = smoothStations(DART_WING, 28);
  body.add(new THREE.Mesh(loft(wing, 2, 48), m.paint));
  for (const side of [1, -1] as const) body.add(lightLine(edgeCurve(wing, side), m.light, 0.016));
  if (bare) return;
  const hull = smoothStations(DART_BODY, 40);
  body.add(new THREE.Mesh(loft(hull, 2.3, 40), m.paint));
  // A light line down the spine.
  const spine = new THREE.CatmullRomCurve3(
    hull.filter((s) => s.w > 0.05).map((s) => new THREE.Vector3(0, s.y + s.top + 0.005, s.z)),
  );
  body.add(lightLine(spine, m.light, 0.012));
  // Canards at the nose.
  for (const side of [1, -1]) {
    const c = fin(
      [
        [0, 0.5],
        [0, 0],
        [0.5, -0.15],
        [0.56, 0.05],
      ],
      0.035,
      m.paint,
    );
    // Lying flat, its root along the hull and its tip swept back.
    c.rotation.x = Math.PI / 2;
    c.scale.x = side;
    c.position.set(side * 0.3, 0.48, 4.1);
    body.add(c);
  }
}

/* ── Catamaran ─────────────────────────────────────────────── */

/** One of the twin hulls (centred on x = 0; placed at ±CAT_X). */
const CAT_HULL: Station[] = [
  { z: 5.6, w: 0, top: 0, bot: 0, y: 0.42 },
  { z: 4.9, w: 0.2, top: 0.14, bot: 0.1, y: 0.43 },
  { z: 3.6, w: 0.34, top: 0.24, bot: 0.16, y: 0.46 },
  { z: 1.6, w: 0.4, top: 0.28, bot: 0.18, y: 0.5 },
  { z: 0.2, w: 0.34, top: 0.24, bot: 0.16, y: 0.52 },
  { z: -0.5, w: 0, top: 0, bot: 0, y: 0.52 },
];
const CAT_X = 1.45;

/** The cockpit pod between the hulls. */
const CAT_POD: Station[] = [
  { z: 4.6, w: 0, top: 0, bot: 0, y: 0.5 },
  { z: 3.9, w: 0.32, top: 0.2, bot: 0.14, y: 0.5 },
  { z: 2.6, w: 0.6, top: 0.34, bot: 0.2, y: 0.52 },
  { z: 1.1, w: 0.56, top: 0.3, bot: 0.18, y: 0.54 },
  { z: 0.1, w: 0, top: 0, bot: 0, y: 0.55 },
];

/** The flat wing that joins pod and hulls. */
const CAT_WING: Station[] = [
  { z: 3.1, w: 0, top: 0, bot: 0, y: 0.5 },
  { z: 2.8, w: CAT_X, top: 0.05, bot: 0.04, y: 0.5 },
  { z: 1.0, w: CAT_X, top: 0.05, bot: 0.04, y: 0.52 },
  { z: 0.5, w: 0, top: 0, bot: 0, y: 0.52 },
];

/** Catamaran (2026-12-17, "different spaceships"): two slim hulls, a cockpit pod between them. */
function catamaran(body: THREE.Group, m: FrameMats, bare: boolean) {
  const hull = smoothStations(CAT_HULL, 36);
  for (const side of [1, -1]) {
    const h = new THREE.Mesh(loft(hull, 2.2, 36), m.paint);
    h.position.x = side * CAT_X;
    body.add(h);
    const line = new THREE.CatmullRomCurve3(
      hull.filter((s) => s.w > 0.04).map((s) => new THREE.Vector3(0, s.y + s.top + 0.004, s.z)),
    );
    const l = lightLine(line, m.light, 0.014);
    l.position.x = side * CAT_X;
    body.add(l);
  }
  if (!bare) body.add(new THREE.Mesh(loft(smoothStations(CAT_POD, 30), 2.2, 40), m.paint));
  const wing = smoothStations(CAT_WING, 16);
  body.add(new THREE.Mesh(loft(wing, 6, 40), m.dark));
  for (const side of [1, -1] as const) body.add(lightLine(edgeCurve(wing, side), m.light, 0.012));
}

/* ── Wedge ─────────────────────────────────────────────────── */

/** A flat, square-edged doorstop, thin at the nose and tall at the back. */
const WEDGE_BODY: Station[] = [
  { z: 6.0, w: 0, top: 0, bot: 0, y: 0.4 },
  { z: 5.6, w: 0.5, top: 0.03, bot: 0.03, y: 0.4 },
  { z: 4.0, w: 1.15, top: 0.18, bot: 0.08, y: 0.42 },
  { z: 2.0, w: 1.45, top: 0.36, bot: 0.12, y: 0.46 },
  { z: 0.2, w: 1.5, top: 0.44, bot: 0.12, y: 0.5 },
  { z: -0.35, w: 1.35, top: 0.4, bot: 0.1, y: 0.5 },
  { z: -0.5, w: 0, top: 0, bot: 0, y: 0.5 },
];

/** Wedge (2026-12-17, "different spaceships"): one hard-edged slab, light along its edges. */
function wedge(body: THREE.Group, m: FrameMats, bare: boolean) {
  // Bare, the slab is a thin plate.
  const hull = smoothStations(
    bare ? WEDGE_BODY.map((s) => ({ ...s, top: s.top * 0.2 })) : WEDGE_BODY,
    36,
  );
  body.add(new THREE.Mesh(loft(hull, 6, 48), m.paint));
  for (const side of [1, -1] as const) body.add(lightLine(edgeCurve(hull, side), m.light, 0.016));
  if (bare) return;
  // A dark intake slot across the back, above the engines.
  const slot = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.08), m.dark);
  slot.position.set(0, 0.82, -0.34);
  body.add(slot);
}

/* ── Tails ─────────────────────────────────────────────────── */

/** Where each frame's tail stands: the fins' half-spread, their foot's height, the root's back. */
export const TAIL_AT: Record<Exclude<FrameId, 'classic'>, { x: number; y: number; z: number }> = {
  manta: { x: 1.2, y: 0.56, z: -0.15 },
  dart: { x: 0.42, y: 0.72, z: -0.2 },
  catamaran: { x: CAT_X, y: 0.7, z: -0.1 },
  wedge: { x: 1.0, y: 0.88, z: -0.2 },
};

/**
 * An upright fin at the tail (planform in its own plane: x runs forward along the hull, y up),
 * leaning out by `lean`. Returns it and where its top-back corner (pts[3]) ends up on the ship.
 */
function tailFin(
  pts: [number, number][],
  thick: number,
  mat: THREE.Material,
  at: THREE.Vector3,
  lean: number,
): { mesh: THREE.Mesh; tip: THREE.Vector3 } {
  const f = fin(pts, thick, mat);
  f.rotation.y = -Math.PI / 2;
  f.rotation.z = lean;
  f.position.copy(at);
  f.updateMatrix();
  const tip = new THREE.Vector3(pts[3][0], pts[3][1], 0).applyMatrix4(f.matrix);
  return { mesh: f, tip };
}

/**
 * A floating wing lying flat across the given span (x from -half to +half, chord running back from
 * z0), with a light line along its trailing edge.
 */
function floatingWing(
  body: THREE.Group,
  m: FrameMats,
  half: number,
  y: number,
  z0: number,
  chord: number,
) {
  const w = fin(
    [
      [-half, 0],
      [half, 0],
      [half + 0.1, -chord],
      [-half - 0.1, -chord],
    ],
    0.04,
    m.paint,
  );
  // Lying flat: its planform's y runs along the hull (+z forward).
  w.rotation.x = Math.PI / 2;
  w.position.set(0, y, z0);
  body.add(w);
  const edge = new THREE.LineCurve3(
    new THREE.Vector3(-half - 0.1, y, z0 - chord - 0.01),
    new THREE.Vector3(half + 0.1, y, z0 - chord - 0.01),
  );
  body.add(lightLine(edge, m.light, 0.014));
}

/**
 * The tail (2026-12-17, on the Dart's fins: "I want variations and double ailerons where aileron at
 * the back is connected to floating"):
 * - Twin (the default): double fins each side, a short one ahead and a taller one behind.
 * - Lean: two fins leaning out (the first design).
 * - Bridge (shown as Spoiler): the Twin fins, the two back ones carrying a floating wing across
 *   their tops, clear of the hull.
 * - Arch: two tall fins leaning out, their tips joined by a floating arch with a light under it.
 * - Spine: one tall fin on the centre line with a floating wing on its top.
 */
export function buildTail(
  tail: TailId,
  frame: Exclude<FrameId, 'classic'>,
  body: THREE.Group,
  m: FrameMats,
): void {
  const at = TAIL_AT[frame];
  if (tail === 'lean') {
    for (const side of [1, -1])
      body.add(
        tailFin(
          [
            [0, 0],
            [0.95, 0],
            [0.15, 0.66],
            [-0.05, 0.64],
          ],
          0.05,
          m.paint,
          new THREE.Vector3(side * at.x, at.y, at.z),
          side * 0.36,
        ).mesh,
      );
    return;
  }
  if (tail === 'bridge' || tail === 'twin') {
    const tips: THREE.Vector3[] = [];
    for (const side of [1, -1]) {
      body.add(
        tailFin(
          [
            [0, 0],
            [0.55, 0],
            [0.12, 0.36],
            [0, 0.36],
          ],
          0.04,
          m.paint,
          new THREE.Vector3(side * at.x, at.y, at.z + 0.75),
          side * 0.14,
        ).mesh,
      );
      const back = tailFin(
        [
          [0, 0],
          [0.75, 0],
          [0.1, 0.72],
          [-0.12, 0.72],
        ],
        0.045,
        m.paint,
        new THREE.Vector3(side * at.x, at.y, at.z),
        side * 0.1,
      );
      body.add(back.mesh);
      tips.push(back.tip);
    }
    // The spoiler: Twin is the same fins without it.
    if (tail === 'twin') return;
    const half = Math.abs(tips[0].x) + 0.12;
    floatingWing(body, m, half, tips[0].y + 0.03, tips[0].z + 0.32, 0.42);
    return;
  }
  if (tail === 'arch') {
    const tips: THREE.Vector3[] = [];
    for (const side of [1, -1]) {
      const f = tailFin(
        [
          [0, 0],
          [0.9, 0],
          [0.12, 0.8],
          [-0.08, 0.8],
        ],
        0.045,
        m.paint,
        new THREE.Vector3(side * at.x, at.y, at.z),
        side * 0.42,
      );
      body.add(f.mesh);
      tips.push(f.tip.add(new THREE.Vector3(0, 0, 0.12)));
    }
    const [r, l] = tips;
    const mid = new THREE.Vector3(0, r.y + 0.32, r.z);
    const arch = new THREE.QuadraticBezierCurve3(l, mid, r);
    body.add(new THREE.Mesh(new THREE.TubeGeometry(arch, 48, 0.05, 10, false), m.paint));
    const under = new THREE.QuadraticBezierCurve3(
      l.clone().add(new THREE.Vector3(0, -0.06, 0)),
      mid.clone().add(new THREE.Vector3(0, -0.06, 0)),
      r.clone().add(new THREE.Vector3(0, -0.06, 0)),
    );
    body.add(lightLine(under, m.light, 0.014));
    return;
  }
  // Spine.
  const f = tailFin(
    [
      [0, 0],
      [1.15, 0],
      [0.22, 0.9],
      [-0.08, 0.9],
    ],
    0.05,
    m.paint,
    new THREE.Vector3(0, at.y, at.z),
    0,
  );
  body.add(f.mesh);
  floatingWing(body, m, 0.55, f.tip.y + 0.02, f.tip.z + 0.34, 0.36);
}

/** Where the space ships' two fins stand: inside the reactors, on the wing, clear of the fire. */
const PAIR_AT: Record<FrameId, { x: number; y: number; z: number }> = {
  classic: { x: 0.42, y: 0.5, z: 0.1 },
  manta: { x: 0.72, y: 0.5, z: -0.2 },
  dart: { x: 0.6, y: 0.46, z: 0.1 },
  catamaran: { x: 0.8, y: 0.48, z: 0.55 },
  wedge: { x: 0.8, y: 0.5, z: -0.3 },
};

/** The ship's paint for its fins, lifted a little: a thin fin's back edge faces away from the light,
 * and would read black from behind. */
export function finPaint(paint: THREE.Material): THREE.Material {
  const p = paint.clone();
  if (p instanceof THREE.MeshStandardMaterial) {
    const { l } = p.color.getHSL({ h: 0, s: 0, l: 0 });
    p.emissive.copy(p.color).multiplyScalar(0.24 * (1 - 0.6 * l));
  }
  return p;
}

/** The space game's tail (asked 2026-12-25: "Two vertical fins at back of ship same colour as
 * ship"): two tall upright fins in the ship's paint. */
export function pairFins(frame: FrameId, body: THREE.Group, paint: THREE.Material, bare: boolean) {
  const at = PAIR_AT[frame];
  // The Wedge's back stands high, unless its hull is off.
  const h = frame === 'wedge' && !bare ? 1.55 : 1.3;
  const skin = finPaint(paint);
  for (const side of [1, -1]) {
    const f = tailFin(
      [
        [0, 0],
        [1.35, 0],
        [0.4, h],
        [-0.1, h],
      ],
      0.07,
      skin,
      new THREE.Vector3(side * at.x, at.y, at.z),
      0,
    ).mesh;
    f.userData.fin = true;
    body.add(f);
  }
}

/** Build a frame's hull (and its tail) into the ship's body. `bare` leaves the middle body off:
 * only the wing carries the reactors. */
export function buildFrame(
  frame: Exclude<FrameId, 'classic'>,
  body: THREE.Group,
  m: FrameMats,
  tail: TailId | 'pair' = 'lean',
  bare = false,
): void {
  if (frame === 'manta') manta(body, m, bare);
  else if (frame === 'dart') dart(body, m, bare);
  else if (frame === 'catamaran') catamaran(body, m, bare);
  else wedge(body, m, bare);
  if (tail === 'pair') pairFins(frame, body, m.paint, bare);
  else buildTail(tail, frame, body, m);
}

/**
 * A sleek engine nacelle for the new frames (in the pod's frame: intake at +z, nozzle at -z): one
 * turned surface swelling from the intake and drawn in to the nozzle, a ring of light at each end.
 * The old ribbed turbine stays on the Classic frame.
 */
export function nacelle(pod: THREE.Group, m: FrameMats): void {
  const prof: [number, number][] = [
    [0.34, 1.12],
    [0.4, 1.05],
    [0.45, 0.7],
    [0.45, 0.1],
    [0.41, -0.6],
    [0.33, -1.1],
    [0.3, -1.2],
  ];
  // Drawn from the nozzle up to the intake, so the lathe's faces point outward.
  const pts = prof.map(([r, z]) => new THREE.Vector2(r, z)).reverse();
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), m.paint);
  shell.rotation.x = Math.PI / 2;
  pod.add(shell);
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.29, 2.3, 28, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.8, side: THREE.BackSide }),
  );
  inner.rotation.x = Math.PI / 2;
  pod.add(inner);
  const intake = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 8, 40), m.light);
  intake.position.z = 1.1;
  pod.add(intake);
  const exhaust = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.03, 8, 40), m.light);
  exhaust.position.z = -1.2;
  pod.add(exhaust);
}

/** A smooth pylon from a pod to the hull (pod frame), in place of the Classic's flat strut. */
export function pylon(dx: number, dy: number, mat: THREE.Material): THREE.Mesh {
  const reach = Math.hypot(dx, dy);
  const p = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), mat);
  p.scale.set(reach / 2 + 0.1, 0.07, 0.6);
  p.position.set(dx / 2, dy / 2, 0.1);
  p.rotation.z = Math.atan2(dy, dx);
  return p;
}
