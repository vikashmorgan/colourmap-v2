/**
 * The magnetic sand (docs/specs/drive-camp-race.md): a stretch of the desert with iron in it. It lies in
 * low swells until somebody rides in. Then it rises beside him in a few soft shapes with open sand
 * between them, leans after him, draws the lines of his field on the floor, and lies down again. It is
 * sand and nothing but sand: the desert's own colours, in the desert's own light.
 */

import * as THREE from 'three';
import { FAR, NEAR } from '@/components/ride/ground';
import { inAir } from '@/components/space/mars-air';
import { SAND, SAND_GLSL } from '@/components/space/mars-dunes';
import { type CampLand, FIELD } from '@/lib/art/camp-land';
import { onLine, SANDS } from '@/lib/art/camp-race';
import { WAKE_GLSL, type Wake } from './glow';

/** How far apart two peaks are, how high the tallest are, and the bank they stand on (m). */
const APART = 9.5;
const TALL = 4.6;
const BANK = 1.1;

interface Lie {
  floor(x: number, z: number): number;
  sinks(x: number, z: number): number;
}

/** A sheet that lies where the sand was dug out for it, and runs in under the sand at its edges. */
function sheet(land: CampLand, { floor, sinks }: Lie, cell: number): THREE.BufferGeometry {
  const long = SANDS.to - SANDS.from;
  const rows = Math.ceil(long / cell);
  const wide = Math.ceil((FIELD.half * 2) / cell);
  const pos: number[] = [];
  const own: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const s = SANDS.from + (j / rows) * long;
    const { at, yaw } = onLine(s);
    for (let i = 0; i <= wide; i++) {
      const off = ((i / wide) * 2 - 1) * FIELD.half;
      const [x, z] = [at[0] + Math.cos(yaw) * off, at[1] - Math.sin(yaw) * off];
      const edge = Math.min(FIELD.half - Math.abs(off), s - SANDS.from, SANDS.to - s);
      const in1 = THREE.MathUtils.smoothstep(edge, 0, 7);
      pos.push(x, floor(x, z) + land.sunk(x, z) - 0.35 * (1 - in1), z);
      own.push(s, off, yaw, in1);
      if (j && i) {
        const k = j * (wide + 1) + i;
        index.push(k - 1, k, k - wide - 2, k - wide - 2, k, k - wide - 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  for (let i = 1; i < pos.length; i += 3) g.attributes.normal.array[i] = 1;
  g.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 4));
  // Far off the dunes lie down, and this with them.
  const deep = Array.from({ length: pos.length / 3 }, (_, i) => sinks(pos[i * 3], pos[i * 3 + 2]));
  g.setAttribute('aDeep', new THREE.Float32BufferAttribute(deep, 1));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}

const f = (n: number) => n.toFixed(4);
const SHAPE = `
  // Where it may stand up: in two banks beside the way, never on it.
  float bank(float off){ float a = abs(off); return smoothstep(7.0, 15.0, a) * (1.0 - smoothstep(20.0, 32.0, a)); }
  // How strongly it is pulled: everybody is a magnet.
  float pulled(vec2 w, vec4 o){
    float a = 0.13 + 0.03 * sin(o.x * 0.11 + uT * 0.5);
    for (int i = 0; i < ${5}; i++) { vec2 d = w - uRide[i].xy; float l = dot(d, d); a += (i == 0 ? 0.95 : 0.5) * (0.2 + 0.8 * uRide[i].w) * exp(-l / 620.0); }
    float back = uYou.x - o.x; a += smoothstep(-6.0, 10.0, back) * exp(-max(back, 0.0) / 50.0) * (0.24 + 0.07 * sin(back * 0.5 - uT * 7.0));
    return min(a, 1.25) * o.w; }
  // Where you ride, and where you look from, it parts.
  float parted(vec2 w, vec2 eye){ float k = smoothstep(16.0, 90.0, dot(w - eye, w - eye));
    for (int i = 0; i < 5; i++) { vec2 d = w - uRide[i].xy; k *= smoothstep(5.0, 48.0, dot(d, d)); } return k; }
  // A field of points, six round each, pushed about so that no two rows are alike: height and slope.
  vec3 figure(vec2 q){ const float K = ${f((Math.PI * 2) / APART)}; vec3 r = vec3(0.0); float a;
    vec2 p = q + vec2(1.7 * sin(q.y * 0.24 + 1.3 * sin(q.x * 0.08)), 1.7 * sin(q.x * 0.21 + 1.7 * sin(q.y * 0.10)));
    a = K * p.x; r += vec3(cos(a), -K * sin(a), 0.0);
    a = K * (0.5 * p.x + 0.8660 * p.y); r += vec3(cos(a), -K * sin(a) * vec2(0.5, 0.8660));
    a = K * (0.5 * p.x - 0.8660 * p.y); r += vec3(cos(a), -K * sin(a) * vec2(0.5, -0.8660));
    return r / 3.0; }
  vec2 spike(float k){ float u = clamp((k - 0.02) / 0.98, 0.0, 1.0); return vec2(u * u * (2.0 - u), u * (4.08 - 3.06 * u)); }
  float tall(float pull, vec2 o){ float own = 0.6 + 0.4 * sin(o.x * 0.16 + 2.0 * sin(o.y * 0.13));
    return ${f(TALL)} * own * pull * (0.35 + 0.65 * pull) * (0.03 + 0.97 * bank(o.y)); }
`;
const PARS = `varying vec4 vOwn; varying vec3 vRise; ${WAKE_GLSL} ${SHAPE}`;

export function magneticSand(land: CampLand, lie: Lie, wake: Wake, fine: boolean): THREE.Mesh {
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, wake.all);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec4 aOwn; attribute float aDeep; ${PARS}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vOwn = aOwn; vec2 side = vec2(cos(aOwn.z), -sin(aOwn.z)); vec2 on = vec2(sin(aOwn.z), cos(aOwn.z));
        float pull = pulled(position.xz, aOwn); float open1 = parted(position.xz, cameraPosition.xz); pull *= open1;
        float up = tall(pull, aOwn.xy); float sp = spike(figure(aOwn.xy).x).x; float mound = ${f(BANK)} * pull * bank(aOwn.y);
        float dm = ${f(BANK)} * pull * (bank(aOwn.y + 0.5) - bank(aOwn.y - 0.5)); vRise = vec3(up, dm, pull);
        transformed.y += mound + up * sp;
        // The points lean in over the way, and after whoever pulls them.
        transformed.xz += (-side * sign(aOwn.y) * 0.42 + on * 0.16 * clamp((uYou.x - aOwn.x) / 14.0, -1.0, 1.0)) * up * sp * sp;
        transformed.y -= (aDeep + 1.5) * smoothstep(${f(NEAR)}, ${f(FAR - 30)}, distance(position.xz, uRide[0].xy));`,
      );
  };
  mat.customProgramCacheKey = () => 'magnetic-sand';
  inAir(mat, {
    uniforms: { uDunes: SAND.uDunes },
    ownSand: true,
    flat: true,
    pars: `${PARS} ${SAND_GLSL}
      // The lines of a magnet's field, as iron shows them on paper: loops out of his nose, home to his back.
      float lines(vec2 w){ vec2 d = w - uRide[0].xy; vec2 on = vec2(sin(uRide[0].z), cos(uRide[0].z)); float y = dot(d, vec2(on.y, -on.x)); float l = dot(d, d) + 2.0;
        return smoothstep(0.8, 3.5, abs(y)) * sin(8.0 * log(l * sqrt(l) / (y * y + 0.6))); }`,
    colour: `
      vec2 gp = vAirP.xz; float far = length(vAirP - cameraPosition); vec3 fig = figure(vOwn.xy); vec2 sp = spike(fig.x);
      float stands = smoothstep(0.15, 1.6, vRise.x);
      vec3 ground = marsSand(gp, far);
      // Loose sand slides off; what holds is iron: a little darker in the hollows, lighter along the crests.
      float grain = airNoise(gp * 9.0 + vAirP.y * 7.0); float vein = airNoise(vec2(atan(fig.y, fig.z) * 5.0, vAirP.y * 0.7) + floor(gp / 3.0));
      ground *= mix(1.0, 0.84 + 0.30 * smoothstep(0.0, 0.7, sp.x), stands) * (1.0 + 0.30 * stands * (vein - 0.5)) * (1.0 + 0.22 * (grain - 0.5) * smoothstep(60.0, 8.0, far));
      diffuseColor.rgb = ground * mix(vec3(1.0), vec3(0.42, 0.32, 0.29), uGloom);`,
    emissive: `
      vec2 sideW = vec2(cos(vOwn.z), -sin(vOwn.z)); vec2 onW = vec2(sin(vOwn.z), cos(vOwn.z));
      vec2 sl = vRise.x * sp.y * fig.yz + vec2(0.0, vRise.y); vec3 dune = marsDunes(gp, 1.0);
      vec2 slope = onW * sl.x + sideW * sl.y - dune.xz / dune.y * (1.0 - stands);
      float e = 0.06; float here1 = lines(gp); vec2 d0 = gp - uRide[0].xy;
      vec2 comb = vec2(lines(gp + vec2(e, 0.0)) - here1, lines(gp + vec2(0.0, e)) - here1) / e;
      comb /= max(1.0, length(comb) / 4.0);
      slope += comb * 0.34 * smoothstep(1.5, 9.0, dot(d0, d0)) * exp(-dot(d0, d0) / 1100.0) * (1.0 - 0.6 * stands) * vOwn.w * (0.3 + 0.7 * uRide[0].w);
      normal = normalize((viewMatrix * vec4(normalize(vec3(-slope.x, 1.0, -slope.y)), 0.0)).xyz);`,
  });
  const mesh = new THREE.Mesh(sheet(land, lie, fine ? 0.36 : 0.56), mat);
  mesh.receiveShadow = true;
  mesh.name = 'sands';
  return mesh;
}
