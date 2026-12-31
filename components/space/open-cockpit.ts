/**
 * The open cockpit of your ship (docs/specs/drive-space.md, "Round 54"). Asked 2026-12-31: "ships
 * without hull so u see the robot in it. Driving. Décapotable. With small window round in front as
 * option".
 *
 * A hull is opened: a hole is cut in its back, with a padded rim, a dark well and a seat. Without a
 * hull the seat stands on the wing. Your robot sits there with its fists on the yoke, and a small round
 * window can stand before it. All sizes are the racing frames' own; `size` fits them to another ship.
 */

import * as THREE from 'three';
import { HULL_MATERIAL, hullMaterial } from '@/components/drive/vehicles';
import type { Dressed } from '@/components/mothership/cowboy';
import { sitOn } from '@/components/ride/bike-kit';
import type { ShipLook } from '@/lib/art/space-paint';
import { neonColour, shipHull } from './ship-paint';

/** Makes the robot who flies it. */
export type Driver = () => Dressed;

export interface Cockpit {
  seat(robot: Dressed): void;
  /** Whether he is in it. */
  board(on: boolean): void;
  /** `turn` is -1..1, right is +1. */
  update(t: number, speedN: number, turn: number): void;
}

/** The hole's half width and half length, and how deep the well is. */
const HOLE = { x: 0.46, z: 0.72, deep: 0.46 };
/** How tall the robot sits, against the size it stands at. */
export const DRIVER_SIZE = 1.2;
const RIM = 40;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * Cuts an upright oval out of everything in `body` above `floor`: faces inside it go, and the edge of
 * what is left is drawn out to the oval, so that it is clean whatever the mesh.
 */
export function cutOval(
  body: THREE.Object3D,
  { z, rx, rz, floor }: { z: number; rx: number; rz: number; floor: number },
) {
  body.updateWorldMatrix(true, true);
  const toBody = body.matrixWorld.clone().invert();
  const p = V(0, 0, 0);
  body.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.geometry.index) return;
    const to = toBody.clone().multiply(o.matrixWorld);
    const back = to.clone().invert();
    const pos = o.geometry.attributes.position as THREE.BufferAttribute;
    const inside = new Uint8Array(pos.count);
    let any = false;
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(to);
      const d = Math.hypot(p.x / rx, (p.z - z) / rz);
      if (d >= 1 || p.y < floor) continue;
      inside[i] = 1;
      any = true;
      if (d < 1e-6) continue;
      p.set(p.x / d, p.y, z + (p.z - z) / d).applyMatrix4(back);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    if (!any) return;
    const old = o.geometry.index.array;
    const kept: number[] = [];
    for (let i = 0; i < old.length; i += 3) {
      const [a, b, c] = [old[i], old[i + 1], old[i + 2]];
      if (!(inside[a] && inside[b] && inside[c])) kept.push(a, b, c);
    }
    o.geometry.setIndex(kept);
  });
}

/** How high the ship's back is over a point of it. */
function backOf(body: THREE.Object3D) {
  const skin: THREE.Mesh[] = [];
  body.updateWorldMatrix(true, true);
  body.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material.name === HULL_MATERIAL) skin.push(o);
  });
  const ray = new THREE.Raycaster();
  return (x: number, z: number, none: number) => {
    ray.set(body.localToWorld(V(x, 9, z)), V(0, -1, 0));
    const hit = ray.intersectObjects(skin, false)[0];
    return hit ? body.worldToLocal(hit.point.clone()).y : none;
  };
}

