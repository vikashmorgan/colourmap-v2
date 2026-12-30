/**
 * What the two jazz bars are made of beyond Jack's wood and brass (docs/specs/drive-jazz-bars.md):
 * sooty brick, worn tiles, velvet, riveted copper, a black record, and the smoke their lamps stand in.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';

/** GLSL that fills `c` (colour), `r` (rough), `m` (metal), `h` (height, m) and `e` (own light) from
 * `p` (the piece's own flat place, m) and `w` (its place in the room, m). */
export function worked(
  key: string,
  look: string,
  uniforms: Record<string, THREE.IUniform> = {},
  side: THREE.Side = THREE.DoubleSide,
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 1, side });
  m.name = key;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 jP; varying vec3 jW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\njP = uv; jW = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 jP; varying vec3 jW; float jR; float jM; float jH; vec3 jE;
        ${Object.keys(uniforms)
          .map((u) => `uniform float ${u};`)
          .join(' ')}
        ${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { vec2 p = jP; vec3 w = jW; vec3 c = vec3(0.5); float r = 0.6; float m = 0.0; float h = 0.0; vec3 e = vec3(0.0);
          ${look}
          diffuseColor.rgb = c; jR = r; jM = m; jH = h; jE = e; }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(jR, 0.04, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = jM;')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n{ vec3 jn = bumped(normal, -vViewPosition, jH); if (dot(jn, jn) > 0.5) normal = jn; }',
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += jE;');
  };
  m.customProgramCacheKey = () => `jazz-${key}`;
  return m;
}

/** Old hand-made brick, sooty toward the crown, wet in streaks. */
export const brick = () =>
  worked(
    'brick',
    `vec2 b = p / vec2(0.26, 0.085); float row = floor(b.y); b.x += 0.5 * mod(row, 2.0) + 0.06 * cHash(vec3(row, 1.0, 2.0));
     vec2 id = floor(b); vec2 f = fract(b); float t = cHash(vec3(id, 4.0)); float t2 = cHash(vec3(id, 9.0));
     float worn = cFbm(w * 9.0); float broad = cFbm(w * 0.55 + 4.0);
     vec2 q = min(f, 1.0 - f) * vec2(0.26, 0.085); float in1 = smoothstep(0.004, 0.011, min(q.x, q.y) + (worn - 0.5) * 0.006);
     vec3 red = mix(vec3(0.23, 0.1, 0.065), vec3(0.4, 0.22, 0.14), t); red = mix(red, vec3(0.12, 0.05, 0.035), step(0.82, t2) * 0.8);
     c = mix(vec3(0.17, 0.12, 0.085), red, in1) * (0.55 + 0.8 * worn);
     c *= mix(0.45, 1.1, smoothstep(0.25, 0.7, broad));
     float wet = smoothstep(0.56, 0.72, cFbm(vec3(w.x * 1.3, w.y * 0.22, w.z * 1.3)));
     c *= 1.0 - 0.45 * wet; r = mix(0.88, 0.3, wet * (0.6 + 0.4 * worn)); h = in1 * (0.012 + 0.006 * t2) + worn * 0.006;`,
  );

/** Worn tiles, black and old bone, waxed by shoes. */
export const tiles = () =>
  worked(
    'tiles',
    `vec2 b = p / 0.5; vec2 id = floor(b); vec2 f = fract(b); float t = cHash(vec3(id, 3.0));
     float worn = cFbm(vec3(p * 2.2, 1.0)); float fine = cFbm(vec3(p * 14.0, 5.0));
     vec2 q = min(f, 1.0 - f) * 0.5; float in1 = smoothstep(0.003, 0.008, min(q.x, q.y));
     vec3 dark = vec3(0.022, 0.017, 0.014); vec3 ox = vec3(0.36, 0.27, 0.18);
     c = mix(dark, ox, mod(id.x + id.y, 2.0)) * (0.7 + 0.6 * t); c = mix(c, vec3(0.14, 0.085, 0.05), 0.35 * smoothstep(0.5, 0.75, worn));
     c = mix(vec3(0.03, 0.02, 0.014), c, in1);
     r = mix(0.7, 0.16 + 0.5 * smoothstep(0.35, 0.75, worn) + 0.12 * fine + 0.1 * t, in1); h = in1 * 0.0025 + t * 0.0012;`,
  );

/** Velvet in deep folds: light catches it along the edges. */
export const velvet = (red = 'vec3(0.2, 0.012, 0.014)') =>
  worked(
    `velvet-${red}`,
    `float n = cFbm(w * vec3(30.0, 6.0, 30.0)); vec3 v = normalize(vViewPosition); float rim = pow(1.0 - abs(dot(v, normalize(vNormal))), 2.0);
     c = ${red} * (0.55 + 0.5 * n) * (1.0 + 2.4 * rim); r = 0.92;`,
  );

