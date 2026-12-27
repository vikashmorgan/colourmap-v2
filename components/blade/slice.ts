/**
 * Cut in two (docs/specs/drive-blade.md). Asked 2026-12-24: "he slices them in pieces of 2".
 *
 * Whoever falls is copied twice as they stood, each copy kept on its own side of the blade's plane.
 * The inside of the shell shows only where the cut opened it, and it is painted as molten metal,
 * so each half looks solid with a glowing face that cools as it falls.
 */

import * as THREE from 'three';

export const HALF_LIFE = 2.4;

const MELT = `
  float hot = uHot;
  if (uShell > 0.5 && !gl_FrontFacing) {
    // The cut face: white gold at first, cooling from the inside out through red to a dark crust.
    float deep = smoothstep(0.0, 0.5, abs(vCut));
    float h = clamp(hot * 1.15 - deep * 0.45, 0.0, 1.0);
    vec3 face = mix(vec3(0.035, 0.012, 0.01), vec3(0.75, 0.09, 0.01), smoothstep(0.0, 0.5, h));
    face = mix(face, vec3(1.5, 0.52, 0.09), smoothstep(0.4, 0.8, h));
    face = mix(face, vec3(2.2, 1.5, 0.7), smoothstep(0.82, 1.0, h));
    gl_FragColor = vec4(face, 1.0);
  } else {
    float near = 1.0 - smoothstep(0.0, 0.05 + 0.10 * hot, abs(vCut));
    gl_FragColor.rgb += vec3(1.5, 0.42, 0.08) * near * near * hot * 1.6;
  }
`;

/** How far a point is from the cut, each of a set of like parts where it stands. */
const WHERE = /* glsl */ `
  vec4 cutAt = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    cutAt = instanceMatrix * cutAt;
  #endif
  vCut = dot((uRest * cutAt).xyz, uPlane.xyz) - uPlane.w;
`;

/** A copy of a material that keeps one side of a plane and glows along it. */
function cutMaterial(
  src: THREE.Material,
  plane: THREE.Vector4,
  hot: { value: number },
  side: number,
  rest: THREE.Matrix4,
  skinned = false,
) {
  const m = src.clone();
  // Metal that draws itself its own way (a skinned robot's, living skin) stays as it was, up to the cut.
  const own = skinned || src.userData.living ? src.onBeforeCompile : null;
  // Hair, a crest and a coat's tails are seen from both sides anyway: they have no inside to melt.
  const shell = src.side !== THREE.DoubleSide;
  m.side = THREE.DoubleSide;
  m.transparent = false;
  m.depthWrite = true;
  m.onBeforeCompile = (s, renderer) => {
    own?.(s, renderer);
    s.uniforms.uPlane = { value: plane };
    s.uniforms.uKeep = { value: side };
    s.uniforms.uShell = { value: shell ? 1 : 0 };
    s.uniforms.uHot = hot;
    s.uniforms.uRest = { value: rest };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform mat4 uRest; uniform vec4 uPlane; varying float vCut;',
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
${WHERE}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uKeep; uniform float uShell; uniform float uHot; varying float vCut;',
      )
      .replace('#include <clipping_planes_fragment>', 'if (vCut * uKeep < 0.0) discard;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${MELT}`);
  };
  m.customProgramCacheKey = () => `blade-cut${own ? src.customProgramCacheKey() : ''}`;
  return m;
}

interface Half {
  group: THREE.Group;
  v: THREE.Vector3;
  spin: THREE.Vector3;
}

export class Halves {
  readonly group = new THREE.Group();
  private hot = { value: 1 };
  private halves: Half[] = [];
  private t = 0;
  private mats: THREE.Material[] = [];
  private sets: THREE.InstancedMesh[] = [];
  private stills: THREE.Skeleton[] = [];
  /** The middle of what was cut. */
  readonly middle = new THREE.Vector3();

