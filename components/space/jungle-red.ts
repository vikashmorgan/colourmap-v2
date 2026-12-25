/**
 * The red (docs/specs/drive-space.md, "The jungle side"): the lake it stands in, the glass it runs
 * through, the channels it falls down, and the pale gas it gives off. One set of numbers colours all
 * of it: an old oxblood, lit from inside where it moves, so it sits in the green as a wine stain on
 * a map does. Asked 2026-12-24: "the red liquid through the tubes, and red lakes in the middle of
 * the green".
 */

import * as THREE from 'three';
import { jungleLand, LAND_R, shoreAt, TEMPLE, TEMPLE_YAW } from '@/lib/art/jungle-land';
import { MARS_GROUND } from '@/lib/art/space';
import { inMist, MIST, MIST_GLSL, SHADE_GLSL } from './jungle-air';
import { FOAM_GLSL } from './jungle-river';

const TAU = Math.PI * 2;
const num = (v: number) => v.toFixed(3);

/** Deep, body and lit red (linear). */
export const RED_GLSL = `
  const vec3 R_DEEP = vec3(0.040, 0.0035, 0.0030);
  const vec3 R_BODY = vec3(0.300, 0.0235, 0.0120);
  const vec3 R_HOT = vec3(0.960, 0.200, 0.055);
  // A slow beat goes out from the heart in the lake, through everything the red runs in.
  float beatAt(float far){ float u = fract(uAirT * 0.15 - far / 760.0); return exp(-u * 4.5) + smoothstep(0.95, 1.0, u); }
  vec3 shown(vec3 c){ c = max(c, 0.0); return pow(c / (0.9 + c * 0.45), vec3(1.0 / 2.2)); }`;

