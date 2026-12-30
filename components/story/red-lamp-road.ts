/**
 * What stands along the old road to the Red Lamp Station, and what you use there (docs/specs/
 * drive-story.md, "The Red Lamp Station"): painted signs, telegraph poles that lean, three switch boxes
 * with their levers, the key with its tag, and the sheet over the first motorbike.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { inAir } from '@/components/space/mars-air';
import { dyed, plain, rustSkin, tube } from '@/components/space/scrapyard';
import { onRoad, ROAD_YAW, SIGNS, STATION_YAW, SWITCHES } from '@/lib/art/red-lamp';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type Floor = (x: number, z: number) => number;
const RUST = '#5a3222';
const WOOD = '#4a3424';
const CREAM = '#b9a27a';
const INK = '#5c1f14';

const box = (w: number, h: number, d: number, x: number, y: number, z: number, colour: string) =>
  dyed(plain(new THREE.BoxGeometry(w, h, d).translate(x, y, z)), colour);
const bar = (a: THREE.Vector3, b: THREE.Vector3, r: number, colour: string) =>
  dyed(plain(tube(a, b, r, r * 0.9, 8)), colour);
const flat = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
const join = (all: THREE.BufferGeometry[]) =>
  mergeGeometries(all.map(flat)) as THREE.BufferGeometry;

/** Words painted by hand on a tin board, long ago: chipped, and streaked with rust. */
export function painted(lines: readonly string[], w = 512, h = 288, ground = CREAM, ink = INK) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = ground;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = ink;
    c.lineWidth = h * 0.025;
    c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const row = (h * 0.8) / lines.length;
    lines.forEach((text, i) => {
      let size = row * 0.86;
      c.font = `900 ${size}px Rockwell, "Roboto Slab", Georgia, serif`;
      const wide = c.measureText(text).width || 1;
      size *= Math.min(1, (w * 0.84) / wide);
      c.font = `900 ${size}px Rockwell, "Roboto Slab", Georgia, serif`;
      c.fillText(text, w / 2, h * 0.1 + row * (i + 0.54));
    });
    // Forty years of sand and rust.
    let seed = lines.join('').length * 7.13;
    const own = () => {
      seed = (seed * 16.807 + 0.137) % 1;
      return seed;
    };
    for (let i = 0; i < 420; i++) {
      const [x, y] = [own() * w, own() * h];
      const edge = Math.min(x, w - x, y, h - y) / h;
      const r = (0.4 + 2.6 * own() ** 3) * (edge < 0.1 ? 2.6 : 1) * (h / 288);
      c.fillStyle = own() < 0.6 ? 'rgba(86,44,26,0.75)' : 'rgba(150,110,72,0.6)';
      c.beginPath();
      c.ellipse(x, y, r * (1 + own()), r, own() * 3, 0, Math.PI * 2);
      c.fill();
      if (own() < 0.12) c.fillRect(x, y, r * 0.5, h * (0.05 + 0.2 * own()));
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
const board = (map: THREE.Texture) =>
  inAir(new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0.1 }), {
    ownSand: true,
  });

/** The poles of a line that has said nothing for years: some lean, one is down. */
function poles(floor: Floor): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  let last: THREE.Vector3[] | null = null;
  for (let i = 0; i < 12; i++) {
    const [x, z] = onRoad(20 + i * 42, -13 - Math.sin(i * 4.1));
    const lean = 0.07 * Math.sin(i * 2.7) + (i === 6 ? 0.2 : 0);
    const turn = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(lean, ROAD_YAW, 0.09 * Math.sin(i * 5.3), 'YXZ'),
    );
    const at = V(x, floor(x, z), z);
    const put = (g: THREE.BufferGeometry) =>
      g.applyMatrix4(new THREE.Matrix4().compose(at, turn, V(1, 1, 1)));
    out.push(put(bar(V(0, -0.6, 0), V(0, 9, 0), 0.15, WOOD)));
    const ends = [-1.1, 1.1].map((k) => V(k, 8.5, 0));
    out.push(put(box(2.7, 0.16, 0.16, 0, 8.3, 0, WOOD)));
    for (const e of ends)
      out.push(put(bar(e.clone().setY(8.36), e.clone().setY(8.66), 0.06, CREAM)));
    const now = ends.map((e) => e.applyQuaternion(turn).add(at));
    // Between two of them the wires are gone.
    if (last && i !== 7)
      now.forEach((b, k) => {
        const a = (last as THREE.Vector3[])[k];
        const sag = (u: number) =>
          a
            .clone()
            .lerp(b, u)
            .setY(a.y + (b.y - a.y) * u - 5.2 * u * (1 - u));
        for (let j = 0; j < 7; j++) out.push(bar(sag(j / 7), sag((j + 1) / 7), 0.022, '#1d1410'));
      });
    last = now;
  }
  return out;
}

