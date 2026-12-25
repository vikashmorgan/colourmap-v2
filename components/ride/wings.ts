/**
 * The lizard's wings (docs/specs/drive-lizard.md): what the superboost opens. A bat's wing in worn
 * copper, an arm of two bones, a wrist with a claw, and four long fingers, with a thin skin of
 * beaten copper between them that the low sun shines through. Shut, they are inside its shell and
 * nothing of them shows.
 */

import * as THREE from 'three';
import { COPPER } from '@/components/space/copper';
import { inAir } from '@/components/space/mars-air';
import { mix, smooth } from '@/lib/art/lizard';
import { forge, horn, lathe, moved, RIM, V } from './forge';

/** A wing from its shoulder, as a left one: out, up, ahead. Bones as directions and lengths. */
const ARM = { open: V(0.86, 0.42, 0.28).normalize(), shut: V(0.3, 0.3, -0.9).normalize(), l: 2.7 };
const FORE = { open: V(0.8, 0.12, 0.6).normalize(), shut: V(0.15, 0.1, 0.98).normalize(), l: 2.9 };
const FINGERS = [
  { open: V(0.97, -0.05, -0.2).normalize(), l: 5.9 },
  { open: V(0.72, -0.1, -0.7).normalize(), l: 5.9 },
  { open: V(0.32, -0.13, -0.94).normalize(), l: 5.7 },
  { open: V(-0.1, -0.16, -0.98).normalize(), l: 5.1 },
];
const SHUT = V(0.06, -0.04, -1).normalize();
/** Where the skin is held to its flank. */
const FLANK = V(-0.1, -0.35, -3.3);
/** From one shoulder to the other wing's tip and back: how wide it is, open. */
export const SPAN = 21;

const [ACROSS, DOWN] = [10, 12];
const PANELS = FINGERS.length;

/** A bone one long along +y: thick where it is hung, with a bright band at the joint. */
const bone = (r0: number, r1: number) =>
  forge(
    [
      {
        geo: lathe([
          [r0 * 0.7, -0.01],
          [r0 * 1.15, 0.02],
          [r0, 0.09],
          [mix(r0, r1, 0.5) * 0.9, 0.5],
          [r1, 0.94],
          [r1 * 0.6, 1],
        ]),
        colour: COPPER.copper,
      },
      {
        geo: moved(
          new THREE.TorusGeometry(r0 * 1.06, r0 * 0.16, 8, 24),
          [0, 0.07, 0],
          [Math.PI / 2, 0, 0],
          [1, 0.3, 1],
        ),
        colour: RIM,
      },
    ],
    3,
  );

/** The skin: burnt copper, lit from behind where it is thin, with fine battens and a worn edge. */
function skinOf(env: THREE.Texture | null): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#92431f',
    metalness: 0.45,
    roughness: 0.5,
    envMap: env,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aWeb; varying vec2 vWeb;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWeb = aWeb;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWeb; float wThin;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float mid = sin(fract(vWeb.x) * 3.14159);
        float row = vWeb.y * 7.0 + mid * 0.9; float rw = fwidth(row);
        float batten = (1.0 - smoothstep(0.05, 0.05 + rw * 1.5, abs(fract(row) - 0.5))) * (1.0 - smoothstep(0.25, 0.7, rw));
        float hem = smoothstep(0.955, 0.985, vWeb.y);
        float stain = 0.5 + 0.5 * sin(vWeb.x * 23.0 + sin(vWeb.y * 11.0) * 2.0) * sin(vWeb.y * 17.0 + vWeb.x * 5.0);
        diffuseColor.rgb *= 0.78 + 0.3 * stain;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.55, 0.28), max(batten * 0.5, hem * 0.8));
        wThin = mid * smoothstep(0.05, 0.5, vWeb.y) * (1.0 - 0.7 * batten) * (1.0 - hem) * (0.75 + 0.25 * stain);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.56, 0.17, 0.035) * wThin;',
      );
  };
  mat.customProgramCacheKey = () => 'lizard-wing';
  return inAir(mat, { ownSand: true });
}

export interface WingsView {
  /** Hung on its shoulders: +z ahead, +y up its back. */
  group: THREE.Group;
  /** `open` 0 to 1; `beat` lifts them above 0 and presses them down below it. */
  update(open: number, beat: number, t: number): void;
  dispose(): void;
}

