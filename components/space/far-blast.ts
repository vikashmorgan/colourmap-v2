/**
 * The great explosion far off behind a fight (docs/specs/drive-tantrum.md, "The far explosion"): a
 * head that rolls out over itself on a tall stem, fire deep in its folds, dust running out over the
 * ground, and one warm light over everything. Five draws, so it costs a phone little. How it grows
 * is lib/art/far-blast.ts.
 */

import * as THREE from 'three';
import { disposeAll } from '@/components/drive/delta-rig';
import { type BlastLook, blastAt } from '@/lib/art/far-blast';
import { AIR, AIR_GLSL } from './mars-air';

const NOISE = `
  vec3 h33(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  // Round bulbs packed side by side: 1 on top of one, 0 deep between them.
  float bulbs(vec3 p){
    vec3 i = floor(p - 0.5), f = p - i;
    float d = 1.0;
    for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) for (int z = 0; z < 2; z++) {
      vec3 o = vec3(float(x), float(y), float(z));
      vec3 v = o + 0.5 + (h33(i + o) - 0.5) * 0.7 - f;
      float k = clamp(0.5 + 0.5 * (d - dot(v, v)) / 0.07, 0.0, 1.0);
      d = mix(d, dot(v, v), k) - 0.07 * k * (1.0 - k);
    }
    return clamp(1.0 - d * 1.35, 0.0, 1.0);
  }`;

/** Each part is a sheet (u round, v along) that the shader rolls into its shape. */
const SHAPE = {
  head: `
    float a = (v - 0.25) * 6.28318;
    float r = uHead * 0.5;
    float rho = r + r * cos(a);
    float up = max(sin(a), 0.0);
    // The hollow in its crown is filled, so it stands as a dome; its belly is flat.
    float crown = 0.5 * r * up * (1.0 - pow(rho / (2.0 * r), 2.0));
    p = vec3(c.x * rho, uUp + r * (sin(a) > 0.0 ? 0.9 : 0.55) * sin(a) + crown, c.y * rho);
    n = vec3(c.x * cos(a), sin(a), c.y * cos(a));
    // It rolls: up through the middle, out, and under.
    q = vec3(c.x * (1.5 + cos(a + uRoll)), sin(a + uRoll), c.y * (1.5 + cos(a + uRoll))) * 1.7;
    lump = r * 0.62;`,
  // In space nothing pulls it up or holds it down: it is a ball.
  ball: `
    float a = (v - 0.5) * 3.14159;
    n = vec3(c.x * cos(a), sin(a), c.y * cos(a));
    p = vec3(0.0, uUp, 0.0) + n * uHead;
    q = n * (1.5 - 0.04 * uRoll) + 3.0;
    lump = uHead * 0.95;`,
  stem: `
    float y = v * uUp;
    float wide = uStem * (1.0 + 2.2 * pow(1.0 - v, 6.0) + 1.1 * smoothstep(0.55, 1.0, v));
    p = vec3(c.x * wide, y, c.y * wide);
    n = vec3(c.x, 0.0, c.y);
    q = vec3(c.x * 1.2, y * 13.0 - uRoll * 1.6, c.y * 1.2);
    lump = wide * 0.7;`,
  skirt: `
    float a = v * 3.14159;
    float t = 0.05 + 0.07 * uSkirt;
    float rho = uSkirt + t * 2.2 * cos(a);
    p = vec3(c.x * rho, t * sin(a) - 0.01, c.y * rho);
    n = vec3(c.x * cos(a), sin(a), c.y * cos(a));
    q = vec3(c.x * 5.0, sin(a) * 0.8, c.y * 5.0) + vec3(c.x, 0.0, c.y) * cos(a + uRoll) * 0.8;
    lump = t * 1.1;`,
} as const;

type Part = keyof typeof SHAPE;

