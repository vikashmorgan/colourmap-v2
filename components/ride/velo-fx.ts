/**
 * The petit vélo's lights (docs/specs/drive-velo.md): the line it draws behind it over the sand, and
 * the rings its bell sends out.
 */

import * as THREE from 'three';

const LINE = 72;
/** Metres between two points of the line. */
const APART = 0.6;

/** A thin line of light on the sand where the back wheel went, fading out behind. */
export class LightLine {
  readonly mesh: THREE.Mesh;
  private spots: { at: THREE.Vector3; side: THREE.Vector3; on: number }[] = [];
  private geo = new THREE.BufferGeometry();
  private pos = new THREE.BufferAttribute(new Float32Array(LINE * 6), 3);
  private lit = new THREE.BufferAttribute(new Float32Array(LINE * 4), 2);
  private mat = new THREE.ShaderMaterial({
    vertexShader:
      'attribute vec2 aLit; varying vec2 vL; void main(){ vL = aLit; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vL; void main(){ float e = 1.0 - abs(vL.y);
      gl_FragColor = vec4(vec3(1.0, 0.52, 0.2) * (e * e * 0.25 + pow(e, 6.0) * 0.8) * vL.x, 1.0); }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  constructor() {
    this.geo.setAttribute('position', this.pos);
    this.geo.setAttribute('aLit', this.lit);
    const index: number[] = [];
    for (let i = 0; i < LINE - 1; i++) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.geo.setIndex(index);
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
  }

  /** `at` is where the wheel meets the sand; `bright` 0 to 1 is how strongly it draws there. */
  update(at: THREE.Vector3, bright: number, dt: number) {
    const last = this.spots[0];
    if (!last || last.at.distanceTo(at) > APART) {
      const go = last ? at.clone().sub(last.at) : new THREE.Vector3(0, 0, 1);
      const side = new THREE.Vector3(go.z, 0, -go.x).normalize();
      // Set down somewhere else altogether, it does not draw a line across.
      if (last && go.length() > 12) this.spots = [];
      this.spots.unshift({ at: at.clone(), side, on: bright });
      this.spots.length = Math.min(this.spots.length, LINE - 1);
    }
    for (const s of this.spots) s.on *= Math.exp(-0.9 * dt);
    for (let i = 0; i < LINE; i++) {
      // The line's head is the wheel itself, wherever it is between two points.
      const s = this.spots[Math.min(Math.max(0, i - 1), this.spots.length - 1)];
      const p = i === 0 ? at : s.at;
      const on = (i === 0 ? bright : s.on) * (1 - i / (LINE - 1));
      for (const k of [0, 1]) {
        const out = (k * 2 - 1) * 0.11;
        this.pos.setXYZ(i * 2 + k, p.x + s.side.x * out, p.y + 0.07, p.z + s.side.z * out);
        this.lit.setXY(i * 2 + k, on, k * 2 - 1);
      }
    }
    this.pos.needsUpdate = true;
    this.lit.needsUpdate = true;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}

/** The bell's rings: shells of light running out over the dunes, three to a ring of the bell. */
export class BellRings {
  readonly group = new THREE.Group();
  private geo = new THREE.SphereGeometry(1, 64, 40);
  private shells: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>[];

  constructor(size = 6) {
    this.shells = Array.from({ length: size }, () => {
      const m = new THREE.Mesh(
        this.geo,
        new THREE.ShaderMaterial({
          uniforms: { uOn: { value: 0 } },
          vertexShader: `varying vec3 vN; varying vec3 vE; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0);
            vN = normalize(normalMatrix * normal); vE = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
          fragmentShader: `uniform float uOn; varying vec3 vN; varying vec3 vE;
            void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vE)));
              gl_FragColor = vec4(vec3(1.0, 0.68, 0.34) * (pow(f, 7.0) * 1.3 + pow(f, 2.0) * 0.1) * uOn, 1.0); }`,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false,
        }),
      );
      m.visible = false;
      this.group.add(m);
      return m;
    });
  }

  update(rings: { pos: [number, number, number]; age: number }[], reach: number, speed: number) {
    let n = 0;
    for (const r of rings)
      for (const late of [0, 0.07, 0.14]) {
        const out = (r.age - late) * speed;
        const m = this.shells[n];
        if (!m || out <= 0) continue;
        n++;
        m.visible = true;
        m.position.set(...r.pos);
        m.scale.setScalar(out);
        m.material.uniforms.uOn.value = (1 - out / reach) ** 1.2 * (1 - late * 4);
      }
    for (; n < this.shells.length; n++) this.shells[n].visible = false;
  }

  dispose() {
    this.geo.dispose();
    for (const m of this.shells) m.material.dispose();
  }
}
