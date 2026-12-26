/**
 * Draws many crystals at once (docs/specs/drive-space.md, "Round 27: the crystals"): one instanced
 * mesh for each shape and look, the light they spill on the ground round them, and a lighter far
 * copy. The places are lib/art/space-crystals.ts.
 */

import * as THREE from 'three';
import {
  CRYSTAL_LOOKS,
  type CrystalLook,
  type CrystalShape,
  crystalShards,
} from '@/lib/art/crystals';
import type { Rock } from '@/lib/art/space';
import {
  CRYSTAL_FOOT,
  CRYSTAL_ZONES,
  type CrystalSpot,
  crystalAxes,
  zoneCrystals,
} from '@/lib/art/space-crystals';
import { CRYSTAL_METEORS, clusterSpots } from '@/lib/art/space-meteors';
import { rockShape, rockSkin } from './copper';
import { crystalGeometry, crystalSkin, stepCrystals } from './crystals';
import { AIR, AIR_GLSL, inAir } from './mars-air';

/** Past this many times its own reach, a group is drawn the light way. */
const FAR_AT = 12;
/** How many shards the far copy of a burst keeps, the biggest first (they are listed so). */
const FAR_SHARDS: Partial<Record<CrystalShape, number>> = { spray: 12, cluster: 14, sprig: 3 };

const lookOf = (id: string): CrystalLook => {
  const l = CRYSTAL_LOOKS.find((k) => k.id === id);
  if (!l) throw new Error(`No crystal look called ${id}`);
  return l;
};

/** A shape's geometry and faces, shared by everything that draws it. */
function shapeOf(shape: CrystalShape, far: boolean) {
  const all = crystalShards(shape);
  const shards = far ? all.slice(0, FAR_SHARDS[shape]) : all;
  return { ...crystalGeometry(shards), count: shards.length };
}

export function spotMatrix(s: CrystalSpot): THREE.Matrix4 {
  const [x, y, z] = crystalAxes(s).map((v) => new THREE.Vector3(...v));
  return new THREE.Matrix4()
    .makeBasis(x, y, z)
    .scale(new THREE.Vector3(s.size, s.size, s.size))
    .setPosition(...s.at);
}

export interface CrystalFieldOptions {
  /** On Mars: in its light, sky and dust. */
  air?: boolean;
  /** In space: where the sun is. */
  sun?: THREE.Vector3;
}

export interface CrystalField {
  group: THREE.Group;
  /** Once a frame: the breathing light, and near or far drawing. */
  update(t: number, camera: THREE.Camera): void;
  /** Puts the same crystals, in the same order, somewhere else. */
  move(spots: CrystalSpot[]): void;
  dispose(): void;
}

