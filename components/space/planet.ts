/**
 * The planet behind the battle (docs/specs/drive-space.md, "Round 25"): Jupiter, or Saturn with its
 * rings. Its clouds are painted once by the graphics chip into one picture when the scene is built;
 * after that each frame only slides that picture along the winds and lights it.
 */

import * as THREE from 'three';
import { SUN_DIR } from '@/components/space/props';

/** Where Jupiter hangs in the distance (asked 2026-12-19: "Jupiter as the first planet"). */
export const JUPITER_DIR = new THREE.Vector3(0.38, 0.16, 1).normalize();
export const JUPITER_DISTANCE = 4300;
export const JUPITER_RADIUS = 760;

/** The cloud picture's width; it is half as tall. */
const CLOUDS_WIDTH = 2048;
/** How far the planet's own glow reaches, in planet radii. */
const AIR_REACH = 1.35;

/** The sun as the planet sees it: from the same side, swung toward you so most of the face is lit. */
export const PLANET_SUN = SUN_DIR.clone().addScaledVector(JUPITER_DIR, -0.75).normalize();

/** Lights the planet for a sun that stands along `dir`, `k` of the way to setting behind it (0..1),
 * `hidden` of it already gone. */
export function sunsetPlanet(g: THREE.Group, dir: THREE.Vector3, k: number, hidden: number) {
  PLANET_SUN.copy(dir)
    .addScaledVector(JUPITER_DIR, -0.75 * (1 - k))
    .normalize();
  const air = g.getObjectByName('air') as THREE.Mesh | undefined;
  if (air) (air.material as THREE.ShaderMaterial).uniforms.uRing.value = hidden;
}

const PASS_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/**
 * Paints the clouds: colour (square-rooted, to keep the darks smooth) and cloud height in alpha.
 * Belts sit at chosen latitudes; noise pulled through noise bends their edges into eddies.
 */
const CLOUDS_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uSaturn;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += a * (noise(p) - 0.5);
    p = p * 2.03 + 11.7;
    a *= 0.5;
  }
  return s;
}
float belt(float lat, float at, float half_, float soft) {
  return 1.0 - smoothstep(half_ - soft, half_ + soft, abs(lat - at));
}
/* An oval storm at (longitude, latitude): distance from its middle, 1 at its edge. */
vec2 storm(vec2 ll, vec2 at, vec2 size) {
  vec2 d = ll - at;
  d.x = mod(d.x + 3.14159265, 6.2831853) - 3.14159265;
  d.x *= cos(at.y);
  return d / size;
}

