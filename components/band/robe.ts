/**
 * The skirts of the electric guitarist's long dressing gown (docs/specs/drive-band.md): one sheet of
 * velvet from his waist to his ankles, open in front. It falls straight down however he bends, goes on a
 * little when his hips stop, and his legs push it aside.
 */

import * as THREE from 'three';
import { type Solid, smooth, V } from '@/components/dali/solids';
import { CHEST, HIPS, LIMBS, type TowerRobot } from '@/components/tower/robots';
import type { Coat } from '@/components/tower/smith';
import { type Swing, swing } from './alien-hair';
import { bandSkin } from './skin';

const { PI } = Math;
const LEGS = LIMBS + 6;
/** From the seam to the hem, and how low the hem may come over the floor (m). */
const LONG = 0.88;
const FLOOR = 0.035;
/** How far round from the front its two edges are: at the seam, and at the hem. */
const EDGE = [0.72, 1.12];
/** Half as wide as the sheet is, laid flat, and how broad the satin on its edges is (m). */
const WIDE = 0.95;
const TRIM = 0.05;
/** Half as thick as his legs are, in their trousers: hip, knee, ankle. */
const LEG = [0.135, 0.118, 0.205];

export interface Skirts {
  mesh: THREE.Mesh;
  /** Lets it hang from him as he stands now. */
  hang(t: number): void;
}

/**
 * `worn` is the outside of the gown's upper part, in the space of his chest, and `seam` how high the
 * skirts are sewn on; `held` is how much of a point there goes with his hips.
 */
