/**
 * What you see in the restaurant is an old photograph (docs/specs/drive-mafia-restaurant.md): almost black
 * and white, printed warm, with grain, dark corners and a little light bleeding out of the whites. Only
 * what is really red keeps some of its colour: the wine, a silk tie, the sauce.
 *
 * It works on the finished picture, after the glow.
 */

import * as THREE from 'three';

const LOOK = `varying vec2 vU; uniform sampler2D uFrom; uniform vec2 uSize; uniform float uT; uniform float uK; uniform float uRed;
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float grain(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y); }
  void main(){
    vec3 c = texture2D(uFrom, vU).rgb;
    float l = dot(c, vec3(0.36, 0.48, 0.16));
    // The curve of the paper: deep blacks that still hold something, whites that never burn.
    float s = l * l * (3.0 - 2.0 * l); l = mix(l, s, 0.62);
    vec2 q = (vU - 0.5) * vec2(min(uSize.x / uSize.y, 1.5), 1.0);
    l *= 1.0 - 0.62 * smoothstep(0.28, 1.0, length(q));
    float px = max(1.0, uSize.y / 1000.0); vec2 at = gl_FragCoord.xy / px + floor(uT * 12.0) * vec2(37.0, 17.0);
    float g = (grain(at * 0.72) + 0.6 * grain(at * 1.7) + 0.35 * grain(at * 0.31)) / 1.95 - 0.5;
    l += g * (0.05 + 0.15 * sqrt(max(l, 0.0)) * (1.0 - 0.6 * l));
    l = clamp(l, 0.0, 1.0);
    vec3 print = mix(vec3(0.034, 0.026, 0.02), vec3(0.40, 0.315, 0.235), smoothstep(0.0, 0.42, l));
    print = mix(print, vec3(0.965, 0.905, 0.80), smoothstep(0.3, 1.0, l));
    float red = smoothstep(0.62, 0.86, (c.r - max(c.g, c.b)) / (c.r + 0.03)) * smoothstep(0.05, 0.16, c.r) * uRed;
    vec3 own = c * (l + 0.02) / (dot(c, vec3(0.36, 0.48, 0.16)) + 0.02);
    print = mix(print, own, 0.07 + 0.5 * red);
    gl_FragColor = vec4(mix(c, print, uK), 1.0);
  }`;

export class Photograph {
  /** 0: the colours of the street; 1: the photograph. */
  strength = 1;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private from: THREE.FramebufferTexture | null = null;
  private size = new THREE.Vector2();
  private look = new THREE.ShaderMaterial({
    uniforms: {
      uFrom: { value: null },
      uSize: { value: this.size },
      uT: { value: 0 },
      uK: { value: 1 },
      uRed: { value: 1 },
    },
    vertexShader:
      'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: LOOK,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });

  constructor() {
    this.quad.frustumCulled = false;
    this.quad.material = this.look;
    this.scene.add(this.quad);
  }

  /** Prints what was just drawn; `t` moves the grain (s). */
  draw(r: THREE.WebGLRenderer, t: number) {
    if (this.strength <= 0) return;
    const { x: w, y: h } = r.getDrawingBufferSize(new THREE.Vector2());
    if (!this.from || this.size.x !== w || this.size.y !== h) {
      this.from?.dispose();
      this.from = new THREE.FramebufferTexture(w, h);
      this.size.set(w, h);
    }
    r.copyFramebufferToTexture(this.from);
    const u = this.look.uniforms;
    u.uFrom.value = this.from;
    u.uT.value = t;
    u.uK.value = this.strength;
    const clears = r.autoClear;
    r.autoClear = false;
    r.render(this.scene, this.camera);
    r.autoClear = clears;
  }

  dispose() {
    this.from?.dispose();
    this.from = null;
    this.quad.geometry.dispose();
    this.look.dispose();
  }
}