/** The lake and its river. */
export function redLake(): THREE.Mesh {
  const [pos, own, index]: number[][] = [[], [], []];
  const rings: number[] = [0];
  while (rings[rings.length - 1] < LAND_R * 0.6) {
    const d = rings[rings.length - 1];
    rings.push(d + (d < 620 ? 11 : 14 + (d - 620) * 0.03));
  }
  const round = 260;
  rings.forEach((d, j) => {
    for (let i = 0; i < round; i++) {
      const a = (i / round) * TAU;
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      pos.push(x, 0, z);
      own.push(shoreAt(x, z));
    }
  });
  rings.forEach((_, j) => {
    if (!j) return;
    for (let i = 0; i < round; i++) {
      const n = (i + 1) % round;
      const four = [j * round + i, j * round + n, (j - 1) * round + i, (j - 1) * round + n];
      if (Math.min(...four.map((k) => own[k])) > 24) continue;
      index.push(four[0], four[2], four[1], four[1], four[2], four[3]);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aShore', new THREE.Float32BufferAttribute(own, 1));
  g.setIndex(index);
  const [c, s] = [Math.cos(TEMPLE_YAW), Math.sin(TEMPLE_YAW)];
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...MIST },
    vertexShader: `attribute float aShore; varying float vShore; varying vec3 vP;
      void main(){ vShore = aShore; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying float vShore; varying vec3 vP; ${MIST_GLSL}${SHADE_GLSL}${RED_GLSL}${FOAM_GLSL}
      float swell(vec2 p){ return airNoise(p * 0.085 + uAirT * vec2(0.16, 0.10)) + 0.42 * airNoise(p * 0.25 - uAirT * vec2(0.17, 0.26)) + 0.14 * airNoise(p * 0.8 + uAirT * vec2(0.4, -0.3)); }
      // What stands round the lake, as it lies mirrored: the trees, and the clock temple.
      vec3 mirrored(vec3 from, vec3 up){
        vec3 seen = jungleSky(up);
        float a = atan(up.z, up.x);
        float roof = 0.095 + 0.05 * airNoise(vec2(a * 5.0, 2.0)) + 0.035 * airNoise(vec2(a * 34.0, 5.0));
        float e = up.y / max(length(up.xz), 1e-3);
        seen = mix(seen, mix(vec3(0.16, 0.18, 0.10), vec3(0.35, 0.35, 0.21), smoothstep(0.0, 1.0, e / roof)), smoothstep(roof + 0.012, roof - 0.012, e) * 0.88);
        vec3 n = vec3(${num(s)}, 0.0, ${num(c)}); vec3 side = vec3(${num(c)}, 0.0, ${num(-s)});
        vec3 at = vec3(${num(TEMPLE.x)}, 0.0, ${num(TEMPLE.z)}) + n * 40.0;
        float down = dot(up, n);
        if (down < -0.01) {
          float t = dot(at - from, n) / down; vec3 h = from + up * t - at;
          float x = abs(dot(h, side)); float y = h.y - ${num(TEMPLE.y)};
          float step1 = floor(max(y, 0.0) / 28.0);
          float wide = 186.0 - step1 * 18.5;
          float on = smoothstep(wide + 3.0, wide - 3.0, x) * smoothstep(34.0 + step1 * 2.0 - 3.0, 37.0 + step1 * 2.0, x) * step(y, 176.0) * step(0.0, t);
          float lit = dot(h, side) < 0.0 ? 0.8 : 1.0;
          // The levels under it, wider and wider, and the river down their middle.
          float under = smoothstep(-2.0, 2.0, -y) * smoothstep(-290.0, -270.0, y) * smoothstep(3.0, -3.0, x - 225.0 + y * 0.28) * step(0.0, t);
          float lvl = fract(-y / 44.0);
          seen = mix(seen, mix(vec3(0.30, 0.25, 0.17), vec3(0.62, 0.50, 0.33), lvl), under * 0.85);
          seen = mix(seen, vec3(0.42, 0.68, 0.62), under * smoothstep(23.0, 19.0, x) * 0.9);
          seen = mix(seen, mix(vec3(0.33, 0.27, 0.19), vec3(0.72, 0.58, 0.39), lit * (0.5 + 0.5 * fract(y / 28.0))), on * 0.9);
          float r = length(vec2(x, y - 128.0));
          float ring = max(smoothstep(4.0, 1.5, abs(r - 88.0)), max(smoothstep(3.0, 1.0, abs(r - 62.0)), smoothstep(3.0, 1.0, abs(r - 36.0))));
          seen = mix(seen, vec3(0.86, 0.60, 0.30), ring * 0.8 * step(0.0, t));
        }
        return seen;
      }
      void main(){
        vec2 p = vP.xz; vec3 eye = vP - cameraPosition; float far = length(eye); vec3 v = eye / far;
        float e = 0.9 + far * 0.004; float h = swell(p);
        vec2 slope = vec2(swell(p + vec2(e, 0.0)) - h, swell(p + vec2(0.0, e)) - h) / e;
        vec3 n = normalize(vec3(-slope.x * 0.7, 1.0 + far * 0.0014, -slope.y * 0.7));
        float deep = smoothstep(-2.0, -46.0, vShore); float mid = length(p);
        // Long silks of brighter red, wound round the heart that stirs them.
        float a = atan(p.y, p.x); float wind = a * 1.6 + log(mid + 40.0) * 3.2 - uAirT * 0.035;
        float bend = airNoise(p * 0.009 + 3.0);
        float silk = airNoise(vec2(wind * 2.0 + bend * 3.0, mid * 0.012)) * 0.6 + airNoise(vec2(cos(wind) * 5.0 + bend * 6.0, sin(wind) * 5.0 + mid * 0.03)) * 0.4;
        float beat = beatAt(mid);
        float heat = 0.18 + 0.75 * smoothstep(0.42, 0.82, silk) * (0.55 + 0.45 * exp(-mid / 260.0)) + 0.34 * exp(-mid / 85.0) + 0.16 * beat * exp(-mid / 420.0);
        vec3 c = mix(R_DEEP, R_BODY, smoothstep(0.08, 0.62, heat)); c = mix(c, R_HOT, 0.62 * smoothstep(0.62, 1.25, heat));
        // The river comes in at the foot of the great stair: blue-green, marbling the red thread by
        // thread, with its foam afloat on it.
        vec2 fold = p * vec2(0.040, 0.026) + vec2(0.0, -uAirT * 0.05); fold += 1.5 * vec2(airNoise(fold * 0.8 + 5.0), airNoise(fold * 0.8 + 31.0));
        float vein = airNoise(fold * 1.6) * 0.65 + airNoise(fold * 4.3 + 11.0) * 0.35;
        float au = length((p - vec2(0.0, -336.0)) * vec2(0.85, 1.0)) / 118.0 + 1.5 * (vein - 0.5);
        float fresh = smoothstep(0.66, 0.46, au);
        c = mix(c, mix(vec3(0.010, 0.085, 0.095), vec3(0.075, 0.300, 0.270), smoothstep(0.30, 0.62, vein)), fresh * 0.95);
        float froth = smoothstep(0.70, 0.90, foamLace(p * 0.6 - vec2(0.0, uAirT * 0.8)) + 0.34 * smoothstep(0.42, -0.25, au) - 0.06) * smoothstep(0.62, 0.30, au);
        c = mix(c, vec3(0.80, 0.93, 0.86), froth * 0.6);
        // Thin over the shore, where the mud shows through it.
        c = mix(vec3(0.21, 0.050, 0.026), c, deep);
        float open = mix(0.55, 1.0, sunAt(vP, vec3(0.0, 1.0, 0.0)));
        c = shown(c) * mix(1.0, open, 0.6);
        vec3 up = reflect(v, n); up.y = abs(up.y) + 0.004;
        float fres = 0.035 + 0.965 * pow(1.0 - max(dot(-v, n), 0.0), 5.0);
        vec3 seen = mirrored(vP - vec3(0.0, ${num(MARS_GROUND)}, 0.0), normalize(up));
        // What it mirrors is stained by it.
        c = mix(c, seen * vec3(1.0, 0.80, 0.70), clamp(fres * 0.92, 0.0, 0.74) * (1.0 - 0.6 * fresh));
        c += vec3(1.0, 0.78, 0.46) * min(pow(max(dot(normalize(up), uSun), 0.0), 260.0) * 1.6, 0.9) * open;
        float s = vShore + 3.0 * (airNoise(p * 0.12) - 0.5) + 1.2 * sin(uAirT * 0.6 + airNoise(p * 0.03) * 12.0);
        // A pale salt line, broken, where it laps the bank.
        c = mix(c, vec3(0.83, 0.57, 0.42), 0.55 * smoothstep(2.4, 0.4, abs(s + 1.0)) * smoothstep(0.32, 0.62, airNoise(p * 0.35)));
        gl_FragColor = vec4(jungleAir(c, vP), 1.0);
      }`,
    fog: false,
    toneMapped: false,
  });
  const m = new THREE.Mesh(g, mat);
  m.userData.redLake = true;
  return m;
}