/** Signs and poles, in one draw but for the painted faces. */
export function roadside(floor: Floor): THREE.Group {
  const group = new THREE.Group();
  group.name = 'roadside';
  const iron: THREE.BufferGeometry[] = poles(floor);
  SIGNS.forEach(({ ahead, left, text }, i) => {
    const [x, z] = onRoad(ahead, left);
    const wide = 4.6;
    const high = 1.1 + 0.75 * text.length;
    const at = new THREE.Matrix4().compose(
      V(x, floor(x, z), z),
      // It looks back at whoever comes, turned a little to the road, and leans.
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(
          0.05 * Math.sin(i * 3),
          ROAD_YAW + Math.PI + Math.sign(left) * 0.32,
          0.06 * Math.sin(i * 7 + 1),
          'YXZ',
        ),
      ),
      V(1, 1, 1),
    );
    const post = (g: THREE.BufferGeometry) => iron.push(g.applyMatrix4(at));
    for (const k of [-1, 1])
      post(bar(V(k * wide * 0.38, -0.5, -0.12), V(k * wide * 0.38, 1.9 + high, -0.12), 0.09, WOOD));
    post(box(wide, high, 0.07, 0, 1.6 + high / 2, 0, RUST));
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(wide - 0.12, high - 0.12).translate(0, 1.6 + high / 2, 0.045),
      board(painted(text, 512, Math.round((512 * high) / wide))),
    );
    face.applyMatrix4(at);
    face.castShadow = true;
    face.name = 'sign';
    group.add(face);
  });
  const all = new THREE.Mesh(join(iron), rustSkin());
  all.castShadow = true;
  group.add(all);
  return group;
}

/** A switch box on a post, its lever down until you have been there. */
export class Switches {
  readonly group = new THREE.Group();
  private levers: THREE.Group[] = [];
  private eyes: THREE.MeshBasicMaterial[] = [];
  private now = SWITCHES.map(() => 0);

  constructor(floor: Floor) {
    this.group.name = 'switches';
    const iron = rustSkin();
    const shell = join([
      bar(V(0, -0.3, 0), V(0, 1.2, 0), 0.09, RUST),
      box(0.72, 1, 0.34, 0, 1.65, 0, '#7a2d1c'),
      box(0.8, 0.09, 0.42, 0, 2.18, 0, RUST),
      box(0.56, 0.72, 0.05, 0, 1.6, 0.18, '#a08a62'),
      box(0.09, 0.62, 0.07, 0.42, 1.65, 0.05, RUST),
    ]);
    const lever = join([
      bar(V(0, 0, 0), V(0, 0.62, 0), 0.035, '#a29486'),
      dyed(plain(new THREE.SphereGeometry(0.085, 14, 10).translate(0, 0.66, 0)), '#7a2d1c'),
    ]);
    for (const { at } of SWITCHES) {
      const box = new THREE.Group();
      box.position.set(at[0], floor(...at), at[1]);
      // To the side you come from.
      box.rotation.y = STATION_YAW;
      const arm = new THREE.Group();
      arm.position.set(0.5, 1.65, 0.05);
      arm.add(new THREE.Mesh(lever, iron));
      const eye = new THREE.MeshBasicMaterial({ color: '#3a1610', toneMapped: false });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), eye);
      lamp.position.set(0, 1.78, 0.22);
      const body = new THREE.Mesh(shell, iron);
      body.castShadow = true;
      box.add(body, arm, lamp);
      this.group.add(box);
      this.levers.push(arm);
      this.eyes.push(eye);
    }
  }

  /** `lit`: how many are on. */
  update(lit: number, dt: number) {
    this.levers.forEach((arm, i) => {
      const on = i < lit ? 1 : 0;
      this.now[i] += (on - this.now[i]) * (1 - Math.exp(-7 * dt));
      arm.rotation.x = 2.5 - 2.2 * this.now[i];
      this.eyes[i].color.set(on ? '#ff8a3a' : '#3a1610');
    });
  }
}