/** Copper sheets, riveted, brown with age and green in the seams. `p.x` runs round, `p.y` along. */
export const riveted = () =>
  worked(
    'riveted',
    `vec2 b = p / vec2(1.6, 1.25); vec2 f = fract(b); vec2 q = min(f, 1.0 - f) * vec2(1.6, 1.25); float edge = min(q.x, q.y);
     float worn = cFbm(w * 2.3); float fine = cFbm(w * 13.0); float tone = cHash(vec3(floor(b), 2.0));
     vec2 rv = vec2(q.x < q.y ? p.y : p.x, edge); vec2 k = vec2(fract(rv.x / 0.12) * 0.12 - 0.06, rv.y - 0.055); float riv = smoothstep(0.02, 0.012, length(k));
     float seam = smoothstep(0.008, 0.0, edge);
     c = mix(vec3(0.36, 0.13, 0.05), vec3(0.62, 0.29, 0.12), smoothstep(0.3, 0.75, worn)) * (0.75 + 0.4 * tone);
     c = mix(c, vec3(0.12, 0.2, 0.15), 0.5 * smoothstep(0.5, 0.75, fine) * smoothstep(0.3, 0.0, edge));
     c = mix(c, vec3(0.9, 0.5, 0.25), riv * 0.4); c *= 1.0 - 0.8 * seam;
     m = 0.9; r = 0.34 + 0.3 * fine + 0.1 * tone; h = riv * 0.012 - seam * 0.012 + worn * 0.01;`,
  );

/** Air a lamp stands in: a cone of light that fades out at its rim and at its end. */
export function beam(
  top: number,
  bottom: number,
  long: number,
  colour: string,
  power: number,
  clock: THREE.IUniform<number>,
): THREE.Mesh {
  const g = new THREE.CylinderGeometry(top, bottom, long, 48, 1, true).translate(0, -long / 2, 0);
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uT: clock,
      uC: { value: new THREE.Color(colour) },
      uK: { value: power },
      uL: { value: long },
    },
    vertexShader: `varying vec3 vN; varying vec3 vE; varying float vD; varying vec3 vP; uniform float uL;
      void main(){ vec4 e = modelViewMatrix * vec4(position, 1.0); vE = e.xyz; vN = normalMatrix * normal; vD = -position.y / uL;
      vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * e; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vE; varying float vD; varying vec3 vP; uniform vec3 uC; uniform float uK; uniform float uT; ${NOISE}
      void main(){ float rim = pow(abs(dot(normalize(vN), normalize(vE))), 2.2);
      float n = cFbm(vP * 0.9 + vec3(uT * 0.05, -uT * 0.03, uT * 0.02)); n = mix(0.45, 1.5, smoothstep(0.3, 0.75, n));
      float a = rim * n * pow(1.0 - vD, 1.4) * smoothstep(0.0, 0.06, vD) * uK * smoothstep(0.2, 1.6, length(vE));
      gl_FragColor = vec4(uC * a, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.userData.air = true;
  return mesh;
}

/** Slow smoke that hangs in the room: soft sheets that always face you. */
export function haze(
  spots: { at: [number, number, number]; wide: number; high: number; k: number }[],
  colour: string,
  clock: THREE.IUniform<number>,
  /** The sheets face you, so they do not grow with the room they are in. */
  size = 1,
): THREE.InstancedMesh {
  const g = new THREE.PlaneGeometry(1, 1);
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: clock, uC: { value: new THREE.Color(colour) } },
    vertexShader: `attribute float aK; varying vec2 vU; varying float vK; varying float vD; varying vec3 vP;
      void main(){ vU = uv; vK = aK; vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 s = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
      vP = instanceMatrix[3].xyz; c.xy += position.xy * s; vD = -c.z; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vU; varying float vK; varying float vD; varying vec3 vP; uniform vec3 uC; uniform float uT; ${NOISE}
      void main(){ vec2 q = vU * 2.0 - 1.0; float n = cFbm(vec3(vU * vec2(3.2, 5.0) + vP.xz, uT * 0.05 + vP.y)); n = smoothstep(0.36, 0.8, n);
      float a = n * pow(max(0.0, 1.0 - dot(q, q)), 1.5) * vK * smoothstep(1.0, 3.5, vD);
      gl_FragColor = vec4(uC * a, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.InstancedMesh(g, m, spots.length);
  const at = new THREE.Matrix4();
  spots.forEach((s, i) => {
    mesh.setMatrixAt(i, at.makeScale(s.wide * size, s.high * size, 1).setPosition(...s.at));
  });
  g.setAttribute(
    'aK',
    new THREE.InstancedBufferAttribute(new Float32Array(spots.map((s) => s.k)), 1),
  );
  mesh.frustumCulled = false;
  mesh.userData.air = true;
  return mesh;
}

/** The room as its own metal and glass see it: taken once, with nobody in it. */
export function roomLight(
  r: THREE.WebGLRenderer,
  scene: THREE.Scene,
  at: THREE.Vector3,
): THREE.Texture {
  const target = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const eye = new THREE.CubeCamera(0.1, 400, target);
  eye.position.copy(at);
  const [tone, before] = [r.toneMapping, scene.environment];
  r.toneMapping = THREE.NoToneMapping;
  eye.update(r, scene);
  r.toneMapping = tone;
  scene.environment = before;
  const pm = new THREE.PMREMGenerator(r);
  const out = pm.fromCubemap(target.texture).texture;
  pm.dispose();
  target.dispose();
  return out;
}