  /**
   * Cuts `what` (as it is posed now) by the plane through `at` with this normal. `push` is the way the
   * blow threw it, in m/s.
   */
  constructor(
    what: THREE.Object3D,
    at: THREE.Vector3,
    readonly normal: THREE.Vector3,
    push: THREE.Vector3,
  ) {
    what.updateMatrixWorld(true);
    // Everything here is in the arena's metres, wherever in the world the arena stands.
    const home = new THREE.Matrix4();
    if (what.parent) home.copy(what.parent.matrixWorld).invert();
    this.middle.copy(at);
    const plane = new THREE.Vector4(normal.x, normal.y, normal.z, normal.dot(at));
    for (const side of [1, -1]) {
      const g = new THREE.Group();
      g.position.copy(at);
      what.traverseVisible((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const src = o.material as THREE.Material;
        // Light and glass go out; only the body falls.
        if (Array.isArray(o.material) || src instanceof THREE.ShaderMaterial || src.transparent)
          return;
        const rest = home.clone().multiply(o.matrixWorld);
        const cut = cutMaterial(src, plane, this.hot, side, rest, o instanceof THREE.SkinnedMesh);
        this.mats.push(cut);
        const mesh =
          o instanceof THREE.InstancedMesh
            ? this.like(o, cut)
            : o instanceof THREE.SkinnedMesh
              ? this.frozen(o, cut)
              : new THREE.Mesh(o.geometry, cut);
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(rest);
        mesh.matrix.premultiply(new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z));
        mesh.frustumCulled = false;
        g.add(mesh);
      });
      this.group.add(g);
      const apart = normal.clone().multiplyScalar(side * 2.1);
      const v = push
        .clone()
        .multiplyScalar(side > 0 ? 0.55 : 0.9)
        .add(apart);
      v.y += 1.6 + Math.max(0, normal.y * side) * 2.4;
      const roll = new THREE.Vector3().crossVectors(normal, new THREE.Vector3(0, 1, 0));
      if (roll.lengthSq() < 0.05) roll.set(1, 0, 0);
      this.halves.push({ group: g, v, spin: roll.normalize().multiplyScalar(-side * 2.6) });
    }
  }

  /** The same set of like parts, held as they stand now: whoever was cut may move on. */
  private like(o: THREE.InstancedMesh, mat: THREE.Material) {
    const set = new THREE.InstancedMesh(o.geometry, mat, o.count);
    set.instanceMatrix.copy(o.instanceMatrix);
    if (o.instanceColor)
      set.instanceColor = new THREE.InstancedBufferAttribute(o.instanceColor.array.slice(), 3);
    this.sets.push(set);
    return set;
  }

  /** A body on bones, stopped in the pose it was cut in. */
  private frozen(o: THREE.SkinnedMesh, mat: THREE.Material) {
    // Bones of its own, each in the mesh's own space, so the halves fall and turn with it wherever it
    // had walked to: three works a detached mesh's inverse out again from where it was first bound.
    const own = o.matrixWorld.clone().invert();
    const stopped = o.skeleton.bones.map((bone, i) => {
      const still = new THREE.Bone();
      still.matrixWorld
        .multiplyMatrices(own, bone.matrixWorld)
        .multiply(o.skeleton.boneInverses[i])
        .multiply(o.bindMatrix);
      return still;
    });
    const bones = new THREE.Skeleton(
      stopped,
      stopped.map(() => new THREE.Matrix4()),
    );
    const mesh = new THREE.SkinnedMesh(o.geometry, mat);
    mesh.bindMode = THREE.DetachedBindMode;
    mesh.skeleton = bones;
    this.stills.push(bones);
    return mesh;
  }

  /** Falls, cools, sinks away. Returns whether it is still there. */
  update(dt: number): boolean {
    this.t += dt;
    this.hot.value = Math.max(0, 1 - this.t / 1.25);
    for (const h of this.halves) {
      const g = h.group;
      h.v.y -= 15 * dt;
      g.position.addScaledVector(h.v, dt);
      const w = h.spin.length();
      if (w > 1e-3) g.rotateOnWorldAxis(h.spin.clone().divideScalar(w), w * dt);
      if (g.position.y < 0.42 && h.v.y < 0) {
        g.position.y = 0.42;
        h.v.y = h.v.y < -3 ? -h.v.y * 0.25 : 0;
        h.v.x *= 0.6;
        h.v.z *= 0.6;
        h.spin.multiplyScalar(0.45);
      }
      if (this.t > HALF_LIFE - 0.7) g.position.y -= (this.t - HALF_LIFE + 0.7) * dt * 5;
    }
    return this.t < HALF_LIFE;
  }

  get heat() {
    return this.hot.value;
  }

  /** The shapes belong to whoever was cut; only the copies' paint is ours. */
  dispose() {
    for (const m of this.mats) m.dispose();
    for (const s of this.sets) s.dispose();
    for (const s of this.stills) s.dispose();
  }
}
