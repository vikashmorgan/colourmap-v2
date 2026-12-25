/**
 * Shades, the second main character (docs/specs/drive-mothership.md, "You"): the head (his shirt
 * is in shades-shirt.ts).
 * Asked 2026-12-25, with a photo: "Add this guy as main character too". A drawn-up character in the
 * game's own look: round dark glasses, swept light-brown hair that is longer at the nape, and a
 * black shirt open at the collar. Nothing here is taken from the photo itself.
 *
 * The head is built around its own middle, half its height long (1 is the top of the skull), then
 * scaled to metres; +z is the way it faces, +x its left.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Half the head's height (m) in the hangar: a little big for the body, as drawn heroes are. */
const SIZE = 0.2;

const SKIN = '#d9a283';
const HAIR = { deep: '#362b23', mid: '#6f5f4d', light: '#b5a184' };

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** A soft bump: 1 in its middle, gone about two widths away. */
const bump = (d: number, w: number) => Math.exp(-((d / w) ** 2));
/** 0 at `a`, 1 at `b`, eased between them; `a` may be the greater. */
const smooth = (a: number, b: number, x: number) => {
  const u = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

/** The skull and jaw without a face on it: where the direction `d` from the middle meets it. */
function skull(d: THREE.Vector3): THREE.Vector3 {
  const jaw = smooth(0.1, -0.95, d.y);
  const p = v(d.x * 0.72, d.y, d.z * 0.9);
  // The cheeks come in toward the chin, and the back of the head tucks in over the neck.
  p.x *= 1 - jaw * 0.3;
  // A chin with some width to it, not a point.
  p.x *= 1 + 0.5 * smooth(-0.72, -0.95, d.y);
  if (d.z < 0) p.z *= 1 - jaw * 0.42;
  else p.z *= 0.95 + jaw * 0.08;
  // The jaw's corner, under the ear.
  p.x += Math.sign(d.x) * 0.075 * bump(d.y + 0.6, 0.2) * smooth(0.2, 0.6, Math.abs(d.x));
  // The chin comes forward and is a little square.
  p.z += 0.23 * bump(d.y + 0.88, 0.22) * bump(d.x, 0.5) * smooth(-0.1, 0.3, d.z);
  p.y *= d.y < 0 ? 1.03 : 1;
  return p;
}

/** What the face adds to the skull at (x, y), toward the front. */
function features(x: number, y: number): number {
  const ax = Math.abs(x);
  // A long straight nose: a ridge that rises from between the brows to its tip.
  const down = smooth(0.2, -0.22, y) * smooth(-0.37, -0.25, y);
  let z = 0.29 * down * bump(x, 0.075 + 0.045 * down);
  z += 0.075 * bump(ax - 0.095, 0.055) * bump(y + 0.24, 0.07);
  // The brow stands over the eyes, which lie back; the cheekbones come out under them.
  z += 0.05 * bump(y - 0.27, 0.09) * bump(ax - 0.24, 0.22);
  z -= 0.095 * bump(ax - 0.27, 0.15) * bump(y - 0.07, 0.12);
  z += 0.035 * bump(ax - 0.4, 0.14) * bump(y + 0.16, 0.13);
  // The lips, a line between them, and the hollow under them.
  const wide = smooth(0.27, 0.12, ax);
  z += 0.05 * bump(y + 0.475, 0.04) * wide + 0.058 * bump(y + 0.575, 0.045) * wide;
  z -= 0.03 * bump(y + 0.525 + ax * 0.06, 0.016) * smooth(0.3, 0.22, ax);
  z -= 0.03 * bump(y + 0.68, 0.05) * bump(x, 0.2);
  return z;
}

function faceGeometry(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 120, 96);
  const at = g.attributes.position as THREE.BufferAttribute;
  const colours = new Float32Array(at.count * 3);
  const skin = new THREE.Color(SKIN);
  const rose = new THREE.Color('#c4705c');
  const lip = new THREE.Color('#b0685a');
  const shade = new THREE.Color('#9a654c');
  const c = new THREE.Color();
  const d = v(0, 0, 0);
  for (let i = 0; i < at.count; i++) {
    d.fromBufferAttribute(at, i);
    // More of the points go to the front, where the face is.
    const az = Math.atan2(d.x, d.z);
    const flat = Math.hypot(d.x, d.z);
    const turn = az - 0.62 * Math.sin(az);
    d.set(Math.sin(turn) * flat, d.y, Math.cos(turn) * flat);
    const p = skull(d);
    const front = smooth(0.1, 0.55, d.z);
    p.z += features(p.x, p.y) * front;
    at.setXYZ(i, p.x, p.y, p.z);
    const ax = Math.abs(p.x);
    c.copy(skin);
    c.lerp(rose, front * 0.38 * bump(ax - 0.38, 0.2) * bump(p.y + 0.2, 0.2));
    c.lerp(rose, front * 0.35 * bump(ax, 0.12) * bump(p.y + 0.22, 0.12));
    c.lerp(shade, front * 0.4 * bump(ax - 0.27, 0.14) * bump(p.y - 0.09, 0.1));
    const mouth = smooth(0.27, 0.2, ax) * front;
    c.lerp(lip, 0.75 * mouth * smooth(0.075, 0.045, Math.abs(p.y + 0.525)));
    c.lerp(shade, 0.9 * mouth * bump(p.y + 0.525 + ax * 0.06, 0.014));
    c.toArray(colours, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.computeVertexNormals();
  return g;
}

/** A lock of hair along `path`, flat against the head, full in the middle and drawn to a point. */
function lock(path: THREE.Vector3[], wide: number, thick: number, tone: number) {
  const curve = new THREE.CatmullRomCurve3(path);
  const along = 14;
  const round = 6;
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const deep = new THREE.Color(HAIR.deep);
  const mid = new THREE.Color(HAIR.mid);
  const light = new THREE.Color(HAIR.light);
  const c = new THREE.Color();
  for (let i = 0; i <= along; i++) {
    const u = i / along;
    const p = curve.getPoint(u);
    const t = curve.getTangent(u);
    const out = p
      .clone()
      .multiply(v(1, 0.8, 1))
      .normalize();
    out.addScaledVector(t, -out.dot(t)).normalize();
    const side = t.clone().cross(out);
    const full = Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.78)) ** 0.7;
    for (let j = 0; j < round; j++) {
      const a = (j / round) * Math.PI * 2;
      const q = p
        .clone()
        .addScaledVector(side, Math.cos(a) * wide * full)
        .addScaledVector(out, Math.sin(a) * thick * full);
      pos.push(q.x, q.y, q.z);
      // Dark at the root and underneath, sunlit toward the ends.
      const lit = tone + 0.35 * u + 0.18 * Math.sin(a);
      if (lit < 0.5) c.copy(deep).lerp(mid, Math.max(0, lit * 2));
      else c.copy(mid).lerp(light, Math.min(1, lit * 2 - 1));
      col.push(c.r, c.g, c.b);
      if (i === along) continue;
      const b = i * round + j;
      const n = i * round + ((j + 1) % round);
      index.push(b, n, b + round, n, n + round, b + round);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** On the skull at `az` (0 the face, + its left) and `el`, `off` above it. */
function over(az: number, el: number, off: number): THREE.Vector3 {
  const d = v(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  return skull(d).add(d.multiply(v(1, 0.9, 1)).multiplyScalar(off));
}

/** The same uneven numbers every time, so he always has the same hair. */
function uneven(seed: number) {
  let s = seed;
  return (a: number, b: number) => {
    s = (s * 16807) % 2147483647;
    return a + (b - a) * (s / 2147483647);
  };
}

function hairGeometry(): THREE.BufferGeometry {
  const some = uneven(4711);
  const all: THREE.BufferGeometry[] = [];
  // The mass underneath: the scalp, down to the hairline in front and the nape behind.
  const cap = new THREE.SphereGeometry(1, 48, 32);
  const at = cap.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  const deep = new THREE.Color(HAIR.deep).lerp(new THREE.Color(HAIR.mid), 0.35);
  const d = v(0, 0, 0);
  for (let i = 0; i < at.count; i++) {
    d.fromBufferAttribute(at, i);
    const behind = Math.abs(Math.atan2(d.x, d.z));
    const line = 0.62 - 0.52 * smooth(0.75, 1.25, behind) - 0.72 * smooth(1.5, 2.2, behind);
    const covers = smooth(line - 0.1, line + 0.12, d.y);
    const p = skull(d);
    p.addScaledVector(d, -0.06 + covers * (0.13 + 0.05 * Math.max(0, d.y)));
    at.setXYZ(i, p.x, p.y, p.z);
    col.push(deep.r, deep.g, deep.b);
  }
  cap.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  cap.deleteAttribute('uv');
  cap.computeVertexNormals();
  all.push(cap);

  // The top: from the hairline up and back over the crown, in rows, each its own way a little.
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 15; i++) {
      const s = (i / 14) * 2 - 1 + some(-0.05, 0.05);
      const x = s * (0.92 - row * 0.06);
      const lift = 0.2 + some(-0.04, 0.1) - row * 0.025 + Math.abs(s) * 0.03;
      // Over the middle of the head, front to back, `u` of the way from the brow to the nape.
      const at = (u: number, off: number, aside = 0) => {
        const a = 0.95 + u * 2.3;
        const d = v(x + aside, Math.sin(a), Math.cos(a)).normalize();
        return skull(d).addScaledVector(d, off);
      };
      const from = row * 0.17 + some(-0.03, 0.03) + Math.abs(s) * 0.1;
      const long = some(0.4, 0.62);
      const drift = some(-0.1, 0.06);
      all.push(
        lock(
          [
            at(from, 0.05),
            at(from + long * 0.25, lift, drift * 0.4),
            at(from + long * 0.6, lift, drift),
            at(from + long, 0.12 + some(0, 0.09), drift * 1.6),
          ],
          some(0.065, 0.11),
          0.05,
          some(0.12, 0.6),
        ),
      );
    }
  // The fringe: a few locks that fall across the forehead to his right.
  for (let i = 0; i < 8; i++) {
    const u = i / 7;
    const az = 0.42 - u * 0.95;
    all.push(
      lock(
        [
          over(az + 0.12, 0.98, 0.1),
          over(az, 0.84, 0.23 + some(0, 0.05)),
          over(az - 0.16, 0.62, 0.17),
          over(az - 0.34, 0.44 - u * 0.1 + some(-0.03, 0.03), 0.07),
        ],
        some(0.075, 0.105),
        0.04,
        some(0.4, 0.75),
      ),
    );
  }
  // The corners of the hairline, between the fringe and the temples.
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      const az = 0.5 + u * 0.42 + some(-0.03, 0.03);
      const el = 0.8 - u * 0.36;
      all.push(
        lock(
          [
            over(side * (az - 0.05), el, 0.05),
            over(side * (az + 0.18), el + 0.14, 0.17 + some(0, 0.05)),
            over(side * (az + 0.6), el + 0.1, 0.18 + some(0, 0.05)),
            over(side * (az + 1.15), el - 0.12, 0.1 + some(0, 0.08)),
          ],
          some(0.08, 0.12),
          0.045,
          some(0.15, 0.55),
        ),
      );
    }
  // The sides: swept back from the temples over the tops of the ears.
  for (const side of [-1, 1])
    for (let i = 0; i < 11; i++) {
      const u = i / 10;
      const el = 0.74 - u * 0.58 + some(-0.03, 0.03);
      const az = 0.92 + some(-0.08, 0.1) + u * 0.24;
      all.push(
        lock(
          [
            over(side * az, el, 0.03),
            over(side * (az + 0.4), el + some(0, 0.08), 0.1 + some(0, 0.06)),
            over(side * (az + 0.85), el - 0.1, 0.15 + some(0, 0.05)),
            over(side * (az + some(1.1, 1.4)), el - some(0.25, 0.42), 0.1 + some(0, 0.13)),
          ],
          some(0.08, 0.12),
          0.045,
          some(0.05, 0.45),
        ),
      );
    }
  // The back and the nape: longer, down to the collar, the ends turning out.
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 15; i++) {
      const s = (i / 14) * 2 - 1;
      const az = Math.PI + s * (1.25 - row * 0.07) + some(-0.07, 0.07);
      const el = 0.72 - row * 0.3 + some(-0.09, 0.09);
      const long = some(0.6, 0.95) * (row === 3 ? 0.85 : 1);
      const aside = some(-0.12, 0.12);
      const end = over(az + aside, el - long, 0.13 + some(0, 0.12));
      end.y -= some(0, 0.08);
      all.push(
        lock(
          [
            over(az, el, 0.06),
            over(az + aside * 0.2, el - long * 0.35, 0.15),
            over(az + aside * 0.6, el - long * 0.72, 0.14),
            end,
          ],
          some(0.06, 0.11),
          0.045,
          some(0, 0.42),
        ),
      );
    }
  for (const g of all) if (g.attributes.uv) g.deleteAttribute('uv');
  const merged = mergeGeometries(all) as THREE.BufferGeometry;
  for (const g of all) g.dispose();
  return merged;
}

export const skinMaterial = () => new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.62 });

