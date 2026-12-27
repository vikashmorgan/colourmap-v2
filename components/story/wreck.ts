/**
 * Your ship, coming down and lying there (docs/specs/drive-story.md): the very ship you fly, bigger
 * out here, a wing gone, burning in the air and steaming on the sand, with the furrow it ploughed and
 * the pieces it lost on the way.
 */

import * as THREE from 'three';
import { Blasts } from '@/components/space/effects';
import { buildFighter, type FighterView } from '@/components/space/fighters';
import { inAir } from '@/components/space/mars-air';
import { fires } from '@/components/space/mars-fire';
import type { ShipParts } from '@/lib/art/drive-design';
import type { Vec2 } from '@/lib/art/lizard-ride';
import { DEFAULT_SPACE_DESIGN, type SpaceDesign } from '@/lib/art/space-design';
import { WRECK } from '@/lib/art/story';
import { CRASH, from, type ShipPose, wreckAt } from '@/lib/art/story-film';
import { Plume, SMOKE, STEAM } from './plume';

type Floor = (x: number, z: number) => number;
/** Out here you live in it: bigger than it looks from behind in a fight. */
export const SHIP_SIZE = 2.1;
/** The furrow: how long, how wide between its banks, how high they are (m). */
export const FURROW = { long: 108, wide: 4.6, bank: 1.5 };