/** The way to the station hangs in his tire: a brass key, and a tin tag with an address. */
export function stationKey(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'key';
  const brass = inAir(
    new THREE.MeshStandardMaterial({ color: '#b98a3c', metalness: 0.85, roughness: 0.36 }),
    { ownSand: true },
  );
  const bits = [
    new THREE.TorusGeometry(0.034, 0.008, 10, 28).translate(0, -0.034, 0),
    new THREE.CylinderGeometry(0.0075, 0.0075, 0.13, 12).translate(0, -0.13, 0),
    new THREE.TorusGeometry(0.0095, 0.004, 8, 16).rotateX(Math.PI / 2).translate(0, -0.078, 0),
    new THREE.BoxGeometry(0.036, 0.013, 0.007).translate(0.02, -0.184, 0),
    new THREE.BoxGeometry(0.027, 0.011, 0.007).translate(0.016, -0.163, 0),
  ];
  const key = new THREE.Mesh(join(bits.map(plain)), brass);
  key.position.x = -0.06;
  key.rotation.z = -0.16;
  const tag = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.125, 0.004).translate(0.055, -0.115, 0),
    [0, 1, 2, 3, 4, 5].map((i) =>
      i === 4
        ? board(painted(['STATION', 'back door, by', 'the big fan.', 'WIPE YOUR FEET'], 512, 336))
        : brass,
    ),
  );
  tag.rotation.z = 0.1;
  const wire = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.0025, 6, 30), brass);
  wire.position.y = 0.03;
  g.add(key, tag, wire);
  return g;
}

/** How high the bike under the sheet is at a place along it, from its tail (-1) to its nose (1). */
const under = (u: number) =>
  Math.abs(u) > 1.05
    ? 0
    : 0.72 +
      0.52 * Math.exp(-(((u - 0.42) / 0.2) ** 2)) +
      0.2 * Math.exp(-(((u + 0.45) / 0.3) ** 2));

/** The sheet over the first motorbike; `gone` 0 lies over it, 1 has slid off behind it. */
export class Sheet {
  readonly mesh: THREE.Mesh;
  private rest: [number, number][] = [];
  private was = -1;

  constructor(
    /** Half the bike's length (m). */
    private half = 1.6,
  ) {
    const geo = new THREE.PlaneGeometry(2.9, half * 2 + 2, 44, 64).rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) this.rest.push([p.getX(i), p.getZ(i)]);
    const mat = inAir(
      new THREE.MeshStandardMaterial({
        color: '#9c8462',
        roughness: 0.95,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
      { ownSand: true },
    );
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.name = 'sheet';
    this.mesh.frustumCulled = false;
    this.slide(0);
  }

  slide(gone: number) {
    if (gone === this.was) return;
    this.was = gone;
    const p = this.mesh.geometry.attributes.position;
    this.rest.forEach(([x, z], i) => {
      // It runs back over the seat; what is past the tail lies in heaps on the sand.
      let at = z - gone * (this.half * 2 + 2.6);
      const past = Math.max(0, -this.half - 0.35 - at);
      at += past * 0.72;
      const over = under(at / this.half);
      const wide = Math.abs(x);
      const drop = Math.max(0, wide - 0.32);
      const fold = Math.sin(z * 5.1 + x * 1.7) * 0.5 + Math.sin(z * 9.7 - x * 3.1) * 0.5;
      const hangs = Math.max(0.03, over + 0.04 - drop * 1.05);
      const heap = past > 0 ? 0.1 + 0.13 * Math.abs(Math.sin(past * 7 + x * 2.3)) : 0;
      const on = over > 0 ? hangs : 0.03;
      p.setXYZ(
        i,
        Math.sign(x) * (Math.min(wide, 0.32) + drop * (hangs > 0.05 ? 0.3 : 0.62)) +
          fold * 0.045 * Math.min(1, drop * 2),
        Math.max(on, heap) + 0.025 * fold * (hangs > 0.05 ? 1 : 0.6),
        at + 0.02 * fold,
      );
    });
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}
