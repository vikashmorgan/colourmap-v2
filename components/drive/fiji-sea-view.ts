/**
 * Drive: Fiji under the sea, drawn (docs/specs/drive-fiji.md, step 3). The domes of Atlantis on
 * the sea floor, lit from inside, and the fish and sharks circling round the tube. Shown only
 * while the camera is under the surface (from above, the water hides them). Where things are:
 * lib/art/fiji-sea.ts.
 */

import * as THREE from 'three';
import {
  clearOfDeck,
  DEEP,
  DOMES,
  fishAt,
  inDeep,
  placeAt,
  SCHOOLS,
  SEA_FLOOR,
} from '@/lib/art/fiji-sea';
import { FIJI_SEA, type Track } from '@/lib/art/track';

type V3 = [number, number, number];

/** The least gap from a dome's or a school's edge to the deck (m), lap by lap. */
export const SEA_CLEAR = { DOME: 18, SCHOOL: 6 };

export interface FijiSeaView {
  group: THREE.Group;
  /** camZ: the camera's height (the road's datum). */
  update(ox: number, oy: number, s: number, t: number, camZ: number): void;
  dispose(): void;
}

const lin = (r: number, g: number, b: number): V3 => [r ** 2.2, g ** 2.2, b ** 2.2];

/** A tropical fish's colours by hue (0–1): yellow, orange, blue, violet, green, pink. */
export function fishColour(hue: number): V3 {
  const stops: V3[] = [
    lin(1, 0.85, 0.2),
    lin(1, 0.5, 0.15),
    lin(0.2, 0.75, 1),
    lin(0.6, 0.4, 1),
    lin(0.3, 0.95, 0.55),
    lin(1, 0.45, 0.7),
  ];
  const x = (((hue % 1) + 1) % 1) * stops.length;
  const i = Math.floor(x);
  const f = x - i;
  const a = stops[i % stops.length];
  const b = stops[(i + 1) % stops.length];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** A fish 1 m long along +x: a flat diamond body and a forked tail. */
export function fishGeometry(): THREE.BufferGeometry {
  const p = [
    // Body, both faces.
    0.55, 0, 0, 0, 0.18, 0, -0.3, 0, 0, 0.55, 0, 0, -0.3, 0, 0, 0, -0.18, 0, 0.55, 0, 0, 0, 0, 0.07,
    0, 0.18, 0, 0.55, 0, 0, 0, -0.18, 0, 0, 0, 0.07,
    // Tail.
    -0.3, 0, 0, -0.5, 0.16, 0, -0.42, 0, 0, -0.3, 0, 0, -0.42, 0, 0, -0.5, -0.16, 0,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return g;
}

function domeGroup(r: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.35, 0.95, 1),
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
  );
  g.add(glass);
  // The ribs of the dome, lit.
  const rib = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.6, 1.4, 1.5),
    toneMapped: false,
  });
  for (let i = 0; i < 8; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.18, 4, 32, Math.PI), rib);
    ring.rotation.y = (i / 8) * Math.PI;
    g.add(ring);
  }
  const base = new THREE.Mesh(new THREE.TorusGeometry(r, 0.5, 6, 48), rib);
  base.rotation.x = Math.PI / 2;
  g.add(base);
  // Inside: a few towers with warm windows, the tallest at the middle.
  const tower = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.3, 0.95, 0.55),
    toneMapped: false,
  });
  const body = new THREE.MeshLambertMaterial({ color: new THREE.Color(0.75, 0.82, 0.86) });
  const n = 3 + (seed % 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed;
    const d = i === 0 ? 0 : r * (0.35 + 0.15 * Math.sin(seed + i));
    const h = r * (i === 0 ? 0.75 : 0.3 + 0.2 * Math.abs(Math.sin(seed * 3 + i)));
    const w = r * 0.09;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.7, w, h, 6), body);
    b.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d);
    g.add(b);
    const lit = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.72, w * 0.72, h * 0.08, 6), tower);
    lit.position.set(Math.cos(a) * d, h * 0.9, Math.sin(a) * d);
    g.add(lit);
  }
  return g;
}

