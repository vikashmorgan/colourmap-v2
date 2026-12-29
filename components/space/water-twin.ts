/**
 * Your own reflection on the still water of the yellow hall (docs/specs/drive-canyon-race.md, "Over
 * the water"): every piece of what you ride once more, upside down under the water's skin, in one
 * plain paint. The water draws over it, as over the crystals it mirrors.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { WATER } from '@/lib/art/space-canyon-land';
import { MIRRORED } from './canyon-land';

const LEVEL = MARS_GROUND + WATER;
/** Turns the world over at the water's level. */
const OVER = new THREE.Matrix4()
  .makeScale(1, -1, 1)
  .setPosition(new THREE.Vector3(0, LEVEL * 2, 0));

function paintOf(m: THREE.Material, dyed: boolean, time: THREE.IUniform): THREE.ShaderMaterial {
  const own = m as THREE.MeshStandardMaterial;
  const colour = (own.color ?? new THREE.Color('#8a7a68')).clone();
  // A picture on it is not read here: about as dark as those are.
  if (own.map) colour.multiplyScalar(0.55);
  // Bare metal is as dark as what it throws back, and that is a dark cave.
  colour.multiplyScalar(1 - 0.65 * (own.metalness ?? 0));
  const glow = own.emissive
    ? own.emissive.clone().multiplyScalar(Math.min(1.5, own.emissiveIntensity ?? 1))
    : new THREE.Color(0);
  return new THREE.ShaderMaterial({
    uniforms: { uT: time, uColour: { value: colour }, uGlow: { value: glow } },
    vertexColors: dyed,
    vertexShader: `uniform float uT; varying vec3 vN; varying vec3 vC;
      void main(){
        vC = vec3(1.0);
        #ifdef USE_COLOR
          vC = color;
        #endif
        vec4 w = modelMatrix * vec4(position, 1.0);
        vN = mat3(modelMatrix) * normal;
        // The deeper it lies, the more the ripples pull it about.
        float deep = ${LEVEL.toFixed(1)} - w.y;
        w.x += 0.05 * deep * sin(w.y * 3.1 + uT * 5.0); w.z += 0.05 * deep * sin(w.y * 2.3 - uT * 4.1);
        gl_Position = projectionMatrix * viewMatrix * w; ${MIRRORED} }`,
    fragmentShader: `uniform vec3 uColour; uniform vec3 uGlow; varying vec3 vN; varying vec3 vC;
      void main(){
        // Turned over, what looks down here is what the light of the hall falls on.
        float lit = 0.55 - 0.45 * normalize(vN).y;
        gl_FragColor = vec4(uColour * vC * (vec3(0.5, 0.3, 0.13) + vec3(1.5, 0.98, 0.45) * lit) + uGlow, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });
}

export class WaterTwin {
  readonly group = new THREE.Group();
  private of: THREE.Object3D | null = null;
  private pairs: [THREE.Mesh, THREE.Mesh][] = [];
  private time = { value: 0 };

  constructor() {
    this.group.name = 'water-twin';
    this.group.visible = false;
  }

  /** Has its copy made; says whether it is a new one. */
  ready(of: THREE.Object3D): boolean {
    if (of === this.of) return false;
    this.copy(of);
    return true;
  }

  /** `of`: what rides over the water now, or null when nobody does. */
  update(of: THREE.Object3D | null, t: number) {
    this.group.visible = !!of?.visible;
    if (!of?.visible) return;
    this.ready(of);
    this.time.value = t;
    of.updateWorldMatrix(true, true);
    for (const [from, to] of this.pairs) {
      to.visible = seen(from, of);
      if (to.visible) to.matrixWorld.multiplyMatrices(OVER, from.matrixWorld);
    }
  }

  private copy(of: THREE.Object3D) {
    this.dispose();
    this.of = of;
    const paints = new Map<string, THREE.ShaderMaterial>();
    of.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh) return;
      const m: THREE.Material = Array.isArray(o.material) ? o.material[0] : o.material;
      // Flames, beams and glass are left out.
      if (m.transparent) return;
      const dyed = m.vertexColors && !!o.geometry.attributes.color;
      const key = `${m.uuid} ${dyed}`;
      const paint = paints.get(key) ?? paintOf(m, dyed, this.time);
      paints.set(key, paint);
      const twin = new THREE.Mesh(o.geometry, paint);
      twin.matrixAutoUpdate = twin.matrixWorldAutoUpdate = false;
      twin.frustumCulled = false;
      this.pairs.push([o, twin]);
      this.group.add(twin);
    });
  }

  /** Only its own paint: the shapes belong to what it mirrors. */
  dispose() {
    for (const [, twin] of this.pairs) (twin.material as THREE.Material).dispose();
    this.group.clear();
    this.pairs = [];
    this.of = null;
  }
}

/** Whether a piece shows on `top`: it and all that holds it. */
function seen(o: THREE.Object3D, top: THREE.Object3D): boolean {
  for (let k: THREE.Object3D | null = o; k && k !== top; k = k.parent) if (!k.visible) return false;
  return true;
}
