/**
 * Mars, step 1 toward the Rebel world (lib/art/rebel-world.ts): the radio-dish fields, the Rebel
 * carriers landed in the sand, and the huge orange moon. The placement is pure; here the meshes.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { carrier } from '@/components/space/capital-ships';
import { marsHeight } from '@/lib/art/mars';
import {
  DISH,
  type DishArray,
  dishSpots,
  HULK,
  type LandedHulk,
  moonOffset,
  REBEL_MOON,
} from '@/lib/art/rebel-world';
import { disposeGroup } from './track-view';
import { glowSprite } from './vehicles';

export interface RebelWorldView {
  group: THREE.Group;
  update(ox: number, oy: number, t: number): void;
  dispose(): void;
}

/** View axes from the world's: x east, y up, z south. */
const view = (x: number, y: number, ox: number, oy: number) => [x - ox, -(y - oy)] as const;

/** One dish: a lattice stand, a hub, a deep dish turned to the sky with its feed on struts. */
export function dishGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const legs = 4;
  for (let i = 0; i < legs; i++) {
    const a = (i / legs) * Math.PI * 2;
    const leg = new THREE.CylinderGeometry(0.25, 0.35, DISH.hub, 5);
    leg.translate(0, DISH.hub / 2, 0);
    leg.rotateZ(0.06);
    leg.rotateY(a);
    leg.translate(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6);
    parts.push(leg);
  }
  const hub = new THREE.BoxGeometry(3, 2.4, 3);
  hub.translate(0, DISH.hub, 0);
  parts.push(hub);
  // The dish: a shallow bowl, its open side up and tipped back.
  const bowl = new THREE.SphereGeometry(DISH.r, 20, 6, 0, Math.PI * 2, 0, 0.75);
  bowl.rotateX(Math.PI);
  bowl.translate(0, DISH.r * 0.95, 0);
  bowl.rotateX(-0.9);
  bowl.translate(0, DISH.hub + 0.6, 0);
  parts.push(bowl);
  const feed = new THREE.CylinderGeometry(0.15, 0.15, DISH.r * 0.9, 4);
  feed.translate(0, DISH.r * 0.45, 0);
  feed.rotateX(-0.9);
  feed.translate(0, DISH.hub + 1.2, 0);
  parts.push(feed);
  const geo = mergeGeometries(parts.map((p) => p.toNonIndexed())) as THREE.BufferGeometry;
  for (const p of parts) p.dispose();
  return geo;
}

/** The orange moon: banded, cratered with soft dark patches, hazy at its rim. */
export function moonMesh(): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(REBEL_MOON.r, 48, 32);
  const cols: number[] = [];
  const p = geo.attributes.position;
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / REBEL_MOON.r;
    const y = p.getY(i) / REBEL_MOON.r;
    const z = p.getZ(i) / REBEL_MOON.r;
    const band = 0.5 + 0.5 * Math.sin(y * 9 + Math.sin(x * 4) * 0.8);
    const spots = Math.sin(x * 13 + z * 7) * Math.sin(y * 11 - z * 5);
    const k = 0.78 + 0.14 * band - 0.18 * Math.max(0, spots);
    c.setRGB(0.95 * k, 0.32 * k, 0.07 * k);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false });
  g.add(new THREE.Mesh(geo, mat));
  const haze = glowSprite('#ff8a40', REBEL_MOON.r * 3.4, 0.35);
  (haze.material as THREE.SpriteMaterial).fog = false;
  g.add(haze);
  g.userData.moon = true;
  return g;
}

/** A landed Rebel carrier: rusted, sunk in the sand, its engines cold. */
export function hulkMesh(h: LandedHulk): THREE.Group {
  const v = carrier(h.model, null, 0x6e5240);
  // Cold engines: no flames, no glow.
  v.group.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial) o.visible = false;
    if (o instanceof THREE.Sprite) o.visible = false;
  });
  v.group.scale.setScalar(HULK.scale);
  const g = new THREE.Group();
  g.add(v.group);
  // Nose toward its heading, a little down, rolled.
  g.rotation.set(0, Math.atan2(Math.cos(h.h), -Math.sin(h.h)), 0);
  v.group.rotation.set(0.06, 0, h.roll);
  return g;
}

export function buildRebelWorldView(arrays: DishArray[], hulks: LandedHulk[]): RebelWorldView {
  const group = new THREE.Group();
  const metal = new THREE.MeshLambertMaterial({
    color: 0x8a7a6a,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const dishGeo = dishGeometry();
  const fields = arrays.map((a) => {
    const spots = dishSpots(a);
    const mesh = new THREE.InstancedMesh(dishGeo, metal, spots.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    // All turned the same way, each a touch off.
    spots.forEach((s, i) => {
      const yaw = a.h + Math.PI / 2 + 0.08 * Math.sin(a.seed * 17 + i * 3.1);
      q.setFromEuler(new THREE.Euler(0, yaw, 0));
      m.compose(
        new THREE.Vector3(s.x - a.x, marsHeight(s.x, s.y), -(s.y - a.y)),
        q,
        new THREE.Vector3(1, 1, 1),
      );
      mesh.setMatrixAt(i, m);
    });
    // The field's warning lamps: a few small red lights on the hubs.
    const lamps = spots
      .filter((_, i) => i % 3 === 0)
      .map((s) => {
        const l = glowSprite('#ff4a2a', 4, 0.7);
        l.position.set(s.x - a.x, marsHeight(s.x, s.y) + DISH.hub + 2, -(s.y - a.y));
        return l;
      });
    const obj = new THREE.Group();
    obj.add(mesh, ...lamps);
    group.add(obj);
    return { obj, a, lamps };
  });
  const landed = hulks.map((h) => {
    const obj = hulkMesh(h);
    group.add(obj);
    return { obj, h, base: marsHeight(h.x, h.y) - h.sink };
  });
  const moon = moonMesh();
  group.add(moon);
  return {
    group,
    update(ox, oy, t) {
      for (const f of fields) {
        f.obj.visible = Math.hypot(f.a.x - ox, f.a.y - oy) < 5200;
        const [x, z] = view(f.a.x, f.a.y, ox, oy);
        f.obj.position.set(x, 0, z);
        f.lamps.forEach((l, i) => {
          l.visible = Math.sin(t * 1.6 + i * 1.3) > 0.2;
        });
      }
      for (const l of landed) {
        l.obj.visible = Math.hypot(l.h.x - ox, l.h.y - oy) < 5200;
        const [x, z] = view(l.h.x, l.h.y, ox, oy);
        l.obj.position.set(x, l.base, z);
      }
      // The moon is that far: it stays put in the sky as you drive.
      moon.position.set(...moonOffset());
    },
    dispose() {
      dishGeo.dispose();
      disposeGroup(group);
    },
  };
}
