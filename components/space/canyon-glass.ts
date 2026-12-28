/**
 * The broken dome of glass over the gap where the mine throws you out (docs/specs/drive-canyon-race.md,
 * "The dome of glass"). Asked 2026-12-28 ("Go all"): once it kept the air in; now half its panes are
 * gone, and you fly out through the great hole in it. Nothing in it can be hit.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_GROUND } from '@/lib/art/space';
import { besideCanyon, CAVE, canyonAt, canyonProfile } from '@/lib/art/space-canyon-land';
import { GLASS, glassBehind, glassGone } from '@/lib/art/space-canyon-sights';
import { CANYON_SUN } from './canyon-land';
import { settle, V } from './canyon-mine';
import { Forge, halos } from './copper';
import { AIR, inAir } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';

/** How low it goes, radians under level: it stands on the gap's own walls. */
const FOOT = -0.42;

/** Old glass: nearly nothing head on, a sheen at a slant, dust lying on its upper side, and the sun
 * flashing in a pane here and there as you go by. */
function glassSkin(): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 aPane; varying vec2 vPane; varying vec3 vOut;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvPane = aPane; vOut = normalize(mat3(modelMatrix) * normal);',
      );
  };
  mat.customProgramCacheKey = () => 'canyon-glass';
  return inAir(mat, {
    key: 'canyon-glass',
    uniforms: { uCanyonSun: { value: CANYON_SUN } },
    pars: 'varying vec2 vPane; varying vec3 vOut; uniform vec3 uCanyonSun;',
    colour: `
      vec3 n = normalize(vOut); vec3 eye = normalize(cameraPosition - vAirP);
      if (dot(n, eye) < 0.0) n = -n;
      // Each pane sits a little off true.
      n = normalize(n + 0.05 * vec3(sin(vPane.x * 60.0), cos(vPane.x * 90.0), sin(vPane.x * 130.0)));
      float slant = pow(1.0 - max(dot(n, eye), 0.0), 3.0);
      float dusty = airNoise(vAirP.xz * 0.12 + vPane.x * 20.0) * 0.6 + airNoise(vAirP.xy * 0.5) * 0.4;
      // Streaks where the dust has run down.
      dusty *= 0.6 + 0.4 * airNoise(vec2((vAirP.x + vAirP.z) * 0.9, vAirP.y * 0.07));
      float flash = pow(max(dot(reflect(-uCanyonSun, n), eye), 0.0), 60.0);
      float rim = smoothstep(0.07, 0.0, vPane.y);
      vec3 c = marsLit(mix(vec3(0.62, 0.66, 0.52), vec3(0.92, 0.66, 0.42), dusty) + vec3(3.2, 2.4, 1.5) * flash);
      diffuseColor.rgb = c;
      diffuseColor.a = clamp(0.1 + 0.5 * slant + 0.42 * smoothstep(0.35, 0.8, dusty) + 0.8 * flash + 0.25 * rim, 0.0, 0.85);`,
  });
}

/** One pane (or a shard of one) as a triangle; `aPane` is its own number and how near an edge. */
function pane(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, own: number) {
  const mid = a.clone().add(b).add(c).divideScalar(3);
  const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  const g = new THREE.BufferGeometry();
  const [pos, nor, at]: number[][] = [[], [], []];
  for (const [p, q] of [
    [a, b],
    [b, c],
    [c, a],
  ])
    for (const [v, e] of [
      [p, 0],
      [q, 0],
      [mid, 1],
    ] as const) {
      pos.push(...v.toArray());
      nor.push(...n.toArray());
      at.push(own, e);
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aPane', new THREE.Float32BufferAttribute(at, 2));
  return g;
}

export function glassView(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  later(() => {
    const f = new Forge();
    const c = chance(19);
    const dome = new THREE.IcosahedronGeometry(GLASS.r, 5);
    const p = dome.attributes.position;
    const [x, z] = besideCanyon(GLASS.s, 0);
    const at = V(x, canyonProfile(CAVE.to - 8, 0) + GLASS.up, z);
    const { yaw } = canyonAt(GLASS.s);
    const panes: THREE.BufferGeometry[] = [];
    const ribs = new Map<string, [THREE.Vector3, THREE.Vector3, boolean]>();
    f.at(at.x, at.y, at.z, yaw, () => {
      for (let i = 0; i < p.count; i += 3) {
        const t = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k));
        const mid = t[0].clone().add(t[1]).add(t[2]).divideScalar(3).normalize();
        const round = Math.atan2(mid.x, mid.z);
        const up = Math.asin(mid.y);
        if (up < FOOT || glassBehind(round)) continue;
        const rough = Math.sin(round * 9 + up * 5) * 0.6 + (c() - 0.5) * 0.8;
        const own = c();
        if (glassGone(round, up, rough)) {
          // At its edge a splinter still hangs in some corners.
          if (!glassGone(round, up, rough + 0.8) && own < 0.6) {
            const [q, r, s] = t;
            panes.push(
              pane(q, q.clone().lerp(r, 0.35 + 0.4 * c()), q.clone().lerp(s, 0.3 + 0.4 * c()), own),
            );
          }
          continue;
        }
        const edge = glassGone(round, up, rough - 1.1);
        t.forEach((a, k) => {
          const b = t[(k + 1) % 3];
          const key = [a, b]
            .map((v) => v.toArray().map(Math.round).join())
            .sort()
            .join('|');
          if (!ribs.has(key)) ribs.set(key, [a, b, edge]);
        });
        // Four in ten have fallen out, more toward the hole; of some only a corner is left.
        if (own < (edge ? 0.5 : 0.24)) {
          if (own < 0.16)
            panes.push(
              pane(t[1], t[1].clone().lerp(t[2], 0.6), t[1].clone().lerp(t[0], 0.45), own),
            );
          continue;
        }
        panes.push(pane(t[0], t[1], t[2], own));
      }
      for (const [a, b, edge] of ribs.values()) {
        // By the hole some are bent outward, and end in the air.
        if (edge && c() < 0.3) {
          const m = a
            .clone()
            .lerp(b, 0.45)
            .multiplyScalar(1 + 0.03 * c());
          f.bar(a, m, 0.55, 'burnt', 5);
          f.bar(
            m,
            m
              .clone()
              .lerp(b, 0.4)
              .multiplyScalar(1.03)
              .add(V(0, -2, 0)),
            0.34,
            'burnt',
            4,
          );
        } else f.bar(a, b, 0.6, c() < 0.3 ? 'iron' : 'burnt', 5);
        if (c() < 0.28) f.shaft([0.9, 0.9, 0.5], [a.x, a.y - 0.25, a.z], 'copper', { seg: 6 });
      }
      // A walk for whoever cleaned it, hanging from its crown, and one lamp that still blinks.
      f.cable([-20, GLASS.r * 0.93, 10], [22, GLASS.r * 0.92, 14], 9, 0.16);
      f.shaft([0.8, 0.6, 1.4], [0, GLASS.r * 0.97, 0], 'neon', { seg: 8 });
      f.lamp(0, GLASS.r * 0.96, 0, 30, 1.8, 0, 1.3);
    });
    dome.dispose();
    group.add(halos(settle(group, f, 'glass dome'), AIR.uAirT));
    const glass = mergeGeometries(panes) as THREE.BufferGeometry;
    for (const g of panes) g.dispose();
    const m = new THREE.Mesh(glass, glassSkin());
    m.position.copy(at);
    m.rotation.y = yaw;
    m.renderOrder = 3;
    m.name = 'glass dome panes';
    group.add(m);
  });
  return group;
}