function cloudMat(part: Part, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: `blast-${part}`,
    uniforms,
    transparent: true,
    toneMapped: false,
    side: THREE.DoubleSide,
    vertexShader: `${NOISE}
      uniform float uUp, uHead, uStem, uSkirt, uRoll;
      varying vec3 vQ; varying vec3 vN; varying vec3 vW; varying float vY; varying float vB;
      vec3 q; float high;
      vec3 shape(float u, float v){
        vec2 c = vec2(cos(u), sin(u));
        vec3 p, n; float lump;
        ${SHAPE[part]}
        high = bulbs(q) * 0.72 + bulbs(q * 2.3 + 4.0) * 0.28;
        return p + n * (high - 0.45) * lump;
      }
      void main(){
        float u = uv.x * 6.28318;
        // Its own slopes, bulbs and all, from two steps to the side.
        vec3 pu = shape(u + 0.03, uv.y);
        vec3 pv = shape(u, uv.y + 0.006);
        vec3 p = shape(u, uv.y);
        vQ = q; vB = high; vY = p.y;
        vN = normalize(mat3(modelMatrix) * cross(pv - p, pu - p));
        vec4 w = modelMatrix * vec4(p, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `${AIR_GLSL}${NOISE}
      uniform float uUp, uHeat, uFlash, uSolid, uMars, uFoot, uAir;
      varying vec3 vQ; varying vec3 vN; varying vec3 vW; varying float vY; varying float vB;
      void main(){
        vec3 eye = normalize(cameraPosition - vW);
        vec3 n = normalize(vN);
        float fine = bulbs(vQ * 5.2 + 9.0);
        float b = vB * 0.8 + fine * 0.2;
        float sun = clamp(dot(n, uSun) * 0.55 + 0.45, 0.0, 1.0);
        float under = clamp(0.25 - n.y * 0.75, 0.0, 1.0);
        float fold = smoothstep(0.62, 0.22, b);
        vec3 col = mix(vec3(0.13, 0.062, 0.055), vec3(0.84, 0.50, 0.32), sun * sun * (0.55 + 0.45 * b));
        col *= 1.0 - 0.45 * fold;
        // Fire: deep in the folds, and all along the underside.
        float hot = uHeat * (0.12 + 1.05 * fold + 0.7 * under) * (0.75 + 0.4 * fine) + 0.35 * uHeat * uHeat;
        vec3 fire = mix(vec3(0.50, 0.045, 0.015), vec3(1.0, 0.36, 0.06), smoothstep(0.2, 0.75, hot));
        fire = mix(fire, vec3(1.0, 0.82, 0.42), smoothstep(0.75, 1.4, hot));
        col = mix(col, fire, smoothstep(0.1, 0.7, hot));
        // The air between: thickest at its foot. Never all of it, or it would be gone.
        if (uMars > 0.5) {
          vec3 d = -eye; d.y = max(d.y, 0.015);
          float air = min(marsHaze(vW), 0.55) * mix(1.0, 0.4, smoothstep(0.0, 0.45, vY));
          air = max(air, 0.9 * smoothstep(0.05, -0.01, vY));
          col = mix(col * mix(0.6, 1.0, uAir), marsSky(normalize(d)), air * uAir);
        }
        col = mix(col, vec3(1.0, 0.95, 0.82), clamp(uFlash * 1.2, 0.0, 1.0));
        float a = smoothstep(0.0, 0.42, abs(dot(n, eye)) + (fine - 0.5) * 0.2);
        // Its foot stands in the mist of the ground.
        a *= mix(1.0, smoothstep(uFoot * 0.35, uFoot, vY), uMars);
        // At the end it comes apart, thin places first.
        a *= smoothstep(0.0, 0.5, uSolid * 1.5 - (1.0 - b)) * uSolid;
        if (a < 0.01) discard;
        gl_FragColor = vec4(col, a);
      }`,
  });
}

/** The pale ring of mist round its neck: thick along its middle, nothing at its edge. */
function ringMat(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'blast-ring',
    uniforms: { uSolid: { value: 0 } },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){
      vec4 at = modelViewMatrix * vec4(position, 1.0);
      vV = at.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * at; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; uniform float uSolid; void main(){
      float k = abs(dot(normalize(vN), normalize(vV)));
      gl_FragColor = vec4(0.97, 0.74, 0.56, uSolid * k * k); }`,
  });
}

