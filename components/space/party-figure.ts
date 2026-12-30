/**
 * Somebody at the end of a race (docs/specs/drive-race-finale.md) as one drawing that can still move
 * every limb, light enough for fifteen of them at once. Their shapes come from party-shape.ts: out of a
 * file, or made on the spot for the robot you built yourself.
 */

import * as THREE from 'three';
import { jointsOf } from '@/components/canyon/army';
import { stride } from '@/components/mothership/army-coats';
import { bones } from '@/components/mothership/cowboy';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import type { PartyBody } from './party-body';
import { LIMBS, type PartyShape } from './party-shape';

let skin: THREE.MeshStandardMaterial | null = null;
/** One metal for all of them: how much of a mirror each point is comes with it, and what gives light. */
function partySkin(): THREE.MeshStandardMaterial {
  if (skin) return skin;
  skin = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 1,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  skin.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aShine; varying float vShine;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShine = aShine;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vShine;')
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = min(vShine, 1.0) * 0.55; roughnessFactor = mix(0.95, 0.5, min(vShine, 1.0));',
      )
      .replace(
        '#include <color_fragment>',
        // Cloth was made darker by its weave, which this shape no longer has.
        '#include <color_fragment>\ndiffuseColor.rgb *= vShine > 1.5 ? 1.0 : mix(0.42, 0.8, smoothstep(0.1, 0.4, vShine));',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nif (vShine > 1.5) totalEmissiveRadiance += vColor.rgb * 2.2;',
      );
  };
  skin.customProgramCacheKey = () => 'party';
  return inAir(skin, { ownSand: true });
}

let dark: THREE.ShaderMaterial | null = null;
/** Their long shadows, every limb in them, flat on what they stand on. */
function partyShade(): THREE.ShaderMaterial {
  dark ??= new THREE.ShaderMaterial({
    uniforms: AIR,
    vertexShader: `varying vec3 vP;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 w = modelMatrix * vec4(transformed, 1.0);
        float foot = modelMatrix[3].y;
        float up = max(0.0, w.y - foot);
        w.xz -= vec2(${MARS_LIGHT[0].toFixed(4)}, ${MARS_LIGHT[2].toFixed(4)}) / ${MARS_LIGHT[1].toFixed(4)} * up;
        w.y = foot + 0.05;
        vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= 0.0005 * gl_Position.w;
      }`,
    fragmentShader: `varying vec3 vP; ${AIR_GLSL}
      void main(){ gl_FragColor = vec4(marsAir(marsLit(vec3(0.33, 0.165, 0.09)), vP), 1.0); }`,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    // Where two lie over each other it is no darker.
    blending: THREE.CustomBlending,
    blendEquation: THREE.MinEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  return dark;
}

export interface PartyFigure extends PartyBody {
  mesh: THREE.SkinnedMesh;
  /** Lies flat on the ground he stands on, however far it reaches. */
  shadow: THREE.SkinnedMesh;
  /** After the pose: what hangs loose follows the legs. */
  sway(): void;
}

/** `shape` on bones of its own. */
export function partyFigure(shape: PartyShape): PartyFigure {
  const b = bones(shape.long);
  const tails = shape.rest.slice(LIMBS).map(() => new THREE.Group());
  if (tails.length) b.chest.add(...tails);
  const joints = jointsOf({ ...b, tails });
  joints.forEach((o, i) => {
    const [x, y, z, ...turn] = shape.rest[i];
    o.position.set(x, y, z);
    o.quaternion.set(...(turn as [number, number, number, number])).normalize();
  });
  b.root.updateMatrixWorld(true);
  const mesh = new THREE.SkinnedMesh(shape.geometry, partySkin());
  mesh.name = 'party figure';
  const shadow = new THREE.SkinnedMesh(shape.geometry, partyShade());
  shadow.name = 'party shadow';
  shadow.renderOrder = 4;
  const skeleton = new THREE.Skeleton(joints as unknown as THREE.Bone[]);
  for (const m of [mesh, shadow]) {
    m.frustumCulled = false;
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.2);
    b.root.add(m);
    m.bind(skeleton, new THREE.Matrix4());
  }
  b.root.scale.setScalar(shape.size);
  return { ...b, long: shape.long, mesh, shadow, sway: () => stride(tails, b.chest, b.legs, 0, 0) };
}
