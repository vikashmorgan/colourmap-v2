/**
 * The glow over the finished picture (docs/specs/drive-space.md, "Round 39: the light on things"):
 * bright things bleed a soft light into the air round them, and where the sun is in view its light
 * runs out in shafts between whatever stands before it.
 *
 * It works on the picture as you see it, after the screen's own curve, because the air of Mars and
 * the jungle is mixed in those colours. The picture is copied, its bright parts are shrunk and
 * softened step by step, and laid back on top so that nothing ever burns out.
 */

import * as THREE from 'three';
import type { Place } from '@/lib/art/space';

/** What glows in each place: how bright a thing must be, how much glow, how strong the shafts. */
export const GLOW: Record<Place, { from: number; glow: number; shafts: number }> = {
  space: { from: 0.55, glow: 0.8, shafts: 0.6 },
  mars: { from: 0.74, glow: 0.55, shafts: 1.5 },
  jungle: { from: 0.72, glow: 0.5, shafts: 1.2 },
};

/** Each step is half the one before; the first is a quarter of the screen. */
const STEPS = 4;

const VERTEX =
  'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** Four soft reads a texel apart: shrinking, and the light picked out on the first step. */
const SHRINK = `varying vec2 vU; uniform sampler2D uFrom; uniform vec2 uPx; uniform float uCut;
  vec3 at(vec2 o){ vec3 c = texture2D(uFrom, vU + o * uPx).rgb; float l = max(dot(c, vec3(0.3, 0.55, 0.15)), 0.72 * max(c.r, max(c.g, c.b)));
    return uCut > 0.0 ? c * smoothstep(uCut, min(uCut + 0.35, 1.0), l) : c; }
  void main(){ gl_FragColor = vec4((at(vec2(-1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, 1.0)) + at(vec2(1.0))) * 0.25, 1.0); }`;
/** Growing back, each step laid over the sharper one. */
const GROW = `varying vec2 vU; uniform sampler2D uFrom; uniform sampler2D uOver; uniform vec2 uPx;
  vec3 at(float x, float y){ return texture2D(uFrom, vU + vec2(x, y) * uPx).rgb; }
  void main(){ vec3 c = at(0.0, 0.0) * 4.0 + (at(1.0, 0.0) + at(-1.0, 0.0) + at(0.0, 1.0) + at(0.0, -1.0)) * 2.0 + at(1.0, 1.0) + at(-1.0, 1.0) + at(1.0, -1.0) + at(-1.0, -1.0);
    gl_FragColor = vec4(mix(texture2D(uOver, vU).rgb, c / 16.0, 0.6), 1.0); }`;
/** The glow, and light dragged out from the sun, screened over the picture. */
const LAY = `varying vec2 vU; uniform sampler2D uGlow; uniform sampler2D uLight; uniform vec3 uSun; uniform float uK; uniform float uWide;
  void main(){
    vec3 c = texture2D(uGlow, vU).rgb * uK;
    if (uSun.z > 0.0) {
      vec2 way = (uSun.xy - vU) * 0.9 / 20.0;
      // Each pixel starts a little off the next, so the steps do not show.
      float off = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      vec3 sum = vec3(0.0); float fade = 1.0;
      for (int i = 0; i < 20; i++) {
        vec2 p = vU + way * (float(i) + off);
        float near = smoothstep(0.45, 0.0, length((p - uSun.xy) * vec2(uWide, 1.0)));
        sum += texture2D(uLight, p).rgb * near * fade; fade *= 0.97;
      }
      c += sum / 20.0 * vec3(1.0, 0.82, 0.55) * uSun.z;
    }
    gl_FragColor = vec4(min(c, 1.0), 1.0);
  }`;

const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });

/** Where the sun is in the picture (0..1 both ways) and how much its shafts show: all of it in view,
 * nothing once it is well off the edge or behind you. */
export function sunInView(
  dir: THREE.Vector3,
  camera: THREE.PerspectiveCamera,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  const ahead = camera.getWorldDirection(out).dot(dir);
  if (ahead <= 0.05) return out.set(0, 0, 0);
  out.copy(dir).multiplyScalar(1000).add(camera.position).project(camera);
  const past = Math.max(Math.abs(out.x), Math.abs(out.y));
  return out.set(out.x / 2 + 0.5, out.y / 2 + 0.5, 1 - THREE.MathUtils.smoothstep(past, 0.95, 1.3));
}

