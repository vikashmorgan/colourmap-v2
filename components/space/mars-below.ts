/**
 * Mars, right under the fight the story opens with (docs/specs/drive-story.md): so big that it fills
 * the lower half of the sky, with its canyon, its dark plains, a dust storm and its thin air.
 */

import * as THREE from 'three';
import { SUN_DIR } from '@/components/space/props';

/** Which way it lies, how far its middle is and how big it is (m). It rides with the camera. */
export const MARS_BELOW = {
  dir: new THREE.Vector3(0.16, -0.5, 0.85).normalize(),
  far: 10500,
  r: 7700,
};
/** Turned a little toward you, so that you see its day and the night coming over it. */
export const BELOW_SUN = SUN_DIR.clone().addScaledVector(MARS_BELOW.dir, -0.75).normalize();

const NOISE = `
  float h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = 0.5; float s = 0.0; for (int i = 0; i < 6; i++){ s += a * n3(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }`;

export function marsBelow(): THREE.Group {
  const g = new THREE.Group();
  const { dir, far, r } = MARS_BELOW;
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(r, 128, 96),
    new THREE.ShaderMaterial({
      uniforms: { uSun: { value: BELOW_SUN }, uT: { value: 0 } },
      vertexShader: `varying vec3 vN; varying vec3 vW;
        void main(){ vN = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vW; uniform vec3 uSun; uniform float uT;
        ${NOISE}
        float land(vec3 n){ return fbm(n * 5.0) * 0.7 + fbm(n * 21.0 + 3.0) * 0.3; }
        void main(){
          vec3 n = normalize(vN);
          float h = land(n);
          vec3 bend = vec3(fbm(n * 3.0 + 9.0), fbm(n * 3.0 + 17.0), fbm(n * 3.0 + 31.0)) - 0.5;
          float plains = smoothstep(0.50, 0.64, fbm(n * 2.3 + bend * 1.6 + 2.0));
          vec3 c = mix(vec3(0.30, 0.085, 0.030), vec3(0.62, 0.235, 0.085), smoothstep(0.32, 0.68, h));
          c = mix(c, vec3(0.055, 0.022, 0.016), 0.8 * plains);
          // The great canyon: one long torn line, with side valleys.
          float along = dot(n, normalize(vec3(0.94, 0.12, -0.32)));
          float off = dot(n + bend * 0.10, normalize(vec3(0.06, 0.86, 0.50))) - 0.06;
          float tear = abs(off + 0.016 * sin(along * 34.0) + 0.05 * (fbm(n * 26.0) - 0.5));
          float cut = smoothstep(0.020, 0.004, tear) * smoothstep(0.62, 0.35, abs(along));
          c = mix(c, vec3(0.022, 0.006, 0.004), 0.85 * cut);
          // Its relief, lit from the side.
          float e = 0.004;
          vec3 t1 = normalize(cross(n, vec3(0.0, 1.0, 0.01))); vec3 t2 = cross(n, t1);
          vec3 slope = t1 * (land(n + t1 * e) - h) + t2 * (land(n + t2 * e) - h);
          vec3 m = normalize(n - slope * 13.0);
          float sun = dot(n, uSun);
          float day = smoothstep(-0.10, 0.22, sun);
          float lit = max(dot(m, uSun), 0.0) * day;
          // A storm of dust, slowly turning.
          float dust = smoothstep(0.50, 0.72, fbm(n * 4.0 + bend * 3.0 + vec3(uT * 0.004, 0.0, 0.0)));
          c = mix(c, vec3(0.72, 0.36, 0.17), 0.45 * dust);
          vec3 v = normalize(cameraPosition - vW);
          float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          c = c * (0.02 + 1.5 * lit) + vec3(1.0, 0.50, 0.24) * rim * (0.03 + 0.5 * day);
          // The line where night begins glows like embers.
          c += vec3(0.55, 0.13, 0.04) * exp(-pow((sun - 0.02) / 0.075, 2.0)) * 0.22;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      fog: false,
    }),
  );
  body.name = 'mars';
  // Its air stands a little over its edge.
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(r * 1.022, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: { uSun: { value: BELOW_SUN } },
      vertexShader: `varying vec3 vN; varying vec3 vW;
        void main(){ vN = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vW; uniform vec3 uSun;
        void main(){ vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
          float edge = clamp(-dot(n, v), 0.0, 1.0);
          float a = smoothstep(0.0, 0.21, edge) * smoothstep(-0.15, 0.45, dot(n, uSun));
          gl_FragColor = vec4(vec3(1.0, 0.42, 0.18) * a * 0.5, a);
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  g.add(body, air);
  g.position.copy(dir).multiplyScalar(far);
  g.userData.tick = (t: number) => {
    body.material.uniforms.uT.value = t;
  };
  return g;
}