/** The head, its middle at the origin (m). */
export function shadesHead(env: THREE.Texture | null, size = SIZE): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, part: string) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.part = part;
    g.add(mesh);
    return mesh;
  };
  const skin = skinMaterial();
  add(
    faceGeometry(),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    'face',
  );
  const hair = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  add(hairGeometry(), hair, 'hair');
  const frame = new THREE.MeshPhysicalMaterial({
    color: 0x12100f,
    roughness: 0.25,
    clearcoat: 1,
    envMap: env,
  });
  const lens = new THREE.MeshPhysicalMaterial({
    color: 0x3a2618,
    roughness: 0.05,
    transparent: true,
    opacity: 0.12,
    envMap: env,
    envMapIntensity: 1.4,
    depthWrite: false,
  });
  const white = new THREE.MeshStandardMaterial({ color: 0xe9e0d4, roughness: 0.3 });
  const iris = new THREE.MeshStandardMaterial({ color: 0x4b5a5c, roughness: 0.2 });
  const pupil = new THREE.MeshStandardMaterial({ color: 0x0c0908, roughness: 0.1 });
  const brow = new THREE.MeshStandardMaterial({ color: HAIR.deep, roughness: 0.8 });
  for (const s of [-1, 1]) {
    const eye = add(new THREE.SphereGeometry(0.115, 24, 16), white, 'eye');
    eye.position.set(s * 0.272, 0.07, 0.655);
    const ring = add(new THREE.CircleGeometry(0.056, 24), iris, 'iris');
    ring.position.set(s * 0.268, 0.07, 0.767);
    const dot = add(new THREE.CircleGeometry(0.027, 16), pupil, 'pupil');
    dot.position.set(s * 0.268, 0.07, 0.771);
    // The lids: skin over the top and the bottom of the eye.
    for (const [from, tilt] of [
      [0, 0.28],
      [Math.PI * 0.64, 0.1],
    ]) {
      const lid = add(
        new THREE.SphereGeometry(0.128, 24, 12, 0, Math.PI * 2, from, Math.PI * 0.36),
        skin,
        'lid',
      );
      lid.position.copy(eye.position);
      lid.rotation.x = tilt;
    }
    const line = [
      v(s * 0.11, 0.255, 0.86),
      v(s * 0.24, 0.31, 0.835),
      v(s * 0.36, 0.305, 0.765),
      v(s * 0.45, 0.25, 0.67),
    ];
    const hairs = add(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 16, 0.026, 6),
      brow,
      'brow',
    );
    hairs.scale.y = 1;
    // The glasses: a round lens in a thick black rim, and an arm back over the ear.
    const rim = add(new THREE.TorusGeometry(0.215, 0.026, 12, 56), frame, 'rim');
    rim.position.set(s * 0.285, 0.05, 0.9);
    rim.rotation.y = s * 0.16;
    const glass = add(new THREE.CircleGeometry(0.21, 40), lens, 'lens');
    glass.position.copy(rim.position);
    glass.rotation.copy(rim.rotation);
    glass.renderOrder = 2;
    const arm = [v(s * 0.49, 0.1, 0.86), v(s * 0.665, 0.1, 0.62), v(s * 0.8, 0.08, 0.02)];
    add(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arm), 20, 0.027, 8),
      frame,
      'temple',
    ).scale.y = 1;
    // The ear: a bowl with a rolled edge.
    const ear = new THREE.Group();
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), skin);
    bowl.scale.set(0.32, 1.15, 0.72);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.034, 10, 28), skin);
    edge.rotation.y = Math.PI / 2;
    edge.scale.set(0.8, 1.25, 1);
    edge.position.x = s * 0.03;
    ear.add(bowl, edge);
    ear.position.set(s * 0.755, -0.03, -0.04);
    ear.rotation.set(-0.15, s * -0.35, 0);
    ear.userData.part = 'ear';
    g.add(ear);
  }
  const bridge = [v(-0.09, 0.1, 0.945), v(0, 0.135, 0.985), v(0.09, 0.1, 0.945)];
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bridge), 12, 0.024, 8), frame, 'bridge');
  g.scale.setScalar(size);
  return g;
}