/** A glass tube along points, its aRun.x the metres along it (from `from`), for glassSkin. */
export function tubeGeometry(pts: THREE.Vector3[], r: number, from = 0) {
  const line = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const l = line.getLength();
  const g = new THREE.TubeGeometry(line, Math.max(8, Math.round(l / 7)), r, 14, false);
  const uv = g.attributes.uv;
  const run = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) run.set([from + uv.getX(i) * l, uv.getY(i)], i * 2);
  g.setAttribute('aRun', new THREE.BufferAttribute(run, 2));
  for (const k of ['uv']) g.deleteAttribute(k);
  return { g, line, l };
}

/** Glass with the red in it: long slugs of it going by with bubbles, or (tank) a level that breathes. */
export function redGlass(tank = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...MIST },
    vertexShader: `attribute vec2 aRun; varying vec3 vP; varying vec3 vN; varying vec2 vRun;
      void main(){ vRun = aRun; vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 w = modelMatrix * p; vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec2 vRun; ${MIST_GLSL}${SHADE_GLSL}${RED_GLSL}
      void main(){
        vec3 v = normalize(cameraPosition - vP); vec3 n = normalize(vN); float f = abs(dot(n, v)); float t = uAirT; float x = vRun.x; float far = distance(cameraPosition, vP);
        ${
          tank
            ? `float full = 0.64 + 0.16 * sin(t * 0.7 + floor(vRun.y) * 2.1); float h = x + 0.01 * sin(fract(vRun.y) * 25.0 + t * 2.0);
        float wet = smoothstep(full + 0.008, full - 0.008, h); float top = smoothstep(0.03, 0.0, abs(h - full)); float beat = 0.4 * beatAt(floor(vRun.y) * 90.0); float grid = 0.1; float run = -t * 0.05; float across = fract(vRun.y) * 8.0;`
            : `float wander = airNoise(vec2(x * 0.02 - t * 0.5, 3.0)) * 12.0; float slug = fract((x + wander) / 210.0 - t * 0.105);
        float wet = smoothstep(0.0, 0.012, slug) * smoothstep(0.875, 0.86, slug); float top = smoothstep(0.025, 0.0, abs(slug - 0.867)); float beat = pow(slug / 0.87, 3.0) * wet; float grid = 5.0; float run = -t * 1.05; float across = vRun.y * 8.0;`
        }
        vec2 g = vec2(x / grid + run, across); vec2 i = floor(g); vec2 o = fract(g) - 0.5; float rnd = airHash(i + 5.0); o += (vec2(airHash(i), airHash(i + 2.0)) - 0.5) * 0.5;
        float bub = step(0.66, rnd) * smoothstep(0.24 * rnd, 0.1 * rnd, length(o)) * smoothstep(900.0, 200.0, far);
        float swirl = airNoise(vec2(x / grid * 0.45 - t * 0.8, across * 0.6));
        vec3 c = mix(R_DEEP * 1.6, R_BODY * 1.35, smoothstep(0.1, 0.75, f + 0.35 * (swirl - 0.5)));
        c = mix(c, R_HOT, clamp(0.75 * beat * f * f + 0.45 * bub + 0.18 * smoothstep(0.55, 0.9, swirl) * f, 0.0, 1.0));
        c = mix(vec3(0.115, 0.085, 0.050), c, wet) + R_HOT * top * 0.5 * f;
        vec3 r = reflect(-v, n); vec3 sky = jungleSky(normalize(vec3(r.x, abs(r.y) + 0.02, r.z))); float rim = pow(1.0 - f, 3.0);
        c *= mix(1.0, 0.35, smoothstep(0.6, 0.16, f)); float lit = 0.35 + 0.65 * sunAt(vP, n);
        c = c * 0.9 + sky * sky * (0.03 + 0.55 * rim) * lit + vec3(1.0, 0.85, 0.62) * smoothstep(0.92, 0.985, dot(r, uSun)) * 0.8 * lit;
        c += vec3(0.8, 0.72, 0.55) * smoothstep(0.86, 0.97, dot(n, normalize(v + vec3(0.0, 0.9, 0.0)))) * 0.16;
        gl_FragColor = vec4(jungleAir(shown(c * 1.15), vP), mix(0.38 + 0.5 * rim, 0.97, wet));
      }`,
    transparent: true,
    toneMapped: false,
    fog: false,
  });
}