export function skirts(
  robot: TowerRobot,
  worn: Solid,
  { seam, held, cloth, satin }: { seam: number; held: number; cloth: Coat; satin: Coat },
  env: THREE.Texture | null,
  fine: boolean,
): Skirts {
  const [rows, cols] = fine ? [40, 64] : [16, 30];
  const n = (rows + 1) * (cols + 1);
  const [at, rest, colour, look] = [3, 3, 3, 3].map((k) => new Float32Array(n * k));
  const index: number[] = [];
  const [velvet, shine] = [new THREE.Color(cloth.colour), new THREE.Color(satin.colour)];
  // The seam: where the upper part begins, coming from outside.
  const round = (j: number, v: number) => {
    const edge = EDGE[0] + (EDGE[1] - EDGE[0]) * smooth(0, 0.6, v);
    return edge + (2 * PI - 2 * edge) * (j / cols);
  };
  const ring = Array.from({ length: cols + 1 }, (_, j) => {
    const a = round(j, 0);
    let r = 0.5;
    while (r > 0.05 && worn(Math.sin(a) * r, seam, Math.cos(a) * r) > 0.002) r -= 0.002;
    return V(Math.sin(a) * r, seam, Math.cos(a) * r);
  });
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const o = i * (cols + 1) + j;
      const [u, v] = [j / cols, i / rows];
      velvet.toArray(colour, o * 3);
      look.set([cloth.paint, 0, 0], o * 3);
      rest.set([(u - 0.5) * 2 * WIDE, seam - v * LONG, 0.4], o * 3);
      if (i < rows && j < cols)
        index.push(o, o + cols + 1, o + 1, o + 1, o + cols + 1, o + cols + 2);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute(
    'normal',
    new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage),
  );
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  geo.setAttribute('aLook', new THREE.BufferAttribute(look, 3));
  geo.setAttribute('aRest', new THREE.BufferAttribute(rest, 3));
  geo.setIndex(index);

  // The same velvet as the rest of it, but the pattern stays on the cloth while the cloth moves.
  const mat = bandSkin(env, { value: 0 });
  mat.side = THREE.DoubleSide;
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    base.call(mat, s, r);
    s.vertexShader = `attribute vec3 aRest;\n${s.vertexShader}`.replace(
      'vRest = position;',
      'vRest = aRest;',
    );
    // Satin on its edges and for a lining, which you see behind his legs.
    const sheen = `vec3(${shine
      .toArray()
      .map((c) => c.toFixed(4))
      .join()})`;
    s.fragmentShader = s.fragmentShader.replace(
      'float k = floor(vLook.x + 0.5); vec3 own = vColor.rgb;',
      `bool edged = !gl_FrontFacing || abs(vRest.x) > ${(WIDE - TRIM).toFixed(3)} || vRest.y < ${(seam - LONG + TRIM * 0.7).toFixed(3)};
      float k = edged ? ${satin.paint}.0 : floor(vLook.x + 0.5); vec3 own = edged ? ${sheen} : vColor.rgb;`,
    );
  };
  mat.customProgramCacheKey = () => 'band-skirts';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'skirts';
  mesh.userData.moves = true;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  robot.group.add(mesh);

  const s: Swing = { at: V(0, 0, 0), speed: V(0, 0, 0) };
  const [was, before, speed] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  let last = Number.NaN;
  const [p, q, out, way, on] = [0, 0, 0, 0, 0].map(() => V(0, 0, 0));
  /** Pushes `p` along `way` until it is outside his legs. */
  const aside = () => {
    for (let i = 0; i < 6; i += 3)
      for (const k of [0, 1]) {
        const [a, b] = [robot.bones[LEGS + i + k].position, robot.bones[LEGS + i + k + 1].position];
        on.copy(b).sub(a);
        const u = Math.max(0, Math.min(1, q.copy(p).sub(a).dot(on) / on.lengthSq()));
        const r = LEG[k] + (LEG[k + 1] - LEG[k]) * u ** (k ? 1.9 : 1);
        q.copy(p).sub(a).addScaledVector(on, -u);
        // As far along `way` as it takes to be `r` away from the bone.
        const [d, l] = [q.dot(way), q.lengthSq()];
        if (l < r * r) p.addScaledVector(way, -d + Math.sqrt(d * d - l + r * r));
      }
  };
  const hang = (t: number) => {
    const [chest, hips] = [robot.bones[CHEST], robot.bones[HIPS]];
    const dt = t - last;
    if (dt > 0 && dt < 0.25) {
      speed.copy(hips.position).sub(was).divideScalar(dt);
      swing(s, before.sub(speed).negate(), dt, 26, 2.6);
      before.copy(speed);
    } else if (dt !== 0) for (const v of [s.at, s.speed, before]) v.set(0, 0, 0);
    was.copy(hips.position);
    last = t;
    const turn = new THREE.Euler().setFromQuaternion(hips.quaternion, 'YXZ').y;
    for (let j = 0; j <= cols; j++) {
      const r = ring[j];
      const root = r.clone().applyQuaternion(chest.quaternion).add(chest.position);
      const low = q
        .copy(r)
        .add(on.set(0, robot.frame.waist, 0))
        .applyQuaternion(hips.quaternion)
        .add(hips.position);
      root.lerp(low, held);
      for (let i = 0; i <= rows; i++) {
        const v = i / rows;
        const a = round(j, v) + turn;
        way.set(Math.sin(a), 0, Math.cos(a));
        // From the seam's own place over to where this part of the hem hangs.
        const wide = Math.max(0.215, Math.hypot(r.x, r.z)) + 0.27 * v ** 0.85;
        out.copy(hips.position).setY(root.y).addScaledVector(way, wide);
        p.copy(root).lerp(out, smooth(0, 0.14, v));
        const deep = 0.04 * smooth(0.05, 0.75, v);
        const fold =
          Math.sin((j * (PI * 2 * 7.5)) / cols + 0.6 * Math.sin(v * 3 + j * 0.2)) +
          0.35 * Math.sin(v * 5 - t * 1.6 + j * 0.3);
        p.addScaledVector(way, deep * fold);
        p.x += s.at.x * 0.62 * v ** 1.5;
        p.z += s.at.z * 0.62 * v ** 1.5;
        p.y -= LONG * v;
        aside();
        p.y = Math.max(FLOOR, p.y);
        p.toArray(at, (i * (cols + 1) + j) * 3);
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return { mesh, hang };
}
