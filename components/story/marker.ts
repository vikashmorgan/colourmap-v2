/**
 * The mark on the ground where you go next (docs/specs/drive-story.md, "Where to go"): a ring of light
 * laid over the sand as it lies, with a thin veil of light standing in it that is seen from far off.
 * Asked 2026-12-27: "I need a circle marker to tell me to go there".
 */

import * as THREE from 'three';
import { AIR } from '@/components/space/mars-air';

/** Its rim, from inside to outside (m), and in how many parts it is laid over the ground. */
const RIM = [2.3, 2.8] as const;
const PARTS = 72;
/** Over the ground, whose drawing is coarser than its heights (m). */
const LIFT = 0.22;
/** How high the veil stands, and at least how large it seems from far off (as a share of the way). */
const VEIL = { r: 2.55, high: 9, seems: 0.16 };
const LIGHT = 'vec3(1.0, 0.72, 0.30)';

const glow = (body: string) =>
  new THREE.ShaderMaterial({
    uniforms: { uAirT: AIR.uAirT, uFull: { value: 0.8 } },
    vertexShader: `varying vec2 vU; varying float vEdge; void main(){ vU = uv;
      vec3 e = normalize((modelViewMatrix * vec4(position, 1.0)).xyz);
      vEdge = abs(dot(normalize(normalMatrix * normal), e));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uAirT; uniform float uFull; varying vec2 vU; varying float vEdge; void main(){ ${body} }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });

export class Marker {
  readonly group = new THREE.Group();
  private ring: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private veil: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private at?: string;

  constructor() {
    const flat = new THREE.RingGeometry(0.4, RIM[1] + 0.5, PARTS, 6).rotateX(-Math.PI / 2);
    // Across it, how far out from the middle.
    const { position, uv } = flat.attributes;
    for (let i = 0; i < position.count; i++)
      uv.setXY(i, Math.hypot(position.getX(i), position.getZ(i)), 0);
    this.ring = new THREE.Mesh(
      flat,
      glow(`float r = vU.x; float beat = 0.82 + 0.18 * sin(uAirT * 3.0);
        float rim = smoothstep(${(RIM[0] - 0.12).toFixed(2)}, ${RIM[0].toFixed(2)}, r) * smoothstep(${(RIM[1] + 0.12).toFixed(2)}, ${RIM[1].toFixed(2)}, r);
        // A second ring runs outward to the rim, again and again.
        float run = fract(uAirT * 0.55); float w = abs(r - run * ${RIM[0].toFixed(2)});
        float wave = smoothstep(0.16, 0.0, w) * (1.0 - run) * 0.7;
        float pool = 0.16 * smoothstep(${(RIM[1] + 0.5).toFixed(2)}, 0.4, r);
        gl_FragColor = vec4(${LIGHT}, max(rim * beat, wave) + pool);`),
    );
    const tube = new THREE.CylinderGeometry(VEIL.r, VEIL.r, 1, 40, 1, true).translate(0, 0.5, 0);
    this.veil = new THREE.Mesh(
      tube,
      glow(`float up = 1.0 - vU.y; float beat = 0.85 + 0.15 * sin(uAirT * 3.0);
        gl_FragColor = vec4(${LIGHT}, uFull * up * up * beat * smoothstep(0.0, 0.7, vEdge));`),
    );
    this.ring.name = 'marker';
    this.ring.renderOrder = 7;
    this.veil.renderOrder = 8;
    this.group.add(this.ring, this.veil);
    this.group.visible = false;
  }

  /** To another place, or away. The ring is laid over the ground there. */
  show(at: readonly [number, number] | null, floor: (x: number, z: number) => number) {
    this.group.visible = at !== null;
    const key = at?.join();
    if (!at || key === this.at) return;
    this.at = key;
    const base = floor(...at);
    this.group.position.set(at[0], base, at[1]);
    const { position } = this.ring.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const [x, z] = [at[0] + position.getX(i), at[1] + position.getZ(i)];
      position.setY(i, floor(x, z) - base + LIFT);
    }
    position.needsUpdate = true;
    this.ring.geometry.computeBoundingSphere();
  }

  /** The veil grows with the way to it, so that it does not get lost. */
  update(eye: THREE.Object3D) {
    if (!this.group.visible) return;
    const far = this.group.getWorldPosition(new THREE.Vector3()).distanceTo(eye.position);
    const high = Math.max(VEIL.high, far * VEIL.seems);
    this.veil.scale.set(1, high, 1);
    // Close by, the ring says it: the veil thins out, so that what stands in it is seen.
    this.veil.material.uniforms.uFull.value = 0.12 + 0.68 * THREE.MathUtils.smoothstep(far, 14, 60);
  }

  dispose() {
    for (const m of [this.ring, this.veil]) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}
