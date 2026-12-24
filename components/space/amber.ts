/**
 * His orange (asked 2026-12-21, with a picture of amber ski goggles): "this kind of tone from orange
 * with like a bit more yellower on the edges … without the white reflection on it". One matte
 * amber, deeper in the middle and warming to yellow at the edges, never a white highlight. Used for
 * the Rebels' ski goggles, the orange windows, every triangle gate and the warp tunnel.
 */

import * as THREE from 'three';

/** The amber: its deep middle, its body and its yellow edge. */
export const AMBER = { deep: '#b8521c', body: '#d9741f', edge: '#f2ac3a' } as const;

/** The warm neon of the gates and the domes: an orange that runs to amber, never cold. */
export const GATE_NEON = '#ff8a3a';

/** A colour's sRGB values for a raw shader (which writes them straight to the screen). */
const vec = (hex: string, k = 1) => {
  const c = new THREE.Color(hex).convertLinearToSRGB();
  return new THREE.Vector3(c.r * k, c.g * k, c.b * k);
};

/**
 * A flat amber field: deep amber in the middle warming to yellow toward `r` from `centre` (in the
 * mesh's own x/y). `glow` brightens it for lit windows and gates.
 */
export function amberField(r: number, centre: [number, number] = [0, 0], glow = 1.2) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uR: { value: r },
      uC: { value: new THREE.Vector2(...centre) },
      uDeep: { value: vec(AMBER.deep, glow) },
      uBody: { value: vec(AMBER.body, glow) },
      uEdge: { value: vec(AMBER.edge, glow) },
    },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uR; uniform vec2 uC; uniform vec3 uDeep; uniform vec3 uBody; uniform vec3 uEdge; varying vec2 vP;
      void main(){
        float d = clamp(length(vP - uC) / uR, 0.0, 1.0);
        vec3 col = mix(uDeep, uBody, smoothstep(0.0, 0.55, d));
        col = mix(col, uEdge, smoothstep(0.55, 1.0, d));
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.DoubleSide,
  });
  mat.userData.amber = 'field';
  return mat;
}

/**
 * Curved amber glass (the goggles, a visor): deep amber where it faces you, yellow toward its
 * rims, matte, no highlight.
 */
export function amberGlass(glow = 1) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uDeep: { value: vec(AMBER.deep, glow) },
      uBody: { value: vec(AMBER.body, glow) },
      uEdge: { value: vec(AMBER.edge, glow) },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uDeep; uniform vec3 uBody; uniform vec3 uEdge; varying vec3 vN; varying vec3 vV;
      void main(){
        float rim = 1.0 - clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
        vec3 col = mix(uDeep, uBody, smoothstep(0.0, 0.45, rim));
        col = mix(col, uEdge, smoothstep(0.45, 0.95, rim));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  mat.userData.amber = 'glass';
  return mat;
}

/** A window onto space: stars on deep night, a faint amber haze low in it, darker at the rim. */
export function spaceWindow(r: number, seed = 1) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uR: { value: r }, uSeed: { value: seed }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    // High precision and a hash with no big sine: on phone GPUs the old sine hash broke up into
    // thin grey streaks that flickered across the glass (his play-test, 2026-12-21).
    fragmentShader: `precision highp float;
      uniform float uR; uniform float uSeed; uniform float uTime; varying vec2 vP;
      float hash(vec2 p){
        vec3 q = fract(vec3(p.xyx + uSeed * 0.731) * 0.1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      void main(){
        vec2 q = vP / uR;
        float d = length(q);
        vec2 cell = floor(q * 22.0);
        vec2 f = fract(q * 22.0) - 0.5;
        float h = hash(cell);
        float star = h > 0.9 ? smoothstep(0.18, 0.0, length(f)) * (0.6 + 0.4 * sin(uTime * 1.5 + h * 40.0)) : 0.0;
        vec3 night = vec3(0.03, 0.025, 0.03);
        vec3 haze = vec3(0.85, 0.42, 0.12) * 0.22 * smoothstep(0.2, -0.9, q.y);
        vec3 col = night + haze + vec3(1.0, 0.94, 0.86) * star;
        col *= mix(1.0, 0.45, smoothstep(0.6, 1.0, d));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  mat.userData.amber = 'space';
  return mat;
}

/**
 * The red-orange ring light (asked 2026-12-21, with a dark crescent ship whose engine glows as a
 * red-orange half ring, and an orange ring seen through dark slats: "I want that kind of red light
 * inside the mothership"). Deep red at the ring's soft outer edge, orange in its body, a hot
 * yellow-white line at its heart.
 */
export const RING_RED = { deep: '#b81e0c', body: '#ff4a14', hot: '#ffc070' } as const;

export interface RingLightOptions {
  /** The band's soft half-width, in the ring's own units. */
  width?: number;
  /** How much of the circle is lit, 0 to 1 (1 = a whole ring, 0.5 = a half ring). */
  arc?: number;
  /** Where the lit arc is centred, in radians (0 = +x, the right). */
  facing?: number;
  /** Dark slats across it, as many as fit across its width (0 = none). */
  slats?: number;
  glow?: number;
}

/**
 * A flat ring of red-orange light in the x/y plane, radius `r`: additive, so it glows over what is
 * behind it. `update(t)` lets it breathe.
 */
export function ringLight(r: number, o: RingLightOptions = {}) {
  const width = o.width ?? r * 0.12;
  const glow = o.glow ?? 1.4;
  const reach = r + width * 4;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uR: { value: r },
      uW: { value: width },
      uArc: { value: Math.min(1, Math.max(0, o.arc ?? 1)) },
      uFacing: { value: o.facing ?? 0 },
      uSlats: { value: o.slats ?? 0 },
      uTime: { value: 0 },
      uDeep: { value: vec(RING_RED.deep, glow) },
      uBody: { value: vec(RING_RED.body, glow) },
      uHot: { value: vec(RING_RED.hot, glow) },
    },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uR; uniform float uW; uniform float uArc; uniform float uFacing; uniform float uSlats; uniform float uTime;
      uniform vec3 uDeep; uniform vec3 uBody; uniform vec3 uHot; varying vec2 vP;
      void main(){
        float d = length(vP);
        float x = (d - uR) / uW;
        float band = exp(-x * x);
        float halo = exp(-abs(x) * 0.7) * 0.35;
        float a = atan(vP.y, vP.x) - uFacing;
        a = abs(mod(a + 3.14159265, 6.2831853) - 3.14159265);
        float half_ = uArc * 3.14159265;
        float lit = uArc >= 1.0 ? 1.0 : smoothstep(half_, half_ - 0.35, a);
        float slat = uSlats > 0.0 ? mix(0.25, 1.0, smoothstep(0.1, 0.45, abs(fract(vP.x / (2.0 * uR) * uSlats) - 0.5) * 2.0)) : 1.0;
        float breathe = 0.92 + 0.08 * sin(uTime * 1.3);
        vec3 col = mix(uDeep, uBody, smoothstep(0.0, 0.6, band));
        col = mix(col, uHot, smoothstep(0.75, 1.0, band));
        float k = (band + halo) * lit * slat * breathe;
        gl_FragColor = vec4(col * k, k);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  mat.userData.amber = 'ring';
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(reach * 2, reach * 2), mat);
  mesh.renderOrder = 5;
  return {
    mesh,
    material: mat,
    update(t: number) {
      mat.uniforms.uTime.value = t;
    },
  };
}