void main() {
  vec2 ll = vec2(vUv.x * 6.2831853, (vUv.y - 0.5) * 3.14159265);

  /* The great storm winds the clouds round itself. */
  vec2 g = storm(ll, vec2(4.93, -0.36), vec2(0.225, 0.108));
  float gr = length(g);
  float grip = (1.0 - uSaturn) * exp(-gr * gr * 0.42);
  float turn = grip * 3.4;
  vec2 gw = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * g;
  ll += (gw - g) * vec2(0.225, 0.108) * (1.0 - uSaturn);

  vec3 p = vec3(cos(ll.y) * cos(ll.x), sin(ll.y), cos(ll.y) * sin(ll.x));
  float calm = mix(1.0, 0.22, uSaturn);

  /* Long along the winds, short across them. */
  vec3 q = p * vec3(3.2, 13.0, 3.2);
  vec3 w = vec3(fbm(q), fbm(q + 5.2), fbm(q + 9.1));
  vec3 w2 = vec3(fbm(q * 1.7 + w * 3.4), fbm(q * 1.7 + w * 3.4 + 3.3), fbm(q * 1.7 + 7.7));
  float eddy = fbm(q * 2.1 + w2 * 4.2 * calm);
  float fine = fbm(p * vec3(9.0, 62.0, 9.0) + w2 * 5.0 * calm);
  float lat = ll.y + (w.x * 0.085 + w2.y * 0.06) * calm;

  /* 0 is a pale high zone, 1 a deep dark belt. */
  float t = 0.13;
  t += 0.80 * belt(lat, 0.225, 0.095, 0.035);
  t += 0.70 * belt(lat, -0.215, 0.115, 0.04);
  t -= 0.22 * belt(lat, -0.205, 0.02, 0.02);
  t += 0.34 * belt(lat, 0.47, 0.035, 0.03);
  t += 0.42 * belt(lat, 0.66, 0.06, 0.05);
  t += 0.40 * belt(lat, -0.56, 0.05, 0.04);
  t += 0.34 * belt(lat, -0.76, 0.05, 0.05);
  t += 0.10 * belt(lat, 0.02, 0.012, 0.014);
  t = mix(t, 0.16 + t * 0.34, uSaturn);
  t += (eddy * 1.25 + fine * 0.6) * mix(1.0, 0.3, uSaturn);

  /* Storms: the great one, and a string of small pale ones below it. */
  float red = 0.0;
  if (uSaturn < 0.5) {
    float hollow = smoothstep(1.75, 1.2, gr);
    t = mix(t, 0.02 + eddy * 0.3, hollow * 0.8);
    red = smoothstep(1.08, 0.86, gr);
    for (int i = 0; i < 7; i++) {
      float k = float(i);
      vec2 s = storm(ll, vec2(0.5 + k * 0.86 + sin(k * 2.4) * 0.16, -0.655 + sin(k * 1.7) * 0.02),
                     vec2(0.062, 0.04) * (0.8 + 0.35 * sin(k * 3.1)));
      float r = length(s);
      t = mix(t, 0.72, smoothstep(1.7, 1.1, r) * 0.6);
      t = mix(t, -0.05, smoothstep(1.0, 0.6, r));
    }
  }

  t = clamp(t, -0.25, 1.15);
  vec3 cream = vec3(0.76, 0.54, 0.31);
  vec3 ochre = vec3(0.47, 0.245, 0.10);
  vec3 rust = vec3(0.235, 0.078, 0.028);
  vec3 umber = vec3(0.10, 0.035, 0.018);
  vec3 col = mix(cream, ochre, smoothstep(-0.22, 0.42, t));
  col = mix(col, rust, smoothstep(0.40, 0.80, t));
  col = mix(col, umber, smoothstep(0.82, 1.15, t));
  vec3 storm_ = mix(vec3(0.42, 0.125, 0.042), vec3(0.27, 0.06, 0.022),
                    smoothstep(-0.35, 0.4, eddy * 1.4 + 0.16 * sin(gr * 11.0)));
  col = mix(col, storm_, red);

  /* The poles go dusky and smooth. */
  float pole = smoothstep(0.72, 1.35, abs(ll.y));
  col = mix(col, vec3(0.20, 0.125, 0.075) * (1.0 + eddy), pole * 0.85);

  gl_FragColor = vec4(sqrt(max(col, 0.0)), clamp(1.0 - t * 0.75 + red * 0.35, 0.0, 1.0));
}`;

const BODY_VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vAt;
varying vec3 vCentre;
void main() {
  vUv = uv;
  vCentre = modelMatrix[3].xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 at = modelMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`;

/** The rings' inner and outer edge, in planet radii. */
export const RING_REACH: [number, number] = [1.24, 2.27];

/** How thick the rings are (0..1) at a distance from the middle, in planet radii. */
const RINGS_GLSL = /* glsl */ `
float ringGrain(float x) {
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(fract(sin(i * 91.17) * 4375.85), fract(sin((i + 1.0) * 91.17) * 4375.85), f);
}
float ringAt(float r, float px) {
  float e = 0.004 + px;
  float veil = smoothstep(1.24, 1.40, r) * smoothstep(1.53 + e, 1.53 - e, r) * 0.26;
  float broad = smoothstep(1.53 - e, 1.53 + e, r) * smoothstep(1.95 + e, 1.95 - e, r) * mix(0.72, 1.0, smoothstep(1.55, 1.75, r));
  float outer_ = smoothstep(2.03 - e, 2.03 + e, r) * smoothstep(2.27 + e, 2.27 - e, r) * 0.68;
  outer_ *= 1.0 - 0.85 * smoothstep(0.010 + e, 0.004, abs(r - 2.205));
  /* Hundreds of ringlets, which run together before they would shimmer. */
  float g = ringGrain(r * 26.0) * 0.45 + mix(0.5, ringGrain(r * 85.0), smoothstep(0.016, 0.005, px)) * 0.35
    + mix(0.5, ringGrain(r * 240.0), smoothstep(0.006, 0.002, px)) * 0.2;
  return (veil + broad + outer_ + 0.02 * step(1.95, r) * step(r, 2.03)) * mix(0.42, 1.0, g);
}`;

/**
 * Three looks at the cloud picture: two to carry it along the winds without ever tearing (each
 * drifts, fades out and starts again while the other shows) and one toward the sun for relief.
 */