/** The well under the rim: its wall down to a floor. */
function well(rim: THREE.Vector3[], floor: number, z: number, mat: THREE.Material) {
  const at: number[] = [];
  const index: number[] = [];
  const n = rim.length;
  for (const r of rim) at.push(r.x, r.y, r.z);
  for (const r of rim) at.push(r.x * 0.86, floor, z + (r.z - z) * 0.9);
  at.push(0, floor, z);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    index.push(i, j, n + i, j, n + j, n + i, n + i, n + j, 2 * n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

/** Opens a ship and puts a seat in it. `z` is where along the body the cockpit is. */
export function openCockpit(
  body: THREE.Object3D,
  look: ShipLook,
  env: THREE.Texture | null,
  { z, size }: { z: number; size: number },
): Cockpit {
  const bare = look.glass === 'none';
  const back = backOf(body);
  const top = back(0, z, 0.5 * size);
  const [rx, rz] = [HOLE.x * size, HOLE.z * size];
  const metal = hullMaterial(shipHull(look.colour), env);
  const dark = new THREE.MeshStandardMaterial({
    color: 0x17110d,
    roughness: 0.85,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  const leather = new THREE.MeshStandardMaterial({ color: 0x6b3d22, roughness: 0.62 });
  const glow = new THREE.MeshBasicMaterial({
    color: neonColour(look) ?? new THREE.Color('#ffa040').multiplyScalar(1.4),
    toneMapped: false,
  });

  if (!bare) {
    const rim = Array.from({ length: RIM }, (_, i) => {
      const a = (i / RIM) * Math.PI * 2;
      const [x, at] = [Math.cos(a) * rx, z + Math.sin(a) * rz];
      return V(x, back(x, at, top - 0.1 * size), at);
    });
    const floor = top - HOLE.deep * size;
    cutOval(body, { z, rx, rz, floor });
    const edge = new THREE.CatmullRomCurve3(rim, true);
    const pad = new THREE.Mesh(new THREE.TubeGeometry(edge, 96, 0.052 * size, 10, true), leather);
    pad.name = 'cockpit rim';
    body.add(pad, well(rim, floor, z, dark));
  }

  // From here on in the frames' own sizes, with the ship's back at 0.
  const kit = new THREE.Group();
  kit.name = 'cockpit';
  kit.position.set(0, top, z);
  kit.scale.setScalar(size);
  body.add(kit);
  const put = (g: THREE.BufferGeometry, m: THREE.Material, at: THREE.Vector3, to = kit) => {
    const o = new THREE.Mesh(g, m);
    o.position.copy(at);
    to.add(o);
    return o;
  };
  const sits = V(0, bare ? 0.2 : -0.16, -0.24);
  // A bucket seat: a pan and a rounded back.
  put(
    new THREE.CapsuleGeometry(0.13, 0.22, 4, 14),
    leather,
    V(0, sits.y - 0.16, sits.z + 0.04),
  ).rotation.z = Math.PI / 2;
  const rest = put(
    new THREE.SphereGeometry(0.3, 24, 14),
    leather,
    V(0, sits.y + 0.22, sits.z - 0.3),
  );
  rest.scale.set(0.9, 1.25, 0.26);
  rest.rotation.x = -0.12;
  if (bare) {
    // What holds the seat, and the bar for his feet.
    put(new THREE.CylinderGeometry(0.17, 0.26, 0.16, 20), metal, V(0, 0.0, sits.z));
    const bar = put(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 10), metal, V(0, 0.08, 0.62));
    bar.rotation.z = Math.PI / 2;
  }

  // The yoke on its column, with a lit dial.
  const helm = V(0, sits.y + 0.36, sits.z + 0.56);
  const foot = V(0, bare ? 0.02 : -HOLE.deep, 0.52);
  const way = helm.clone().sub(foot);
  const column = put(
    new THREE.CylinderGeometry(0.03, 0.045, way.length(), 10),
    metal,
    foot.clone().addScaledVector(way, 0.5),
  );
  column.quaternion.setFromUnitVectors(V(0, 1, 0), way.clone().normalize());
  const yoke = new THREE.Group();
  yoke.position.copy(helm);
  yoke.rotation.x = 0.35;
  kit.add(yoke);
  put(new THREE.TorusGeometry(0.17, 0.02, 8, 28), leather, V(0, 0, 0), yoke);
  put(new THREE.CircleGeometry(0.05, 20), glow, V(0, 0, -0.012), yoke).rotation.y = Math.PI;
  put(new THREE.BoxGeometry(0.32, 0.03, 0.02), metal, V(0, 0, 0), yoke);

  if (look.screen === 'round') {
    const R = 0.33;
    const front = bare
      ? V(0, 0.56, 0.66)
      : V(0, back(0, z + rz, top) / size - top / size + R * 0.72, HOLE.z + 0.04);
    const pane = new THREE.Group();
    pane.name = 'round window';
    pane.position.copy(front);
    pane.rotation.x = -0.32;
    kit.add(pane);
    // A porthole's flat ring with its bolts, so that it reads as a window and not as a wheel.
    const ring = put(new THREE.TorusGeometry(R, 0.042, 10, 48), metal, V(0, 0, 0), pane);
    ring.scale.z = 0.55;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      put(
        new THREE.SphereGeometry(0.013, 8, 6),
        dark,
        V(Math.cos(a) * R, Math.sin(a) * R, 0.022),
        pane,
      );
    }
    // Bowed out to the wind, in smoked amber, with two streaks of sky on it.
    const bow = new THREE.SphereGeometry(1, 40, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    bow.rotateX(Math.PI / 2);
    const glass = put(
      bow,
      new THREE.MeshPhysicalMaterial({
        color: 0x8a4a18,
        transparent: true,
        opacity: 0.46,
        roughness: 0.04,
        metalness: 0,
        clearcoat: 1,
        envMap: env,
        envMapIntensity: 1.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      V(0, 0, 0),
      pane,
    );
    glass.scale.set(R, R, 0.07);
    const sky = new THREE.MeshBasicMaterial({
      color: 0xffecd0,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (const [x, wide, long] of [
      [-0.07, 0.055, 0.42],
      [0.02, 0.02, 0.42],
    ]) {
      const streak = put(new THREE.PlaneGeometry(wide, long), sky, V(x, 0.03, 0.075), pane);
      streak.rotation.z = -0.6;
      streak.renderOrder = 6;
    }
    glass.renderOrder = 5;
    // In a hull it stands in the hull itself; without one, on two legs.
    for (const s of bare ? [-1, 1] : []) {
      const stem = 0.3;
      const leg = put(
        new THREE.CylinderGeometry(0.018, 0.022, stem + 0.08, 8),
        metal,
        V(s * 0.13, -R - stem / 2 + 0.02, 0),
        pane,
      );
      leg.rotation.z = s * 0.1;
    }
  }

  let robot: Dressed | null = null;
  const update = (t: number, speedN: number, turn: number) => {
    if (!robot?.root.visible) return;
    // Seen from behind +x is left: a right turn takes the yoke and him the other way.
    yoke.rotation.z = 0.6 * turn;
    yoke.updateMatrix();
    const grip = (s: number) => V(s * 0.17, 0, 0).applyMatrix4(yoke.matrix);
    sitOn(robot, kit, {
      seat: sits,
      hands: [grip(1), grip(-1)],
      feet: [1, -1].map((s) => V(s * 0.13, bare ? 0.12 : -0.3, bare ? 0.62 : 0.66)) as [
        THREE.Vector3,
        THREE.Vector3,
      ],
      t,
      low: 0.06 + 0.22 * speedN,
      out: -0.3 * turn,
      look: -0.45 * turn,
      roll: 0,
    });
  };
  return {
    seat(r) {
      robot = r;
      r.root.name = 'driver';
      r.root.scale.multiplyScalar(DRIVER_SIZE);
      kit.add(r.root);
      update(0, 0, 0);
    },
    board(on) {
      if (robot) robot.root.visible = on;
    },
    update,
  };
}