/** Clear old glass for the lifts: you see the wagon through it, and light runs along it. */
export function clearGlass(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...MIST },
    vertexShader: `attribute vec2 aRun; varying vec2 vRun; varying vec3 vP; varying vec3 vN;
      void main(){ vRun = aRun; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vRun; varying vec3 vP; varying vec3 vN; ${MIST_GLSL}
      void main(){
        vec3 v = normalize(cameraPosition - vP); float f = abs(dot(normalize(vN), v)); float rim = pow(1.0 - f, 2.2);
        float b = caveBreath(vP); float line = smoothstep(0.06, 0.0, abs(fract(vRun.y * 4.0) - 0.5));
        float go = pow(fract(vRun.x / 150.0 - uAirT * 0.22), 7.0);
        vec3 c = mix(vec3(0.42, 0.40, 0.28), vec3(0.95, 0.78, 0.50), rim) * (0.35 + 0.5 * b) + vec3(1.0, 0.45, 0.13) * line * (0.35 + 1.3 * go);
        gl_FragColor = vec4(jungleAir(c, vP), clamp(0.07 + 0.55 * rim + 0.75 * line * (0.4 + go), 0.0, 0.9));
      }`,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
}

/** The red running down stone: in a sheet over each step, pooled on its tread. aRun: across, along. */
export function fallSkin(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...MIST },
    vertexShader: `attribute vec2 aRun; attribute float aSide; varying vec2 vRun; varying vec3 vP; varying vec3 vN; varying float vSide;
      void main(){ vRun = aRun; vSide = aSide; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vRun; varying vec3 vP; varying vec3 vN; varying float vSide; ${MIST_GLSL}${SHADE_GLSL}${RED_GLSL}
      void main(){
        vec3 v = normalize(cameraPosition - vP); vec3 n = normalize(vN); float falls = 1.0 - smoothstep(0.3, 0.8, abs(n.y)); n *= dot(n, v) < 0.0 ? -1.0 : 1.0;
        float run = vRun.y - uAirT * mix(7.0, 17.0, falls);
        float silk = airNoise(vec2(vRun.x * 1.1 + 0.5 * airNoise(vec2(run * 0.05, 1.0)), run * mix(0.12, 0.055, falls))) * 0.6 + airNoise(vec2(vRun.x * 3.4, run * 0.16)) * 0.4;
        float beat = beatAt(vRun.y);
        vec3 c = mix(R_DEEP, R_BODY, smoothstep(0.15, 0.6, silk)); c = mix(c, R_HOT, clamp(smoothstep(0.52, 0.95, silk) * (0.4 + 0.45 * falls) + 0.25 * beat * silk, 0.0, 1.0));
        vec3 r = reflect(-v, n); r.y = abs(r.y); vec3 sky = jungleSky(normalize(r));
        float fres = 0.03 + 0.35 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        c = shown(c * 1.2); c = mix(c, sky, fres) + vec3(1.0, 0.8, 0.5) * pow(max(dot(normalize(r), uSun), 0.0), 120.0) * 0.5;
        // Torn at its edges, and into threads the farther it has to fall.
        float rag = min(vSide, 1.0 - vSide) - 0.13 * airNoise(vec2(run * 0.045, vSide * 3.0)) * falls; float open = smoothstep(0.0, 0.07, rag);
        c += R_HOT * falls * (0.20 + 0.45 * beat) * smoothstep(0.35, 0.8, silk);
        gl_FragColor = vec4(jungleAir(c * (0.62 + 0.38 * sunAt(vP, n)), vP), open * mix(1.0, 0.55 + 0.6 * silk, falls));
      }`,
    side: THREE.DoubleSide,
    transparent: true,
    toneMapped: false,
    fog: false,
  });
}

