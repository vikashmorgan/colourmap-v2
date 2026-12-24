/**
 * The fallen ring (docs/specs/drive-space.md, "Round 30: one world"): the wreck of a colossal
 * copper ring ship standing in the northern dunes, the moon hung inside it. A few of its windows
 * are still warm and the pulse still runs round it as far as the break.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { FALLEN_RING, RING_GAP } from '@/lib/art/mars-ring';
import { copperSkin, type Forge, halos, nearAndFar } from './copper';
import { AIR, inAir } from './mars-air';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

/** A length of the band from angle a to b: `k` of its full thickness, `deep` along its axis. */
function band(f: Forge, out: number, k: number, deep: number, a: number, b: number) {
  const { r, thick } = FALLEN_RING;
  const seg = Math.max(2, Math.round((b - a) * (f.coarse ? 7 : 26)));
  const R = r + out;
  const g = new THREE.TorusGeometry(R, thick * k, f.coarse ? 6 : 12, seg, b - a);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (uv.getX(i) * R * (b - a)) / 26, uv.getY(i) * 12 * k);
  g.scale(1, 1, deep);
  g.rotateZ(a);
  return g;
}

function wreck(f: Forge) {
  const { r, thick } = FALLEN_RING;
  const from = RING_GAP[1];
  const to = RING_GAP[0] + TAU;
  f.add(band(f, 0, 0.86, 1.5, from + 0.03, to - 0.02), 'copper');
  // Two rails round its flanks and a dark keel, running on past the break as bare bones.
  for (const s of [-1, 1]) {
    const g = band(f, 0, 0.16, 1, from - 0.1, to + 0.06);
    g.translate(0, 0, s * thick * 1.26);
    f.add(g, 'sand');
  }
  f.add(band(f, thick * 0.84, 0.2, 2.2, from - 0.05, to + 0.1), 'iron');
  // Broad collars where its sections were joined.
  const n = 34;
  for (let i = 0; i < n; i++) {
    const a = from + 0.06 + ((to - from - 0.1) * i) / (n - 1);
    const big = i % 4 === 0;
    f.add(
      band(f, 0, big ? 1.04 : 0.93, 1.48, a - (big ? 0.022 : 0.008), a + (big ? 0.022 : 0.008)),
      big ? 'burnt' : 'sand',
    );
  }
  // Ribs left standing in the gap.
  for (const a of [RING_GAP[0] + 0.03, RING_GAP[1] - 0.035, RING_GAP[1] - 0.075])
    f.add(band(f, 0, 0.74, 1.5, a - 0.005, a + 0.005), 'iron');
  // Round windows along its inner side, one in three dark by now.
  for (let i = 0; i < 74; i++) {
    const a = from + 0.1 + ((to - from - 0.2) * i) / 73;
    if (i % 3 === 1 || i % 7 === 2) continue;
    for (const s of [-1, 1]) {
      const q = new THREE.Quaternion().setFromUnitVectors(
        V(0, 1, 0),
        V(-Math.cos(a) * 0.72, -Math.sin(a) * 0.72, s * 0.69).normalize(),
      );
      const d = r - thick * 0.68;
      f.at(Math.cos(a) * d, Math.sin(a) * d, s * thick * 0.86, q, () => {
        f.hoop(8.4, 1.3, 1.2, 'burnt', 0, TAU, 14);
        f.pane(7.6, 1.8);
      });
      if (i % 5 === 0)
        f.lamp(Math.cos(a) * (d - 14), Math.sin(a) * (d - 14), s * thick, 90, 0.8, 0);
    }
  }
  // The pulse, round its inner edge.
  const pts: [number, number, number][] = [];
  const m = 40;
  for (let i = 0; i <= m; i++) {
    const a = from + 0.05 + ((to - from - 0.08) * i) / m;
    const d = r - thick * 1.04;
    pts.push([Math.cos(a) * d, Math.sin(a) * d, 0]);
  }
  f.conduit(pts, 6, { every: 70 });
}

export function fallenRing(): THREE.Group {
  const group = new THREE.Group();
  const { x, y, z, yaw, r } = FALLEN_RING;
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -yaw);
  const f = nearAndFar(wreck, sun, [], copperSkin(), V(0, 0, 0), r, (m) => {
    if (!m.userData.air) inAir(m, { key: 'ring' });
  });
  group.add(f.works, halos(f.spills, AIR.uAirT));
  group.position.set(x, y, z);
  group.rotation.y = yaw;
  group.userData.fallenRing = true;
  return group;
}
