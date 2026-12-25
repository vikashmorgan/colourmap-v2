/**
 * The space ships' other reactors (docs/specs/drive-space.md, "Round 40"; asked 2026-12-25: "show me
 * diff reactor types for the ships"). Each stands where the turbine would, in the pod's frame: intake
 * toward +z, mouth at z -1.22 with only fire behind it.
 */

import * as THREE from 'three';
import type { FrameMats } from '@/components/drive/ship-frames';

export type ReactorShape = 'ring' | 'slit' | 'cluster';

/** One flame at a reactor's mouth: where, its half width and height, its share of the length. */
export interface MouthFlame {
  x: number;
  y: number;
  w: number;
  h: number;
  lenK: number;
}

const CLUSTER_R = 0.23;
/** The three bells of a cluster: one on top, two below. */
const BELLS = [0, 1, 2].map((i) => {
  const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
  return { x: Math.cos(a) * CLUSTER_R, y: Math.sin(a) * CLUSTER_R };
});

/** A long outer flame and a short hot core, cut to the mouth's shape. */
export function reactorFlames(shape?: ReactorShape): MouthFlame[] {
  if (shape === 'ring')
    return [
      { x: 0, y: 0, w: 0.45, h: 0.45, lenK: 0.8 },
      { x: 0, y: 0, w: 0.2, h: 0.2, lenK: 1 },
    ];
  if (shape === 'slit')
    return [
      { x: 0, y: 0, w: 0.6, h: 0.13, lenK: 0.9 },
      { x: 0, y: 0, w: 0.36, h: 0.07, lenK: 0.55 },
    ];
  if (shape === 'cluster')
    return BELLS.flatMap((b) => [
      { ...b, w: 0.15, h: 0.15, lenK: 0.85 },
      { ...b, w: 0.08, h: 0.08, lenK: 0.5 },
    ]);
  return [
    { x: 0, y: 0, w: 0.3, h: 0.3, lenK: 1 },
    { x: 0, y: 0, w: 0.16, h: 0.16, lenK: 0.55 },
  ];
}

/** A turned part along the pod, from its radii (r, z). */
function turned(prof: [number, number][], mat: THREE.Material, seg = 36): THREE.Mesh {
  const pts = prof.map(([r, z]) => new THREE.Vector2(r, z));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat);
  m.rotation.x = Math.PI / 2;
  return m;
}

function halo(r: number, tube: number, z: number, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 40), mat);
  m.position.z = z;
  return m;
}

const hollow = () =>
  new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.8, side: THREE.BackSide });

/** An open hoop you can see through, a long spike held in its middle by three vanes. */
function ring(pod: THREE.Group, m: FrameMats) {
  pod.add(
    turned(
      [
        [0.47, -1.2],
        [0.56, -1.05],
        [0.6, -0.5],
        [0.56, 0.1],
        [0.48, 0.2],
        [0.46, 0.1],
        [0.48, -0.5],
        [0.47, -1.2],
      ],
      m.paint,
      44,
    ),
    turned(
      [
        [0.001, -1.2],
        [0.13, -0.85],
        [0.18, -0.3],
        [0.14, 0.4],
        [0.001, 0.95],
      ],
      m.trim,
      24,
    ),
  );
  for (let i = 0; i < 3; i++) {
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.36, 0.5), m.dark);
    vane.position.set(0, 0.32, -0.35);
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI * 2) / 3;
    arm.add(vane);
    pod.add(arm);
  }
  pod.add(halo(0.47, 0.028, -1.2, m.light), halo(0.49, 0.018, 0.2, m.light));
}

/** A broad flat housing with one wide slit across its back. */
function slit(pod: THREE.Group, m: FrameMats) {
  const flat = new THREE.Group();
  flat.scale.set(1.55, 0.52, 1);
  flat.add(
    turned(
      [
        [0.4, -1.2],
        [0.45, -1.05],
        [0.47, -0.3],
        [0.42, 0.5],
        [0.3, 1.0],
        [0.001, 1.15],
      ],
      m.paint,
    ),
  );
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.3, 0.6, 32, 1, true), hollow());
  inner.rotation.x = -Math.PI / 2;
  inner.position.z = -0.9;
  const back = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32), m.dark);
  back.rotation.y = Math.PI;
  back.position.z = -0.62;
  flat.add(inner, back, halo(0.4, 0.035, -1.2, m.light));
  pod.add(flat);
  // Two guide blades standing in the mouth.
  for (const x of [-0.22, 0.22]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.36, 0.3), m.trim);
    blade.position.set(x, 0, -1.02);
    pod.add(blade);
  }
}

/** A short round housing that opens into three small bells. */
function cluster(pod: THREE.Group, m: FrameMats) {
  pod.add(
    turned(
      [
        [0.001, -0.62],
        [0.36, -0.6],
        [0.46, -0.4],
        [0.46, 0.5],
        [0.42, 1.02],
        [0.35, 1.1],
      ],
      m.paint,
    ),
    halo(0.37, 0.028, 1.08, m.light),
  );
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.5, 28, 1, true), hollow());
  inner.rotation.x = Math.PI / 2;
  inner.position.z = 0.85;
  const stop = new THREE.Mesh(new THREE.CircleGeometry(0.36, 28), m.dark);
  stop.position.z = 0.62;
  pod.add(inner, stop);
  for (const b of BELLS) {
    const bell = new THREE.Group();
    bell.position.set(b.x, b.y, 0);
    const skin = turned(
      [
        [0.17, -1.2],
        [0.15, -1.0],
        [0.09, -0.75],
        [0.1, -0.55],
      ],
      m.trim,
      24,
    );
    const throat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.16, 0.5, 20, 1, true),
      hollow(),
    );
    throat.rotation.x = Math.PI / 2;
    throat.position.z = -0.95;
    bell.add(skin, throat, halo(0.17, 0.018, -1.2, m.light));
    pod.add(bell);
  }
}

/** Builds a reactor of this shape into its pod. */
export function reactorPod(pod: THREE.Group, shape: ReactorShape, m: FrameMats) {
  pod.userData.reactor = shape;
  if (shape === 'ring') ring(pod, m);
  else if (shape === 'slit') slit(pod, m);
  else cluster(pod, m);
}
