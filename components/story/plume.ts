/**
 * Smoke and steam that go on rising by themselves (docs/specs/drive-story.md): the wreck's black
 * column, the hiss from its seams, the one thread over the outpost. Every puff's whole life is worked
 * out by the graphics chip, so a plume costs nothing but its drawing.
 */

import * as THREE from 'three';
import { AIR, AIR_GLSL } from '@/components/space/mars-air';
import { MARS_WIND } from '@/lib/art/mars-light';

export interface PlumeLook {
  /** How high it goes, how wide it is at its foot and at its top (m). */
  high: number;
  foot: number;
  top: number;
  /** How far the wind carries its top (m), and how long a puff lives (s). */
  drift: number;
  life: number;
  puffs: number;
  dark: string;
  lit: string;
  /** How solid it is, 0 to 1, and how much fire lights its foot. */
  thick: number;
  ember: number;
}

export const SMOKE: PlumeLook = {
  high: 120,
  foot: 4,
  top: 26,
  drift: 62,
  life: 15,
  puffs: 110,
  dark: '#140e0c',
  lit: '#a37253',
  thick: 0.95,
  ember: 1,
};
export const STEAM: PlumeLook = {
  high: 7,
  foot: 0.35,
  top: 2.4,
  drift: 3.5,
  life: 2.6,
  puffs: 22,
  dark: '#8f7564',
  lit: '#f5e2c8',
  thick: 0.3,
  ember: 0,
};
/** Thin, straight and lonely. */
export const THREAD: PlumeLook = {
  high: 120,
  foot: 1.6,
  top: 10,
  drift: 26,
  life: 24,
  puffs: 70,
  dark: '#3a2a26',
  lit: '#b98a6a',
  thick: 0.85,
  ember: 0.6,
};

export class Plume {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;

  constructor(readonly look: PlumeLook) {
    const g = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(1, 1);
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position);
    g.setAttribute('uv', quad.attributes.uv);
    const born = new Float32Array(look.puffs * 2);
    for (let i = 0; i < look.puffs; i++) {
      born[i * 2] = i / look.puffs;
      born[i * 2 + 1] = (i * 0.618034) % 1;
    }
    g.setAttribute('aBorn', new THREE.InstancedBufferAttribute(born, 2));
    g.instanceCount = look.puffs;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: {
          ...AIR,
          uT: { value: 0 },
          /** 0 there is none, 1 all of it. */
          uOn: { value: 1 },
          uSize: { value: new THREE.Vector4(look.high, look.foot, look.top, look.drift) },
          uLife: { value: look.life },
          uThick: { value: look.thick },
          uEmber: { value: look.ember },
          uDark: { value: new THREE.Color(look.dark).convertLinearToSRGB() },
          uLit: { value: new THREE.Color(look.lit).convertLinearToSRGB() },
        },
        vertexShader: `attribute vec2 aBorn; uniform float uT; uniform float uLife; uniform vec4 uSize;
          varying vec2 vU; varying float vK; varying float vSeed; varying vec3 vW;
          void main(){
            float k = fract(uT / uLife + aBorn.x); float s = aBorn.y * 6.2832;
            vK = k; vSeed = aBorn.y; vU = uv - 0.5;
            float up = pow(k, 0.72);
            vec3 foot = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            float wide = mix(uSize.y, uSize.z, pow(k, 0.8));
            vec3 w = foot + vec3(0.0, up * uSize.x, 0.0);
            // The higher, the more the wind has it; and it curls as it goes.
            w.xz += vec2(${MARS_WIND[0]}, ${MARS_WIND[1]}) * uSize.w * k * k;
            w.xz += vec2(sin(s + k * 7.0 + uT * 0.21), cos(s * 1.7 + k * 5.0)) * wide * 0.32;
            float a = s + (aBorn.y - 0.5) * k * 5.0; float c = cos(a); float n = sin(a);
            vec2 q = mat2(c, n, -n, c) * position.xy * wide * (1.5 + 0.7 * aBorn.y);
            vec3 side = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
            vec3 rise = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
            w += side * q.x + rise * q.y; vW = w;
            gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
          }`,
        fragmentShader: `varying vec2 vU; varying float vK; varying float vSeed; varying vec3 vW;
          uniform float uOn; uniform float uThick; uniform float uEmber; uniform vec3 uDark; uniform vec3 uLit;
          ${AIR_GLSL}
          void main(){
            float r = length(vU) * 2.0; if (r > 1.0) discard;
            float n = airNoise(vU * 4.0 + vSeed * 37.0) * 0.6 + airNoise(vU * 9.0 + vSeed * 19.0) * 0.4;
            float body = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.9);
            float a = body * uThick * uOn * smoothstep(0.0, 0.05, vK) * pow(1.0 - vK, 1.1);
            // Never a wall right before the eye.
            a *= smoothstep(1.5, 9.0, distance(vW, cameraPosition));
            if (a < 0.004) discard;
            vec3 toSun = normalize(uSun);
            float back = pow(max(dot(normalize(vW - cameraPosition), toSun), 0.0), 3.0);
            float lit = clamp(0.30 + 0.5 * n + 0.35 * vU.y + 0.5 * back, 0.0, 1.0);
            vec3 c = mix(uDark, uLit, lit * mix(1.0, 0.55, uEmber));
            c += vec3(1.0, 0.34, 0.07) * uEmber * exp(-vK * 16.0) * (0.35 + 0.5 * n);
            gl_FragColor = vec4(marsAir(c, vW), a);
          }`,
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }

  update(t: number, on = 1) {
    this.mesh.material.uniforms.uT.value = t;
    this.mesh.material.uniforms.uOn.value = on;
    this.mesh.visible = on > 0.01;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