/** Light that hangs in the air round it, always turned to you. */
function glowMat(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'blast-glow',
    uniforms: { uFlash: { value: 0 }, uHeat: { value: 0 } },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy;
      vec4 at = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      at.xy += position.xy * length(modelMatrix[0].xyz);
      // Drawn a little nearer, the same size: it lies over the cloud as well.
      gl_Position = projectionMatrix * vec4(at.xyz * 0.8, 1.0); }`,
    fragmentShader: `varying vec2 vP; uniform float uFlash, uHeat;
      void main(){
        float d = length(vP);
        float soft = pow(max(0.0, 1.0 - d), 2.2);
        float core = pow(max(0.0, 1.0 - d * 2.6), 1.6);
        vec3 c = vec3(1.0, 0.30, 0.07) * soft * (0.5 * uHeat + 0.6 * uFlash) + vec3(1.0, 0.85, 0.6) * core * uFlash;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

export class FarBlast {
  readonly group = new THREE.Group();
  /** What it throws over the fight. Always in the scene, dark when there is none, so that nothing
   * is built anew when it goes off. */
  readonly light = new THREE.DirectionalLight('#ff8a3c', 0);
  /** Seconds since it went off, or null before the first. */
  age: number | null = null;
  private readonly cloud = new THREE.Group();
  private readonly glow: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly ring: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly u: Record<string, THREE.IUniform>;

  /** `mars`: it stands in the Mars air; otherwise in clear space, where nothing runs over a ground. */
  constructor(mars = true) {
    const num = (value = 0) => ({ value });
    this.u = {
      ...AIR,
      uUp: num(),
      uHead: num(),
      uStem: num(),
      uSkirt: num(),
      uRoll: num(),
      uHeat: num(),
      uFlash: num(),
      uSolid: num(),
      uFoot: num(),
      uAir: num(1),
      uMars: num(mars ? 1 : 0),
    };
    const parts: [Part, number, number][] = mars
      ? [
          ['skirt', 160, 24],
          ['stem', 56, 110],
          ['head', 170, 110],
        ]
      : [['ball', 170, 110]];
    parts.forEach(([part, round, along], i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, round, along), cloudMat(part, this.u));
      m.name = part;
      // Behind every other see-through thing, and its own parts from the back to the front.
      m.renderOrder = -4 + i;
      this.cloud.add(m);
    });
    this.glow = new THREE.Mesh(new THREE.CircleGeometry(1, 40), glowMat());
    this.glow.name = 'glow';
    this.glow.renderOrder = 0;
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 12, 90), ringMat());
    this.ring.name = 'ring';
    this.ring.rotation.x = Math.PI / 2 + (mars ? 0 : 0.3);
    this.ring.renderOrder = -1;
    this.cloud.add(this.glow, this.ring);
    this.cloud.traverse((o) => {
      o.frustumCulled = false;
    });
    this.cloud.visible = false;
    this.group.add(this.cloud, this.light, this.light.target);
  }

  /** It goes off with its foot at `at`, to stand `tall` metres high; `mist` hides its foot up to
   * that part of its height, and `air` is how much of the haze between lies over it. */
  go(at: THREE.Vector3, tall: number, mist = 0.02, air = 1) {
    this.u.uAir.value = air;
    this.age = 0;
    this.u.uFoot.value = mist;
    this.cloud.position.copy(at);
    this.cloud.scale.setScalar(tall);
    this.draw(blastAt(0));
  }

  update(dt: number, eye: THREE.Vector3) {
    if (this.age === null) return;
    this.age += dt;
    const look = blastAt(this.age);
    this.draw(look);
    // It shines from where it stands, on whatever is near you.
    if (look) {
      const { position: at, scale } = this.cloud;
      this.light.target.position.copy(eye);
      this.light.position
        .set(at.x, at.y + scale.y * look.up, at.z)
        .sub(eye)
        .normalize()
        .multiplyScalar(100)
        .add(eye);
    }
  }

  private draw(look: BlastLook | null) {
    this.cloud.visible = !!look;
    this.light.intensity = look ? 5 * look.flash + 0.7 * look.heat * look.solid : 0;
    if (!look) return;
    const { u } = this;
    u.uUp.value = look.up;
    u.uHead.value = look.head;
    u.uStem.value = look.stem;
    u.uSkirt.value = look.skirt;
    u.uRoll.value = look.roll;
    // With no air to cool it, its fire lasts.
    u.uHeat.value = u.uMars.value ? look.heat : Math.sqrt(look.heat);
    u.uFlash.value = look.flash;
    u.uSolid.value = look.solid;
    this.glow.material.uniforms.uHeat.value = look.heat * look.solid;
    this.glow.material.uniforms.uFlash.value = look.flash;
    this.glow.position.y = look.up * 0.9;
    this.glow.scale.setScalar(0.5 + 0.9 * look.flash);
    this.ring.position.y = look.up * (this.u.uMars.value ? 0.72 : 1);
    const wide = look.ring * (u.uMars.value ? 1 : 1.9);
    this.ring.scale.set(wide, wide, 0.4);
    this.ring.material.uniforms.uSolid.value = 0.5 * look.ringSolid;
  }

  dispose() {
    disposeAll(this.group);
    this.light.dispose();
  }
}