export function buildFijiSeaView(track: Track): FijiSeaView {
  const group = new THREE.Group();
  group.visible = false;
  const fishGeo = fishGeometry();
  // No fog on the fish: they're near, and the blue would wash their colours out behind the glass.
  const fishMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false });
  const sharkMat = new THREE.MeshLambertMaterial({
    color: new THREE.Color(0.32, 0.38, 0.44),
    side: THREE.DoubleSide,
  });
  const fishCount = SCHOOLS.filter((k) => !k.shark).reduce((a, k) => a + k.n, 0);
  const sharkCount = SCHOOLS.filter((k) => k.shark).reduce((a, k) => a + k.n, 0);
  const fish = new THREE.InstancedMesh(fishGeo, fishMat, fishCount);
  const sharks = new THREE.InstancedMesh(fishGeo, sharkMat, sharkCount);
  fish.frustumCulled = false;
  sharks.frustumCulled = false;
  {
    let n = 0;
    const c = new THREE.Color();
    for (const k of SCHOOLS) {
      if (k.shark) continue;
      for (let i = 0; i < k.n; i++) {
        const col = fishColour(k.hue + (i % 5) * 0.015);
        fish.setColorAt(n++, c.setRGB(col[0], col[1], col[2]));
      }
    }
  }
  group.add(fish, sharks);

  /** The domes and schools for one lap, those clear of that lap's deck. */
  let lap = Number.NaN;
  let domes: THREE.Group[] = [];
  let schools: { k: (typeof SCHOOLS)[number]; x: number; y: number; z: number }[] = [];
  const domeAt: { x: number; y: number }[] = [];
  const clearDomes = () => {
    for (const d of domes) {
      group.remove(d);
      d.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
    }
    domes = [];
    domeAt.length = 0;
  };
  const setLap = (l: number) => {
    lap = l;
    clearDomes();
    DOMES.forEach((d, i) => {
      if (clearOfDeck(track, l, d.s, d.u) < d.r + SEA_CLEAR.DOME) return;
      const p = placeAt(track, l, d.s, d.u, SEA_FLOOR);
      const g = domeGroup(d.r, i + 1);
      g.position.y = SEA_FLOOR;
      group.add(g);
      domes.push(g);
      domeAt.push({ x: p.x, y: p.y });
    });
    schools = SCHOOLS.filter((k) => clearOfDeck(track, l, k.s, k.u) > k.r + SEA_CLEAR.SCHOOL).map(
      (k) => ({ k, ...placeAt(track, l, k.s, k.u, FIJI_SEA - k.depth) }),
    );
  };

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pv = new THREE.Vector3();
  /** Fish a little bigger than life, so they read at speed. */
  const one = new THREE.Vector3(2.4, 2.4, 2.4);
  const big = new THREE.Vector3(4, 4, 4);

  return {
    group,
    update(ox, oy, s, t, camZ) {
      const near = inDeep(s, 500) !== null;
      group.visible = near && camZ < FIJI_SEA + 0.5;
      if (!group.visible) return;
      const l = Math.floor((s - DEEP.FROM + 500) / DEEP.LAP);
      if (l !== lap) setLap(l);
      domes.forEach((g, i) => {
        g.position.x = domeAt[i].x - ox;
        g.position.z = -(domeAt[i].y - oy);
      });
      let nf = 0;
      let ns = 0;
      for (const sc of schools) {
        for (let i = 0; i < sc.k.n; i++) {
          const f = fishAt(sc.k, i, t);
          pv.set(sc.x + f.dx - ox, sc.z + f.dz, -(sc.y + f.dy - oy));
          q.setFromAxisAngle(up, f.h);
          m4.compose(pv, q, sc.k.shark ? big : one);
          if (sc.k.shark) sharks.setMatrixAt(ns++, m4);
          else fish.setMatrixAt(nf++, m4);
        }
      }
      fish.count = nf;
      sharks.count = ns;
      fish.instanceMatrix.needsUpdate = true;
      sharks.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      clearDomes();
      fishGeo.dispose();
      fishMat.dispose();
      sharkMat.dispose();
      fish.dispose();
      sharks.dispose();
    },
  };
}