/** The way it ploughed through the sand: dark in the middle, thrown up at both sides. */
export function furrow(floor: Floor): THREE.Mesh {
  const [n, m] = [90, 14];
  const pos: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const dark = new THREE.Color('#6a3d24');
  const sand = new THREE.Color('#dba06c');
  const c = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const ahead = -FURROW.long * (1 - u) + 4;
    // It begins as a scratch and deepens; its banks are ragged.
    const deep = Math.min(1, u * 2.2) * Math.min(1, (1 - u) * 14 + 0.25);
    for (let j = 0; j <= m; j++) {
      const v = (j / m) * 2 - 1;
      const rag = 0.8 + 0.2 * Math.sin(i * 1.7 + j) + 0.18 * Math.sin(i * 0.43 + v * 5);
      const [x, z] = from(WRECK.at, WRECK.yaw, ahead, v * FURROW.wide * 1.7);
      const bank = Math.exp(-(((Math.abs(v) - 0.58) / 0.17) ** 2)) * FURROW.bank * deep * rag;
      // Its outer edge dives under the dune, so that no edge shows.
      const edge = Math.max(0, Math.abs(v) - 0.86) / 0.14;
      pos.push(x, floor(x, z) + 0.05 + bank - edge * 0.5 - (i === 0 || i === n ? 0.3 : 0), z);
      const burnt = Math.max(0, 1 - Math.abs(v) / 0.5) * deep;
      c.copy(sand).lerp(dark, Math.min(1, burnt * 0.85));
      colour.push(c.r, c.g, c.b);
      if (i < n && j < m) {
        const k = i * (m + 1) + j;
        index.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(
    g,
    inAir(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), {
      ownSand: true,
      flat: true,
    }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

/** Torn plates lying along the furrow, half in the sand. */
export function scraps(floor: Floor, n = 26): THREE.InstancedMesh {
  const g = new THREE.BoxGeometry(1, 0.09, 0.7, 3, 1, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 4 + p.getZ(i) * 3) * 0.12);
  g.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(
    g,
    inAir(new THREE.MeshStandardMaterial({ color: '#8a5a3e', metalness: 0.7, roughness: 0.55 })),
    n,
  );
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const r = (k: number) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1;
    const side = i % 2 ? 1 : -1;
    const [x, z] = from(
      WRECK.at,
      WRECK.yaw,
      // The first ones lie where it first touched.
      -92 + (i / n) * 100 + r(1) * 5,
      side * (3.6 + Math.abs(r(2)) * 9),
    );
    o.position.set(x, floor(x, z) + 0.1, z);
    o.rotation.set(r(3) * 1.1, r(4) * 3, r(5) * 1.1);
    o.scale.setScalar(0.5 + Math.abs(r(6)) * 1.5);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export class Wreck {
  readonly group = new THREE.Group();
  readonly ship: FighterView;
  /** Fire and smoke it throws off in the air and as it hits. */
  readonly blasts = new Blasts();
  /** What is only there once it lies still. */
  readonly rest = new THREE.Group();
  private flame: THREE.Mesh;
  private smoke = new Plume(SMOKE);
  private steam = [new Plume(STEAM), new Plume(STEAM), new Plume(STEAM)];
  /** The furrow and the scraps: each appears as the ship has passed. */
  private track: { mesh: THREE.Mesh; all: number };
  private bits: THREE.InstancedMesh;
  private lamp = new THREE.PointLight('#ff7a2e', 0, 60, 1.6);
  private spat = 0;
  private where = new THREE.Vector3();

  constructor(
    env: THREE.Texture | null,
    floor: Floor,
    design: SpaceDesign = DEFAULT_SPACE_DESIGN,
    parts?: Partial<ShipParts>,
  ) {
    const kind = design.ship === 'garage' ? 'manta' : design.ship;
    this.ship = buildFighter(kind, env, parts, 0, { ...design, wear: 'damaged' });
    this.ship.group.scale.setScalar(SHIP_SIZE);
    this.ship.damage(0.9);
    this.ship.breakWing();
    this.ship.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = true;
      const m = o.material as THREE.Material;
      if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
    });
    const { pos, yaw } = wreckAt(floor);
    // Fire at its broken side and its tail, where the gold went in.
    const at = (ahead: number, left: number, up: number): [number, number, number] => {
      const [x, z] = from([pos[0], pos[2]], yaw, ahead, left);
      return [x, floor(x, z) + up, z];
    };
    this.flame = fires([
      { at: at(-6.5, 1.5, 0.3), r: 2.4, high: 10, lag: 0 },
      { at: at(-2.5, 6.2, 0), r: 1.6, high: 6, lag: 1.1 },
      { at: at(-17, -5, 0), r: 0.9, high: 3.4, lag: 2.2 },
      { at: at(-31, 6, 0), r: 1.1, high: 4, lag: 0.6 },
    ]);
    this.smoke.mesh.position.set(...at(-6.5, 1.5, 3.5));
    this.steam.forEach((s, i) => {
      s.mesh.position.set(...at([3.2, -0.5, -4][i], [-2.4, 3, -3.2][i], 1.6));
    });
    this.lamp.position.set(...at(-6, 3, 5));
    const mesh = furrow(floor);
    this.track = { mesh, all: mesh.geometry.index?.count ?? 0 };
    this.bits = scraps(floor);
    this.rest.add(mesh, this.bits, this.flame, this.smoke.mesh, ...this.steam.map((s) => s.mesh));
    // The lamp is always there, dark until it burns: a light more or less makes every shader again.
    this.group.add(this.ship.group, this.rest, this.blasts.group, this.lamp);
  }

  /** Where it lies now, for whoever walks into it. */
  static post(floor: Floor): { x: number; z: number; r: number; top: number } {
    const [x, , z] = wreckAt(floor).pos;
    return { x, z, r: 5.5, top: floor(x, z) + 6 };
  }

  /** `film`: it is still coming down. */
  update(t: number, dt: number, p: ShipPose, film: boolean) {
    const g = this.ship.group;
    g.position.set(...p.pos);
    g.rotation.set(-p.pitch, p.yaw, p.roll, 'YXZ');
    const flying = film && p.slide === 0 && t < 9;
    this.ship.update(t, dt, flying ? 0.5 : 0, { turn: 0, fight: 0, boost: false });
    // Lying there its engines are out.
    if (!film)
      g.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (m?.blending === THREE.AdditiveBlending) o.visible = false;
      });
    this.rest.visible = !film || t > CRASH.hit;
    this.plough(film ? Math.hypot(p.pos[0] - WRECK.at[0], p.pos[2] - WRECK.at[1]) : 0);
    // It burns where it lies, not before it gets there.
    const lit = film ? Math.max(0, Math.min(1, (t - CRASH.still + 0.6) / 1.2)) : 1;
    this.flame.visible = lit > 0.3;
    this.smoke.update(t, lit);
    for (const [i, s] of this.steam.entries())
      s.update(t + i, lit * (0.55 + 0.45 * Math.sin(t * (0.7 + i * 0.3) + i)));
    this.lamp.intensity = lit * (260 + 80 * Math.sin(t * 11) + 50 * Math.sin(t * 27));
    if (flying) {
      this.spat += dt;
      while (this.spat > 0.045) {
        this.spat -= 0.045;
        const w = this.where.set(1.4, 0.3, -3.4).applyMatrix4(g.matrixWorld);
        const high = t < CRASH.behind;
        this.blasts.burst([w.x, w.y, w.z], high ? 11 : 2.6, high ? 1.6 : 0.7);
      }
    }
    this.blasts.update(dt);
  }

  /** Only what lies behind the ship is ploughed: `left` is how far it still has to go (m). */
  private plough(left: number) {
    const u = Math.max(0, Math.min(1, 1 - (left < 0.5 ? 0 : left + 9) / FURROW.long));
    const { mesh, all } = this.track;
    // Six corners to a piece, fourteen pieces to a row.
    mesh.geometry.setDrawRange(0, left < 0.5 ? all : Math.floor((u * all) / 84) * 84);
    this.bits.count = Math.floor(u * this.bits.instanceMatrix.count);
  }

  dispose() {
    this.ship.dispose();
    this.blasts.dispose();
    this.smoke.dispose();
    for (const s of this.steam) s.dispose();
    this.rest.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
  }
}

/** Off its nose, for what flies up as it ploughs. */
export const noseOf = (p: ShipPose): Vec2 => from([p.pos[0], p.pos[2]], p.yaw, 7);