export function crystalField(spots: CrystalSpot[], o: CrystalFieldOptions = {}): CrystalField {
  const group = new THREE.Group();
  const trash: { dispose(): void }[] = [];
  const shapes = new Map<string, ReturnType<typeof shapeOf>>();
  const get = (shape: CrystalShape, far: boolean) => {
    const key = `${shape}${far}`;
    let g = shapes.get(key);
    if (!g) {
      g = shapeOf(shape, far);
      trash.push(g.geo, g.faces);
      shapes.set(key, g);
    }
    return g;
  };
  const kinds = new Map<string, CrystalSpot[]>();
  for (const s of spots) {
    const key = `${s.shape}/${s.look}`;
    kinds.set(key, [...(kinds.get(key) ?? []), s]);
  }
  const pairs: { near: THREE.InstancedMesh; far: THREE.InstancedMesh; of: number[] }[] = [];
  for (const list of kinds.values()) {
    const look = lookOf(list[0].look);
    const make = (far: boolean) => {
      const g = get(list[0].shape, far);
      const skin = crystalSkin(g.faces, g.count, look, {
        detail: far ? 'far' : 'near',
        air: o.air,
        sun: o.sun,
        fog: !o.air,
        foot: o.air ? CRYSTAL_FOOT[list[0].shape] : undefined,
      });
      const m = new THREE.InstancedMesh(g.geo, skin, list.length);
      list.forEach((s, i) => {
        m.setMatrixAt(i, spotMatrix(s));
      });
      m.computeBoundingSphere();
      m.userData.crystals = list.length;
      trash.push(skin, m);
      group.add(m);
      return m;
    };
    pairs.push({ near: make(false), far: make(true), of: list.map((s) => spots.indexOf(s)) });
  }
  let stones: THREE.Object3D | null = null;
  if (o.air) {
    const m = footstones(spots);
    stones = m;
    if (m) {
      group.add(m);
      trash.push(m.geometry, m.material, m);
    }
  }
  const light = auras(spots, o.air ?? false);
  if (light) {
    group.add(light);
    trash.push(light.geometry, light.material);
  }
  const eye = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const show = (far: boolean, p: (typeof pairs)[number]) => {
    p.near.visible = !far;
    p.far.visible = far;
  };
  for (const p of pairs) show(true, p);
  // The middle of the colony decides, by its biggest crystal.
  const big = Math.max(1, ...spots.map((s) => s.size));
  return {
    group,
    update(t, camera) {
      stepCrystals(t);
      if (!group.visible) return;
      camera.getWorldPosition(eye);
      // Far off, the stones are lost in the dust.
      if (stones) stones.visible = pairs.some((p) => p.near.visible);
      for (const p of pairs) {
        const ball = p.near.boundingSphere as THREE.Sphere;
        mid.copy(ball.center).applyMatrix4(group.matrixWorld);
        show(mid.distanceTo(eye) - ball.radius > big * FAR_AT, p);
      }
    },
    move(next) {
      for (const { near, far, of } of pairs)
        for (const m of [near, far]) {
          of.forEach((k, i) => {
            m.setMatrixAt(i, spotMatrix(next[k]));
          });
          m.instanceMatrix.needsUpdate = true;
          m.computeBoundingSphere();
        }
    },
    dispose() {
      for (const x of trash) x.dispose();
    },
  };
}

/** Broken Mars rock pushed up round the foot of each big crystal. */
function footstones(
  spots: CrystalSpot[],
): THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material> | null {
  const big = spots.filter((s) => s.size > 38 && s.shape === 'spray');
  if (!big.length) return null;
  const { geo } = rockShape({ r: 1, seed: 37, shape: [1.2, 0.8, 1] }, 3);
  // Open light, with the crystals' own warmth left to the pool on the sand.
  const n = geo.attributes.position.count;
  const bake = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) bake.set([1, 1, 0, 0], i * 4);
  geo.setAttribute('aBake', new THREE.BufferAttribute(bake, 4));
  const EACH = 5;
  const m = new THREE.InstancedMesh(
    geo,
    inAir(rockSkin(0x8f5636), { key: 'crystal-foot' }),
    big.length * EACH,
  );
  const o = new THREE.Object3D();
  big.forEach((s, k) => {
    for (let i = 0; i < EACH; i++) {
      const u = (Math.sin(k * 12.9 + i * 78.2) * 43758.5 + 1e5) % 1;
      const a = ((i + u) / EACH) * Math.PI * 2;
      const wide = s.size * 0.46 * (0.85 + 0.4 * u);
      const y = s.at[1] - (CRYSTAL_FOOT[s.shape] ?? 0) * s.size;
      // Small, and more than half under the sand.
      const r = s.size * (0.035 + 0.055 * ((u * 7) % 1));
      o.position.set(s.at[0] + Math.cos(a) * wide, y - r * 0.4, s.at[2] + Math.sin(a) * wide);
      o.rotation.set(u * 5, a * 3, u * 9);
      o.scale.setScalar(r);
      o.updateMatrix();
      m.setMatrixAt(k * EACH + i, o.matrix);
    }
  });
  m.computeBoundingSphere();
  m.userData.footstones = m.count;
  return m;
}