export interface Vent {
  at: THREE.Vector3;
  /** How wide the gas comes out (m) and how high it climbs. */
  r: number;
  up: number;
  n: number;
  /** 0: pale gas; 1: rose, off the red. */
  rose: number;
}
/** Gas and mist: soft puffs that rise, lean with the wind and thin away. One drawing. */
export function vapour(vents: Vent[]): THREE.Mesh {
  const list = vents.flatMap((v, k) =>
    Array.from({ length: v.n }, (_, i) => ({ v, u: i / v.n, k: k + i * 0.37 })),
  );
  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.instanceCount = list.length;
  const at = new Float32Array(list.flatMap(({ v }) => [v.at.x, v.at.y, v.at.z, v.r]));
  const how = new Float32Array(list.flatMap(({ v, u, k }) => [v.up, u, k, v.rose]));
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  g.setAttribute('aHow', new THREE.InstancedBufferAttribute(how, 4));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...MIST },
      vertexShader: `attribute vec4 aAt; attribute vec4 aHow; uniform float uAirT; varying vec2 vU; varying float vA; varying vec3 vP; varying vec2 vK;
        void main(){ vU = position.xy * 2.0; float u = fract(aHow.y + uAirT * 5.5 / aHow.x); vK = vec2(aHow.z, aHow.w);
          vec3 c = aAt.xyz + vec3(0.42 * u * u, u, -0.12 * u * u) * aHow.x + aAt.w * 0.8 * u * vec3(sin(aHow.z * 9.0 + u * 4.0), 0.0, cos(aHow.z * 7.0 + u * 3.0));
          float size = aAt.w * (1.6 + 5.2 * u); vA = smoothstep(0.0, 0.1, u) * pow(1.0 - u, 1.4);
          vec4 w = modelMatrix * vec4(c, 1.0); vP = w.xyz; vec4 q = viewMatrix * w; q.xy += position.xy * size; gl_Position = projectionMatrix * q; }`,
      fragmentShader: `varying vec2 vU; varying float vA; varying vec3 vP; varying vec2 vK; ${MIST_GLSL}
        void main(){ float r = length(vU); if (r > 1.0) discard;
          float n = airNoise(vU * 1.9 + vK.x * 13.0 + uAirT * 0.12) * 0.6 + airNoise(vU * 4.7 - vK.x * 5.0) * 0.4;
          float a = smoothstep(1.0, 0.15, r + 0.75 * (n - 0.5)) * vA * 0.42;
          vec3 toSun = normalize(cameraPosition - vP); float glow = pow(max(dot(-toSun, uSun), 0.0), 3.0);
          float lit = 0.5 - 0.35 * vU.x + 0.3 * vU.y;
          vec3 c = mix(vec3(0.60, 0.61, 0.47), vec3(0.95, 0.88, 0.68), clamp(lit * n * 1.5 + 0.6 * glow, 0.0, 1.0));
          c = mix(c, c * vec3(1.02, 0.66, 0.52), vK.y);
          gl_FragColor = vec4(mix(c, jungleSky(-toSun), 0.6 * mistOver(vP)), a); }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 5;
  m.userData.vents = vents.length;
  return m;
}

/** The ground under a point of the valley, never lower than the lake. */
export const groundAt = (x: number, z: number) => Math.max(0, jungleLand(x, z));
/** Every lit thing made for the valley uses this once: a plain glow. */
export const glowSkin = (c: THREE.ColorRepresentation, k = 1) =>
  inMist(
    new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false }),
    { key: 'glow' },
  );

/** A sheet of the red falling from a lip: out along `way` at first, then straight down to `foot`. */
export function cascade(
  at: [number, number, number],
  way: number,
  w: number,
  foot: number,
  from = 0,
): THREE.BufferGeometry {
  const [ox, oz] = [Math.cos(way), Math.sin(way)];
  const high = at[1] - foot;
  const throwOut = 4 + 1.1 * Math.sqrt(high);
  const pts: [number, number][] = [
    [-26, 0],
    [-8, 0.2],
    [0, 0],
  ];
  const n = Math.max(6, Math.round(high / 16));
  for (let i = 1; i <= n; i++) pts.push([throwOut * Math.sqrt(i / n), -high * (i / n)]);
  const [pos, run, edge, index]: number[][] = [[], [], [], []];
  const across = 6;
  let d = from;
  pts.forEach(([o, y], i) => {
    if (i) d += Math.hypot(o - pts[i - 1][0], y - pts[i - 1][1]);
    const fall = Math.max(0, -y / high);
    for (let k = 0; k <= across; k++) {
      const u = k / across - 0.5;
      // It bellies out in the middle and spreads as it goes.
      const half = w * (1 + 0.5 * fall);
      const belly = o + 3 * fall * (1 - 4 * u * u);
      pos.push(
        at[0] + ox * belly - oz * u * 2 * half,
        at[1] + y,
        at[2] + oz * belly + ox * u * 2 * half,
      );
      run.push(k * (w / 6), d);
      edge.push(k / across);
      if (i && k < across) {
        const b = i * (across + 1) + k;
        index.push(b, b + 1, b - across - 1, b + 1, b - across, b - across - 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aRun', new THREE.Float32BufferAttribute(run, 2));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(edge, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