export class Glow {
  /** Off for good once the device has shown it cannot keep up. */
  on = true;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private screen: THREE.FramebufferTexture | null = null;
  private down: THREE.WebGLRenderTarget[] = [];
  private up: THREE.WebGLRenderTarget[] = [];
  private size = new THREE.Vector2();
  private sun = new THREE.Vector3();
  private shrink = pass(SHRINK, {
    uFrom: { value: null },
    uPx: { value: new THREE.Vector2() },
    uCut: { value: 0 },
  });
  private grow = pass(GROW, {
    uFrom: { value: null },
    uOver: { value: null },
    uPx: { value: new THREE.Vector2() },
  });
  private lay = pass(LAY, {
    uGlow: { value: null },
    uLight: { value: null },
    uSun: { value: new THREE.Vector3() },
    uK: { value: 0 },
    uWide: { value: 1 },
  });

  constructor() {
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    // Screened: light on light nears white and never passes it.
    this.lay.transparent = true;
    this.lay.blending = THREE.CustomBlending;
    this.lay.blendSrc = THREE.OneMinusDstColorFactor;
    this.lay.blendDst = THREE.OneFactor;
    this.lay.blendSrcAlpha = THREE.ZeroFactor;
    this.lay.blendDstAlpha = THREE.OneFactor;
  }

  /** Fits its pictures to the screen's. */
  private measure(w: number, h: number) {
    if (this.screen && this.size.x === w && this.size.y === h) return;
    this.clear();
    this.size.set(w, h);
    this.screen = new THREE.FramebufferTexture(w, h);
    this.screen.minFilter = THREE.LinearFilter;
    this.screen.magFilter = THREE.LinearFilter;
    for (let i = 0; i < STEPS; i++) {
      const k = 4 * 2 ** i;
      const make = () =>
        new THREE.WebGLRenderTarget(
          Math.max(1, Math.round(w / k)),
          Math.max(1, Math.round(h / k)),
          {
            depthBuffer: false,
          },
        );
      this.down.push(make());
      if (i < STEPS - 1) this.up.push(make());
    }
  }

  private run(
    r: THREE.WebGLRenderer,
    mat: THREE.ShaderMaterial,
    to: THREE.WebGLRenderTarget | null,
  ) {
    this.quad.material = mat;
    r.setRenderTarget(to);
    r.render(this.scene, this.camera);
  }

  /** Lays the glow over what was just drawn. `sun` is the way to it, or null where there is none. */
  draw(
    r: THREE.WebGLRenderer,
    place: Place,
    camera: THREE.PerspectiveCamera,
    sun: THREE.Vector3 | null,
  ) {
    if (!this.on) return;
    const { x: w, y: h } = r.getDrawingBufferSize(new THREE.Vector2());
    this.measure(w, h);
    if (!this.screen) return;
    const look = GLOW[place];
    r.copyFramebufferToTexture(this.screen);
    const clears = r.autoClear;
    r.autoClear = false;
    let from: THREE.Texture = this.screen;
    let [fw, fh] = [w, h];
    this.down.forEach((to, i) => {
      const u = this.shrink.uniforms;
      u.uFrom.value = from;
      u.uPx.value.set(1 / fw, 1 / fh);
      u.uCut.value = i === 0 ? look.from : 0;
      this.run(r, this.shrink, to);
      from = to.texture;
      [fw, fh] = [to.width, to.height];
    });
    for (let i = STEPS - 2; i >= 0; i--) {
      const u = this.grow.uniforms;
      u.uFrom.value = from;
      u.uOver.value = this.down[i].texture;
      u.uPx.value.set(1 / fw, 1 / fh);
      this.run(r, this.grow, this.up[i]);
      from = this.up[i].texture;
      [fw, fh] = [this.up[i].width, this.up[i].height];
    }
    const u = this.lay.uniforms;
    u.uGlow.value = from;
    u.uLight.value = this.down[1].texture;
    u.uK.value = look.glow;
    u.uWide.value = w / h;
    if (sun) sunInView(sun, camera, this.sun);
    else this.sun.set(0, 0, 0);
    u.uSun.value.set(this.sun.x, this.sun.y, this.sun.z * look.shafts);
    this.run(r, this.lay, null);
    r.autoClear = clears;
  }

  private clear() {
    this.screen?.dispose();
    this.screen = null;
    for (const t of [...this.down, ...this.up]) t.dispose();
    this.down = [];
    this.up = [];
  }

  dispose() {
    this.clear();
    this.quad.geometry.dispose();
    for (const m of [this.shrink, this.grow, this.lay]) m.dispose();
  }
}