/**
 * The light crystals give away: a soft halo behind each big glowing one, and on Mars a pool of its
 * colour on the sand (clear ones cast a little too). One drawing for them all.
 */
function auras(
  spots: CrystalSpot[],
  air: boolean,
): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> | null {
  const rows: number[][] = [];
  const c = new THREE.Color();
  for (const s of spots) {
    const l = lookOf(s.look);
    if (!l.clear || s.size < 9) continue;
    c.set(l.power ? l.glow : l.tip);
    const k = l.power ? 1 : 0.35;
    if (air) rows.push([...s.at, s.size * 2.5, c.r, c.g, c.b, 0.55 * k, 1]);
    if (l.power && s.size > 20) {
      const [, up] = crystalAxes(s);
      const at = s.at.map((v, i) => v + up[i] * s.size * 0.35);
      rows.push([...at, s.size * 2.3, c.r, c.g, c.b, 0.3, 0]);
    }
  }
  if (!rows.length) return null;
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(2, 2);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.instanceCount = rows.length;
  const part = (from: number, n: number) =>
    new THREE.InstancedBufferAttribute(
      new Float32Array(rows.flatMap((r) => r.slice(from, from + n))),
      n,
    );
  g.setAttribute('aAt', part(0, 4));
  g.setAttribute('aC', part(4, 4));
  g.setAttribute('aFlat', part(8, 1));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec4 aAt; attribute vec4 aC; attribute float aFlat; varying vec2 vU; varying vec4 vC; varying vec3 vW;
        void main(){
          vU = position.xy; vC = aC;
          vec3 mid = (modelMatrix * vec4(aAt.xyz, 1.0)).xyz; float big = aAt.w * length(modelMatrix[0].xyz);
          vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vW = aFlat > 0.5 ? mid + vec3(position.x * big, 1.5, position.y * big) : mid + (right * position.x + up * position.y) * big;
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec3 vW;
        ${AIR_GLSL}
        void main(){
          float r = min(length(vU), 1.0); float a = pow(1.0 - r, 2.2) * vC.a;
          ${air ? 'a *= 1.0 - marsHaze(vW);' : ''}
          gl_FragColor = vec4(sqrt(vC.rgb) * a, 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  m.frustumCulled = false;
  // After the sand and the sky.
  m.renderOrder = 4;
  m.userData.auras = rows.length;
  return m;
}

/** Every crystal over Mars, a field for each zone. */
export function marsCrystals(ground: number): Omit<CrystalField, 'move'> {
  const group = new THREE.Group();
  group.position.y = ground;
  const fields = CRYSTAL_ZONES.map((zone) => {
    const f = crystalField(zoneCrystals(zone), { air: true });
    f.group.userData.zone = zone;
    group.add(f.group);
    return f;
  });
  group.updateMatrixWorld(true);
  return {
    group,
    update(t, camera) {
      for (const f of fields) f.update(t, camera);
    },
    dispose() {
      for (const f of fields) f.dispose();
    },
  };
}

/**
 * Crystals breaking out of a rock: cast from outside onto the rock's own surface, so each root is
 * in the stone. `toward` is the side they grow on, in the rock's own space, `size` the biggest.
 */
export function sprout(
  rock: THREE.Mesh,
  middle: THREE.Vector3,
  toward: THREE.Vector3,
  o: {
    size: number;
    looks: string[];
    seed: number;
    n?: number;
    wide?: number;
    shape?: CrystalShape;
  },
): CrystalSpot[] {
  const { size, looks, seed, n = 9, wide = 0.7, shape = 'spray' } = o;
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const dir = toward.clone().normalize();
  const a = new THREE.Vector3(0.3, 1, 0.2).cross(dir).normalize();
  const b = dir.clone().cross(a);
  const ray = new THREE.Raycaster();
  const still = new THREE.Mesh(
    rock.geometry,
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  const out: CrystalSpot[] = [];
  for (let i = 0; i < n; i++) {
    const far = i ? wide * (0.35 + 0.65 * rnd()) : 0;
    const t = i * 2.39996 + rnd();
    const d = dir
      .clone()
      .addScaledVector(a, Math.cos(t) * far)
      .addScaledVector(b, Math.sin(t) * far)
      .normalize();
    ray.set(middle.clone().addScaledVector(d, 1e4), d.clone().negate());
    const hit = ray.intersectObject(still)[0];
    if (!hit?.face) continue;
    const up = hit.face.normal.clone().lerp(d, 0.6).addScaledVector(d.clone().sub(dir), 0.4);
    const big = i === 0 ? size : size * (i < 4 ? 0.35 + 0.3 * rnd() : 0.1 + 0.16 * rnd());
    out.push({
      shape: i < 4 ? shape : 'sprig',
      look: looks[i % looks.length],
      at: hit.point.addScaledVector(d, -0.05 * big).toArray(),
      size: big,
      up: up.toArray(),
      spin: rnd() * 6.28,
    });
  }
  still.material.dispose();
  return out;
}

/** Drifting rocks this big carry crystals (m). */
const CRYSTAL_ROCK = 45;

export interface RockCrystals {
  group: THREE.Group;
  /** Sets rock i's crystals on it, wherever it has tumbled to. */
  follow(i: number, rock: THREE.Matrix4): void;
  update(t: number, camera: THREE.Camera): void;
  dispose(): void;
}

/** Crystals on the biggest drifting rocks. `shapeFor` gives a rock's drawn shape, `size` its radius. */
export function rockCrystals(
  rocks: Rock[],
  shapeFor: (r: Rock) => THREE.BufferGeometry,
  size: number,
  sun: THREE.Vector3,
): RockCrystals {
  const group = new THREE.Group();
  const fields = new Map<number, CrystalField>();
  let n = 0;
  rocks.forEach((r, i) => {
    if (r.r < CRYSTAL_ROCK) return;
    const a = n * 2.4;
    const spots = sprout(
      new THREE.Mesh(shapeFor(r)),
      new THREE.Vector3(),
      new THREE.Vector3(Math.cos(a), 0.7, Math.sin(a)),
      { size: size * 0.62, looks: ['copper-stone'], seed: 7 + n * 13 },
    );
    const f = crystalField(spots, { sun });
    f.group.matrixAutoUpdate = false;
    group.add(f.group);
    fields.set(i, f);
    n++;
  });
  return {
    group,
    follow(i, rock) {
      const f = fields.get(i);
      if (!f) return;
      f.group.matrix.copy(rock);
      f.group.matrixWorldNeedsUpdate = true;
    },
    update(t, camera) {
      for (const f of fields.values()) f.update(t, camera);
    },
    dispose() {
      for (const f of fields.values()) f.dispose();
    },
  };
}

export interface CrystalMeteors extends Pick<CrystalField, 'group' | 'dispose'> {
  /** `time` is the battle's own clock, so the circling ones are drawn where you bump into them. */
  update(t: number, camera: THREE.Camera, time: number): void;
}

/** The crystal meteorites, each turning slowly about its long axis, and the blue cluster circling. */
export function crystalMeteors(sun: THREE.Vector3): CrystalMeteors {
  const group = new THREE.Group();
  const all = CRYSTAL_METEORS.map((m) => {
    const f = crystalField([{ ...m, at: [0, 0, 0], up: [0, 1, 0], spin: 0 }], { sun });
    f.group.matrixAutoUpdate = false;
    group.add(f.group);
    return { m, f };
  });
  const blue = crystalField(clusterSpots(0), { sun });
  group.add(blue.group);
  return {
    group,
    update(t, camera, time) {
      blue.move(clusterSpots(time));
      blue.update(t, camera);
      for (const { m, f } of all) {
        f.group.matrix.copy(spotMatrix({ ...m, size: 1, spin: m.spin + t * m.turn }));
        f.group.matrixWorldNeedsUpdate = true;
        f.update(t, camera);
      }
    },
    dispose() {
      for (const { f } of all) f.dispose();
      blue.dispose();
    },
  };
}