const BODY_FRAGMENT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vAt;
uniform sampler2D uClouds;
uniform vec3 uSun;
uniform float uTime;
#ifdef RINGED
varying vec3 vCentre;
uniform vec3 uFlat;
uniform float uR;
${RINGS_GLSL}
#endif
void main() {
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(cameraPosition - vAt);
  float sun = dot(n, uSun);
  float facing = clamp(dot(n, v), 0.0, 1.0);

  float lat = (vUv.y - 0.5) * 3.14159265;
  float wind = cos(lat * 13.0) * cos(lat) * 0.012;
  float a = fract(uTime / 80.0);
  float b = fract(uTime / 80.0 + 0.5);
  vec2 at = vec2(vUv.x - uTime * 0.00025, vUv.y);
  vec4 ca = texture2D(uClouds, at + vec2(wind * (a - 0.5), 0.0));
  vec4 cb = texture2D(uClouds, at + vec2(wind * (b - 0.5), 0.0));
  vec4 c = mix(ca, cb, abs(a * 2.0 - 1.0));
  float toSun = texture2D(uClouds, at + vec2(wind * (a - 0.5) + 0.0022, 0.0011)).a;
  vec3 col = c.rgb * c.rgb;

  /* Cloud tops catch the sun, most where it is low. */
  float low = 1.0 - smoothstep(0.1, 0.9, sun);
  float relief = (ca.a - toSun) * mix(0.7, 2.4, low);
  float day = smoothstep(-0.28, 0.95, sun + relief * 0.1);
  col *= day * clamp(1.0 + relief, 0.5, 1.6) * mix(0.42, 1.0, pow(facing, 0.55)) * 0.72;

  /* Day turns to night through copper red. */
  float dusk = smoothstep(-0.2, 0.06, sun) * (1.0 - smoothstep(0.06, 0.5, sun));
  col *= mix(vec3(1.0), vec3(1.25, 0.72, 0.5), dusk);
  col += c.rgb * c.rgb * vec3(0.030, 0.017, 0.011);

  /* Thin lit air at the edge. */
  float rim = pow(1.0 - facing, 3.2);
  col += vec3(1.0, 0.50, 0.20) * rim * smoothstep(-0.25, 0.7, sun) * 0.42;

  #ifdef RINGED
  /* The rings' shadow lies over the clouds as fine dark bands. */
  vec3 d = (vAt - vCentre) / uR;
  float up = -dot(d, uFlat) / dot(uSun, uFlat);
  if (up > 0.0) {
    float cross_ = length(d + uSun * up);
    col *= 1.0 - 0.72 * ringAt(cross_, 0.006) * smoothstep(-0.05, 0.15, sun);
  }
  #endif

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const AIR_FRAGMENT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vAt;
uniform vec3 uSun;
uniform vec3 uCentre;
uniform float uEdge;
uniform float uReach;
uniform float uRing;
void main() {
  vec2 d = (vUv - 0.5) * 2.0 * uReach;
  float r = length(d);
  float out_ = max(r - uEdge, 0.0) / (uReach - uEdge);
  vec3 side = normalize(vAt - uCentre);
  float lit = smoothstep(-0.45, 0.9, dot(side, uSun));
  float glow = 0.42 * exp(-out_ * 34.0) + 0.10 * exp(-out_ * 7.0);
  glow *= lit * (1.0 - smoothstep(0.7, 1.0, out_));
  /* The sun behind it: its whole edge burns as one thin ring, brightest where the sun went down. */
  float close = 0.55 + 0.45 * smoothstep(-0.2, 1.0, dot(side, uSun));
  glow += uRing * close * (1.5 * exp(-out_ * 60.0) + 0.34 * exp(-out_ * 9.0)) * (1.0 - smoothstep(0.7, 1.0, out_));
  gl_FragColor = vec4(vec3(1.0, 0.52, 0.22) * glow, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const RINGS_VERTEX = /* glsl */ `
varying vec2 vRing;
varying vec3 vAt;
varying vec3 vCentre;
varying vec3 vFlat;
uniform float uR;
void main() {
  vRing = position.xy / uR;
  vec4 at = modelMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  vCentre = modelMatrix[3].xyz;
  vFlat = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
  gl_Position = projectionMatrix * viewMatrix * at;
}`;

/** Ice and dust in the planet's own warm light, with the planet's shadow lying across the far side. */
const RINGS_FRAGMENT = /* glsl */ `
varying vec2 vRing;
varying vec3 vAt;
varying vec3 vCentre;
varying vec3 vFlat;
uniform vec3 uSun;
uniform float uR;
${RINGS_GLSL}
void main() {
  float r = length(vRing);
  float a = ringAt(r, fwidth(r));
  vec3 v = normalize(cameraPosition - vAt);
  /* Lit from the side you see, or shining through from behind: ice lets most of it pass. */
  float same = smoothstep(-0.05, 0.05, dot(vFlat, uSun) * dot(vFlat, v));
  float light = mix(1.0 - 0.25 * a, 1.0, same);
  /* Behind the planet, seen from the sun. */
  vec3 d = (vAt - vCentre) / uR;
  float along = dot(d, uSun);
  float off = length(d - along * uSun);
  light *= mix(1.0, smoothstep(0.96, 1.03, off), step(along, 0.0));
  float tone = ringGrain(r * 17.0 + 3.0);
  vec3 col = mix(vec3(0.46, 0.23, 0.095), vec3(0.95, 0.60, 0.29), 0.25 + 0.55 * tone + 0.3 * smoothstep(1.5, 1.8, r));
  col = mix(col, vec3(0.62, 0.45, 0.30), smoothstep(1.98, 2.06, r) * 0.6);
  gl_FragColor = vec4(col * (light * 0.88 + 0.012), clamp(a, 0.0, 0.96));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Saturn's rings: one flat sheet, turned a little toward you and leaning, so they stand wide open. */
function saturnRings(R: number): THREE.Mesh {
  const rings = new THREE.Mesh(
    new THREE.RingGeometry(R * RING_REACH[0], R * RING_REACH[1], 256, 1),
    new THREE.ShaderMaterial({
      vertexShader: RINGS_VERTEX,
      fragmentShader: RINGS_FRAGMENT,
      uniforms: { uSun: { value: PLANET_SUN }, uR: { value: R } },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const toYou = JUPITER_DIR.clone().negate();
  const side = new THREE.Vector3(0, 1, 0).cross(toYou).normalize();
  const flat = new THREE.Vector3(0, 1, 0).addScaledVector(toYou, 0.36).addScaledVector(side, 0.34);
  rings.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), flat.normalize());
  // Drawn after the planet's glow, so the near side lies over it.
  rings.renderOrder = 1;
  return rings;
}

/**
 * The planet in the distance: Jupiter, Saturn with its rings, or none. Its clouds stay blank until
 * `paintPlanet` has painted them. `size`: against its usual one.
 */
export function planet(kind: 'jupiter' | 'saturn' | 'none' = 'jupiter', size = 1): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'none') return g;
  const saturn = kind === 'saturn';
  const R = size * (saturn ? JUPITER_RADIUS * 0.8 : JUPITER_RADIUS);
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(R, 128, 64),
    new THREE.ShaderMaterial({
      vertexShader: BODY_VERTEX,
      fragmentShader: BODY_FRAGMENT,
      uniforms: {
        uClouds: { value: null },
        uSun: { value: PLANET_SUN },
        uTime: { value: 0 },
        uFlat: { value: new THREE.Vector3(0, 1, 0) },
        uR: { value: R },
      },
      defines: saturn ? { RINGED: 1 } : {},
    }),
  );
  body.name = 'body';
  body.userData.saturn = saturn;
  body.rotation.z = 0.2;
  g.add(body);
  g.position.copy(JUPITER_DIR).multiplyScalar(JUPITER_DISTANCE);

  // The air round it: one flat card facing you. The planet rides with the camera, so it never turns.
  const air = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * R * AIR_REACH, 2 * R * AIR_REACH),
    new THREE.ShaderMaterial({
      vertexShader: BODY_VERTEX,
      fragmentShader: AIR_FRAGMENT,
      uniforms: {
        uSun: { value: PLANET_SUN },
        uCentre: { value: g.position },
        // Seen from this near, a ball's outline sits a little outside its true radius.
        uEdge: { value: 1 / Math.sqrt(1 - (R / JUPITER_DISTANCE) ** 2) },
        uReach: { value: AIR_REACH },
        uRing: { value: 0 },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  air.name = 'air';
  air.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), JUPITER_DIR.clone().negate());
  g.add(air);

  if (saturn) {
    const rings = saturnRings(R);
    rings.name = 'rings';
    // Its bands run level with its rings.
    body.quaternion
      .copy(rings.quaternion)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
    body.material.uniforms.uFlat.value.set(0, 0, 1).applyQuaternion(rings.quaternion);
    g.add(rings);
  }
  return g;
}

function bodyOf(g: THREE.Group) {
  return g.getObjectByName('body') as
    | THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>
    | undefined;
}

/** Paints the planet's clouds, once, into a picture that lives as long as its material. */
export function paintPlanet(g: THREE.Group, renderer: THREE.WebGLRenderer) {
  const body = bodyOf(g);
  if (!body) return;
  const picture = new THREE.WebGLRenderTarget(CLOUDS_WIDTH, CLOUDS_WIDTH / 2, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping,
    anisotropy: 4,
  });
  const pass = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      vertexShader: PASS_VERTEX,
      fragmentShader: CLOUDS_FRAGMENT,
      uniforms: { uSaturn: { value: body.userData.saturn ? 1 : 0 } },
      depthTest: false,
      depthWrite: false,
    }),
  );
  pass.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(pass);
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(picture);
  renderer.render(scene, new THREE.Camera());
  renderer.setRenderTarget(before);
  pass.geometry.dispose();
  pass.material.dispose();
  body.material.uniforms.uClouds.value = picture.texture;
  body.material.addEventListener('dispose', () => picture.dispose());
}

/** The planet at a time: its clouds drift along their winds and it turns, very slowly. */
export function turnPlanet(g: THREE.Group, t: number) {
  const body = bodyOf(g);
  if (body) body.material.uniforms.uTime.value = t;
}
