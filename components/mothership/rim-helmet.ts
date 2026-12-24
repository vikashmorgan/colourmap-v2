/**
 * The helmet you wear (docs/specs/drive-mothership.md, "You"). He picked it on 2026-12-24 from
 * eight heads, in place of the glowing ball: a round chrome shell, a black glass face inside a thin
 * line of warm light, and one more thin line at the nape, so it stays chrome from behind.
 *
 * Built around the head's middle, in metres; +z is the way it faces.
 */

import * as THREE from 'three';

/** The shell's half sizes: across, up, deep. */
const SHELL = new THREE.Vector3(0.275, 0.28, 0.285);
/** The visor on the shell: its middle's height and half sizes (radians), and how square it is. */
const VISOR = { el: 0.05, w: 1, h: 0.68, square: 2.5 };
/** How far the glass and the light lines stand off the shell. */
const PROUD = 1.012;
const AROUND = 96;
const RINGS = 20;

export interface RimHelmetMaterials {
  chrome: THREE.Material;
  dark: THREE.Material;
  glass: THREE.Material;
  glow: THREE.Material;
}

/** The point on the shell seen from the middle at `az` (0 is the face) and `el` (up). */
function onShell(az: number, el: number): THREE.Vector3 {
  const d = new THREE.Vector3(
    Math.sin(az) * Math.cos(el),
    Math.sin(el),
    Math.cos(az) * Math.cos(el),
  );
  return d.multiplyScalar(PROUD / d.clone().divide(SHELL).length());
}

/** A point of the visor: `th` round it, `rho` from its middle (0) to its edge (1). */
function onVisor(th: number, rho: number): THREE.Vector3 {
  const c = Math.cos(th);
  const s = Math.sin(th);
  const reach =
    rho * (Math.abs(c) ** VISOR.square + Math.abs(s) ** VISOR.square) ** (-1 / VISOR.square);
  return onShell(VISOR.w * reach * c, VISOR.el + VISOR.h * reach * s);
}

/** The glass, curved with the shell. */
function visorGeometry(): THREE.BufferGeometry {
  const at: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= RINGS; j++) {
    for (let i = 0; i <= AROUND; i++) {
      const p = onVisor((i / AROUND) * Math.PI * 2, j / RINGS);
      const n = p.clone().divide(SHELL).divide(SHELL).normalize();
      at.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      if (i === AROUND || j === RINGS) continue;
      const a = j * (AROUND + 1) + i;
      const b = a + AROUND + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setIndex(index);
  return g;
}

export function rimHelmet(m: RimHelmetMaterials): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, part: string) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.part = part;
    g.add(mesh);
    return mesh;
  };
  add(new THREE.SphereGeometry(1, 64, 48), m.chrome, 'shell').scale.copy(SHELL);
  add(visorGeometry(), m.glass, 'visor');
  const rim = Array.from({ length: 80 }, (_, i) => onVisor((i / 80) * Math.PI * 2, 1));
  add(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 160, 0.012, 8, true),
    m.glow,
    'rim',
  );
  const nape = Array.from({ length: 40 }, (_, i) =>
    onShell(2.2 + (i / 39) * (Math.PI * 2 - 4.4), -0.55),
  );
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nape), 80, 0.007, 8), m.glow, 'nape');
  for (const side of [-1, 1]) {
    const ear = add(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 40), m.dark, 'ear');
    ear.rotation.z = Math.PI / 2;
    ear.position.set(side * 0.268, 0, -0.03);
  }
  add(new THREE.CylinderGeometry(0.17, 0.19, 0.1, 32), m.dark, 'neck').position.y = -0.21;
  const collar = add(new THREE.TorusGeometry(0.2, 0.045, 12, 48), m.chrome, 'collar');
  collar.rotation.x = Math.PI / 2;
  collar.position.y = -0.25;
  return g;
}