export function buildWings(metal: THREE.Material, env: THREE.Texture | null = null): WingsView {
  const group = new THREE.Group();
  group.name = 'wings';
  const skin = skinOf(env);
  const many = (geo: THREE.BufferGeometry, n: number) => {
    const m = new THREE.InstancedMesh(geo, metal, n);
    m.frustumCulled = false;
    m.castShadow = true;
    group.add(m);
    return m;
  };
  const arms = many(bone(0.27, 0.17), 4);
  const fingers = many(bone(0.12, 0.035), PANELS * 2);
  const joints = many(
    forge(
      [
        { geo: new THREE.SphereGeometry(0.27, 22, 16), colour: COPPER.burnt },
        { geo: new THREE.TorusGeometry(0.27, 0.05, 10, 28), colour: RIM },
      ],
      5,
    ),
    6,
  );
  const claws = many(
    forge(
      [
        {
          geo: horn(
            [
              [0, 0, 0],
              [0, 0.55, 0.12],
              [0, 0.95, -0.28],
            ],
            0.15,
            0.012,
          ),
          colour: '#e6c79c',
        },
      ],
      6,
    ),
    2,
  );

  const web = new THREE.BufferGeometry();
  const row = ACROSS + 1;
  const each = PANELS * row * (DOWN + 1);
  const pos = new THREE.BufferAttribute(new Float32Array(each * 2 * 3), 3);
  pos.setUsage(THREE.DynamicDrawUsage);
  const own: number[] = [];
  const index: number[] = [];
  for (let side = 0; side < 2; side++)
    for (let p = 0; p < PANELS; p++)
      for (let j = 0; j <= DOWN; j++)
        for (let i = 0; i <= ACROSS; i++) {
          own.push(p + Math.min(0.999, i / ACROSS), j / DOWN);
          if (i === ACROSS || j === DOWN) continue;
          const a = side * each + (p * (DOWN + 1) + j) * row + i;
          const quad = [a, a + 1, a + row, a + 1, a + row + 1, a + row];
          index.push(...(side ? quad : quad.reverse()));
        }
  web.setAttribute('position', pos);
  web.setAttribute('aWeb', new THREE.Float32BufferAttribute(own, 2));
  web.setIndex(index);
  const sheet = new THREE.Mesh(web, skin);
  sheet.frustumCulled = false;
  sheet.castShadow = true;
  group.add(sheet);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const Y = V(0, 1, 0);
  const one = V(1, 1, 1);

  const update = (open: number, beat: number, t: number) => {
    group.visible = open > 0.02;
    if (!group.visible) return;
    // They slide out of the shell, swing out, and the fingers fan last.
    const long = mix(0.25, 1, smooth(0, 0.6, open));
    const swing = smooth(0.1, 0.8, open);
    const fan = smooth(0.35, 1, open);
    for (const side of [1, -1] as const) {
      const w = side > 0 ? 0 : 1;
      const at = (v: THREE.Vector3) => v.clone().setX(v.x * side);
      const way = (a: THREE.Vector3, b: THREE.Vector3, k: number, lift: number) =>
        a
          .clone()
          .lerp(b, k)
          .normalize()
          .applyAxisAngle(V(0, 0, 1), lift);
      const shoulder = V(0.62, 0.3, 0);
      const elbow = way(ARM.shut, ARM.open, swing, 0.42 * beat)
        .multiplyScalar(ARM.l * long)
        .add(shoulder);
      const wrist = way(FORE.shut, FORE.open, swing, 0.55 * beat)
        .multiplyScalar(FORE.l * long)
        .add(elbow);
      // The tips lag behind the beat, and tremble in the wind.
      const tips = FINGERS.map((f, i) =>
        way(SHUT, f.open, fan, 0.62 * beat + 0.02 * Math.sin(t * 13 + i * 1.7 + w))
          .multiplyScalar(f.l * long)
          .add(wrist),
      );
      const put = (mesh: THREE.InstancedMesh, id: number, a: THREE.Vector3, b: THREE.Vector3) => {
        const [from, to] = [at(a), at(b)];
        const d = to.sub(from);
        const l = d.length();
        mesh.setMatrixAt(
          id,
          m.compose(from, q.setFromUnitVectors(Y, d.divideScalar(l)), V(1, l, 1)),
        );
      };
      put(arms, w * 2, shoulder, elbow);
      put(arms, w * 2 + 1, elbow, wrist);
      tips.forEach((tip, i) => {
        put(fingers, w * PANELS + i, wrist, tip);
      });
      [shoulder, elbow, wrist].forEach((p, i) => {
        joints.setMatrixAt(w * 3 + i, m.compose(at(p), q.identity(), one));
      });
      claws.setMatrixAt(w, m.compose(at(wrist), q.setFromEuler(new THREE.Euler(0.7, 0, 0)), one));

      const ends = [...tips, FLANK];
      for (let p = 0; p < PANELS; p++)
        for (let j = 0; j <= DOWN; j++)
          for (let i = 0; i <= ACROSS; i++) {
            const u = i / ACROSS;
            const mid = Math.sin(u * Math.PI);
            // Between two fingers it hangs in a curve; the last one is held along the arm.
            const v = (j / DOWN) * (1 - 0.2 * mid);
            const root =
              p < PANELS - 1
                ? wrist
                : u < 0.5
                  ? wrist.clone().lerp(elbow, u * 2)
                  : elbow.clone().lerp(shoulder, u * 2 - 1);
            const x = root.clone().lerp(ends[p].clone().lerp(ends[p + 1], u), v);
            // The air under it fills it.
            x.y += (0.5 - 0.35 * beat) * mid * Math.sin(v * Math.PI * 0.8) * fan;
            pos.setXYZ(w * each + (p * (DOWN + 1) + j) * row + i, x.x * side, x.y, x.z);
          }
    }
    pos.needsUpdate = true;
    web.computeVertexNormals();
    for (const x of [arms, fingers, joints, claws]) x.instanceMatrix.needsUpdate = true;
  };
  update(0, 0, 0);

  return {
    group,
    update,
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      skin.dispose();
    },
  };
}
