/**
 * The oasis on Mars (docs/specs/drive-space.md, "Mars: the golden oasis"): a lake of pale tropical
 * water round a deep blue hole, palms leaning over it, and flat golden domes on the sand and out on
 * legs over the shallows. Asked 2026-12-24: "golden domes and the water is like turquoise and deep,
 * like a blue hole". The plan is lib/art/mars-oasis.ts; everything here is built round its middle.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import {
  BLUE_HOLE,
  clearOfDomes,
  DEPTH_SPAN,
  landAt,
  OASIS,
  OASIS_DOMES,
  OASIS_FLOOR_WIDE,
  OASIS_MAP,
  OASIS_PALMS,
  OASIS_TOWER_HIGH,
  OASIS_WATER,
  type OasisDome,
  oasisMap,
  type Palm,
  PIER,
  PIER_HIGH,
  SHORE_SPAN,
  shoreAt,
  shoreRadius,
} from '@/lib/art/mars-oasis';
import {
  bakeLight,
  copperSkin,
  Forge,
  GOLD,
  GOLD_SHINE,
  halos,
  rockShape,
  rockSkin,
  type Shade,
} from './copper';
import {
  bandDome,
  domeCluster,
  domeTower,
  eyeDome,
  porthole,
  portholeDome,
  stackDome,
  windowFloor,
} from './flat-domes';
import { AIR, AIR_GLSL, curtains, inAir } from './mars-air';
import { chance } from './mars-land';
import { splitDome } from './outposts';
import { later } from './slices';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const num = (v: number) => v.toFixed(2);

/** Reads the ground picture at a place given from the oasis's middle. */
const READ = `
  vec4 oasisAt(vec2 p){ return texture2D(uMap, p / ${num(OASIS.r * 2)} + 0.5); }
  float depthOf(vec2 p){ float q = oasisAt(p).r; return q * q * ${num(DEPTH_SPAN)}; }
  float shoreOf(vec4 m){ return (m.g - 0.5) * ${num(SHORE_SPAN * 2)}; }`;

function picture(): THREE.DataTexture {
  const map = new THREE.DataTexture(oasisMap(MARS_LIGHT), OASIS_MAP, OASIS_MAP, THREE.RGBAFormat);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/* ── The ground ───────────────────────────────────────────── */

/** Pale sand round the lake, wet at the waterline, green under the palms, fading into the desert. */
function ground(map: THREE.Texture): THREE.Mesh {
  const [rings, seg] = [64, 144];
  const v: number[] = [];
  const index: number[] = [];
  for (let k = 0; k <= rings; k++)
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU;
      // The rings follow the shore, closest together where the beach is.
      const shore = shoreRadius(a);
      const u = k / rings;
      const d =
        u < 0.45
          ? shore * 0.94 * (u / 0.45)
          : shore * 0.94 + (OASIS.r - shore * 0.94) * ((u - 0.45) / 0.55) ** 1.5;
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      v.push(x, landAt(x, z), z);
      if (k < rings && i < seg) {
        const c = k * (seg + 1) + i;
        index.push(c, c + 1, c + seg + 1, c + 1, c + seg + 2, c + seg + 1);
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mat = inAir(new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true }), {
    key: 'oasis-ground',
    flat: true,
    uniforms: { uMap: { value: map } },
    pars: `uniform sampler2D uMap; vec4 here; ${READ}`,
    colour: `
      vec2 gp = vAirP.xz - vec2(${num(OASIS.x)}, ${num(OASIS.z)});
      here = oasisAt(gp);
      float up = -shoreOf(here);
      float far = length(vAirP - cameraPosition);
      float big = airNoise(gp * 0.011 + 5.0) * 0.65 + airNoise(gp * 0.05) * 0.35;
      vec3 gold = mix(vec3(0.70, 0.40, 0.19), vec3(0.86, 0.58, 0.32), big);
      vec3 pale = vec3(0.97, 0.83, 0.60);
      vec3 sand = mix(pale, gold, smoothstep(6.0, 95.0, up + 40.0 * (big - 0.5)));
      float ripple = sin(gp.x * 0.42 + gp.y * 0.2 + airNoise(gp * 0.03) * 9.0);
      sand *= 1.0 + 0.09 * ripple * smoothstep(600.0, 80.0, far) * smoothstep(8.0, 40.0, up);
      sand *= 0.92 + 0.16 * mix(0.5, airNoise(gp * 1.1), smoothstep(240.0, 40.0, far));
      // Grass and moss, broken into tufts, never a flat green.
      float tuft = airNoise(gp * 0.09 + 20.0) * 0.6 + airNoise(gp * 0.34) * 0.4;
      float grass = smoothstep(0.34, 0.62, here.a * (0.45 + 0.95 * tuft)) * smoothstep(3.0, 10.0, up);
      vec3 blade = mix(vec3(0.10, 0.15, 0.035), vec3(0.30, 0.34, 0.09), airNoise(gp * 0.6) * 0.6 + big * 0.4);
      sand = mix(sand, blade, 0.88 * grass);
      // Wet sand, as far as the last wave reached.
      sand *= mix(vec3(1.0), vec3(0.62, 0.55, 0.47), smoothstep(5.0, 1.0, up + 2.0 * airNoise(gp * 0.12)));
      float edge = length(gp) + 130.0 * (airNoise(gp * 0.008 + 3.0) - 0.5);
      diffuseColor = vec4(sand, smoothstep(${num(OASIS.r - 65)}, ${num(OASIS.r - 230)}, edge));`,
    light: `
      reflectedLight.directDiffuse *= 1.0 - 0.85 * here.b;
      reflectedLight.indirectDiffuse *= 1.0 - 0.25 * here.b;`,
  });
  const m = new THREE.Mesh(geo, mat);
  // Before anything else see-through: it lies on the desert.
  m.renderOrder = -1;
  m.userData.oasisGround = true;
  return m;
}

/* ── The water ────────────────────────────────────────────── */

/**
 * The lake. The eye's ray bends into the water and is followed down until it meets the floor, so
 * the hole has real walls and sinks as you fly over it. The colour is how deep that floor lies:
 * almost clear over the sand, light tropical turquoise, then blue, then nearly black blue.
 */
function water(map: THREE.Texture): THREE.Mesh {
  const balls = OASIS_DOMES.map((d) => {
    const full = d.kind === 'great' || d.kind === 'split';
    return new THREE.Vector4(d.x, d.deck + (full ? 0 : -d.r * 0.3), d.z, d.r * 1.03);
  });
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR, uMap: { value: map }, uBalls: { value: balls } },
    vertexShader: `varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; uniform sampler2D uMap; uniform vec4 uBalls[${balls.length}];
      ${AIR_GLSL}${curtains(7)}
      ${READ}
      float swell(vec2 p){
        return airNoise(p * 0.10 + uAirT * vec2(0.22, 0.13)) * 1.0
          + airNoise(p * 0.27 - uAirT * vec2(0.20, 0.34)) * 0.45
          + airNoise(p * 0.80 + uAirT * vec2(0.5, -0.4)) * 0.16;
      }
      vec3 deepness(float d){
        vec3 c = mix(vec3(0.86, 0.74, 0.53), vec3(0.62, 0.68, 0.52), smoothstep(0.0, 2.4, d));
        c = mix(c, vec3(0.34, 0.54, 0.47), smoothstep(1.8, 6.5, d));
        c = mix(c, vec3(0.16, 0.39, 0.39), smoothstep(6.0, 17.0, d));
        c = mix(c, vec3(0.085, 0.265, 0.30), smoothstep(14.0, 36.0, d));
        c = mix(c, vec3(0.03, 0.18, 0.245), smoothstep(32.0, 80.0, d));
        return mix(c, vec3(0.012, 0.095, 0.155), smoothstep(75.0, 150.0, d));
      }
      void main(){
        vec2 p = vW.xz - vec2(${num(OASIS.x)}, ${num(OASIS.z)});
        vec4 m = oasisAt(p);
        float s = shoreOf(m);
        vec3 eye = vW - cameraPosition;
        float far = length(eye);
        vec3 v = eye / far;
        // Small waves, flattening out with distance so they never shimmer.
        float e = 0.8 + far * 0.004;
        float h = swell(p);
        vec2 slope = vec2(swell(p + vec2(e, 0.0)) - h, swell(p + vec2(0.0, e)) - h) / e;
        vec3 n = normalize(vec3(-slope.x, 1.0 + far * 0.0012, -slope.y));
        // Down through the water until the floor is met.
        vec3 r = refract(v, normalize(vec3(n.x * 0.5, n.y, n.z * 0.5)), 0.75);
        vec2 run = r.xz / max(-r.y, 0.2);
        float a = 0.0; float da = m.r * m.r * ${num(DEPTH_SPAN)};
        float d = da; vec2 floorAt = p;
        for (int i = 1; i <= 12; i++) {
          float k = float(i) / 12.0;
          float y = k * k * 134.0;
          float dy = depthOf(p + run * y);
          if (dy <= y) {
            float gapA = da - a; float gapB = y - dy;
            d = mix(a, y, gapA / max(gapA + gapB, 1e-3));
            floorAt = p + run * d;
            break;
          }
          a = y; da = dy; d = y; floorAt = p + run * y;
        }
        // Looking low, there is more water to look through than the floor is deep.
        float through = d * mix(1.0, 1.0 / max(-r.y, 0.4), 0.6);
        // (Part of it by the depth right under, so the hole's near lip is a soft edge, not a cut.)
        vec3 c = mix(deepness(through), deepness(m.r * m.r * ${num(DEPTH_SPAN)}), 0.42);
        float clear = exp(-d * 0.11);
        // The floor: weed and coral on the shelf, ledges down the hole's wall, light playing on it.
        float weed = smoothstep(0.54, 0.74, airNoise(floorAt * 0.035 + 8.0) * 0.6 + airNoise(floorAt * 0.13) * 0.4);
        c = mix(c, c * vec3(0.52, 0.74, 0.76), weed * smoothstep(2.5, 6.0, d) * smoothstep(26.0, 11.0, d));
        float ledge = airNoise(vec2(d * 0.22, atan(floorAt.y - ${num(BLUE_HOLE.z)}, floorAt.x + ${num(-BLUE_HOLE.x)}) * 5.0));
        c *= 1.0 + 0.5 * (ledge - 0.5) * smoothstep(12.0, 24.0, d) * smoothstep(100.0, 50.0, d);
        vec2 q = floorAt * 0.30 + (n.xz * 2.0);
        float net = abs(airNoise(q + uAirT * 0.16) - airNoise(q * 1.3 - uAirT * 0.13 + 4.0));
        c += vec3(0.13, 0.12, 0.07) * pow(1.0 - smoothstep(0.0, 0.2, net), 2.0) * clear * smoothstep(320.0, 60.0, far);
        // The domes' and palms' shade lies on it.
        c *= 1.0 - 0.34 * m.b;
        c = marsLit(c);
        // What it mirrors: the sky, and the golden domes round it.
        vec3 up = reflect(v, n); up.y = abs(up.y);
        vec3 seen = marsSky(up);
        if (uGreen * uNight > 0.01) seen += 1.5 * curtains(up, 0.5) * uGreen * uNight;
        vec3 from = vec3(p.x, 0.0, p.y);
        float best = 1e6;
        for (int i = 0; i < ${balls.length}; i++) {
          vec3 o = from - uBalls[i].xyz;
          float b = dot(o, up); float g = b * b - dot(o, o) + uBalls[i].w * uBalls[i].w;
          if (g <= 0.0) continue;
          float t = -b - sqrt(g);
          if (t < 1.0 || t > best) continue;
          best = t;
          vec3 bn = (o + up * t) / uBalls[i].w;
          float lit = max(dot(bn, uSun), 0.0);
          seen = marsLit(mix(vec3(0.34, 0.19, 0.07), vec3(1.0, 0.76, 0.36), 0.18 + 0.82 * lit));
        }
        float glance = 1.0 - max(dot(-v, n), 0.0);
        // A mirrored sky takes on some of the water's own blue, and stays warm in the desert's light.
        seen = mix(seen, c * 0.7 + marsLit(vec3(0.09, 0.10, 0.09)), best > 1e5 ? 0.3 : 0.1);
        c = mix(c, seen, (0.03 + 0.62 * pow(glance, 4.0)) * smoothstep(0.0, 6.0, s));
        float spark = pow(max(dot(up, uSun), 0.0), 340.0);
        c += mix(vec3(1.0, 0.86, 0.58), vec3(0.62, 0.68, 0.78), uMoon) * min(spark * 2.2, 1.0) * (1.0 - 0.7 * stormHere());
        // Thin foam where it meets the sand, coming and going.
        float wash = 1.6 + 1.4 * sin(uAirT * 0.7 + airNoise(p * 0.03) * 12.0);
        float foam = smoothstep(wash + 1.6, wash, abs(s - 1.5)) * smoothstep(0.35, 0.65, airNoise(p * 0.5 + uAirT * 0.12));
        c = mix(c, marsLit(vec3(0.98, 0.95, 0.87)), 0.75 * foam);
        // The dust lies over it nearly as over the land, so far off it belongs to the desert.
        gl_FragColor = vec4(mix(marsAir(c, vW), c, 0.15), 1.0);
      }`,
    fog: false,
    toneMapped: false,
  });
  const geo = new THREE.CircleGeometry(1, 128);
  const p = geo.attributes.position;
  for (let i = 1; i < p.count; i++) {
    const a = Math.atan2(p.getY(i), p.getX(i));
    // A little under the beach all round.
    const d = shoreRadius(-a) + 14;
    p.setXYZ(i, Math.cos(a) * d, 0, -Math.sin(a) * d);
  }
  return new THREE.Mesh(geo, mat);
}

/* ── The palms ────────────────────────────────────────────── */

const BARK = [0.3, 0.185, 0.1];
const LEAF = [0.126, 0.175, 0.081];
const YOUNG = [0.284, 0.3, 0.146];
const DRY = [0.42, 0.25, 0.09];

/** Triangles with their own colour and how far the wind moves each corner. */
class Leaves {
  private at: number[] = [];
  private colour: number[] = [];
  private sway: number[] = [];
  private up: number[] = [];

  tri(
    corners: [THREE.Vector3, THREE.Vector3, THREE.Vector3],
    colours: [number[], number[], number[]],
    sway: [number, number, number],
    up?: THREE.Vector3,
  ) {
    const n =
      up ??
      corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0])).normalize();
    corners.forEach((c, i) => {
      this.at.push(c.x, c.y, c.z);
      this.colour.push(...colours[i]);
      this.sway.push(sway[i]);
      this.up.push(n.x, n.y, n.z);
    });
  }

  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.up, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colour, 3));
    g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.sway, 1));
    return g;
  }
}

/**
 * A date palm one unit tall, leaning toward +x: a ringed trunk that curves up, and a full crown of
 * feathered fronds that rise, arch over and hang, every leaflet its own blade.
 */
export function palmShape(lean: number, seed: number, fine = true): THREE.BufferGeometry {
  const r = chance(seed);
  const l = new Leaves();
  const spine = (u: number) => V(lean * u ** 1.8, u * (1 - 0.12 * lean), 0);
  const [cuts, sides] = fine ? [9, 6] : [4, 3];
  const ring = (k: number, i: number) => {
    const u = k / cuts;
    // Thick at the foot, slim above, with a knuckle at every ring.
    const wide = 0.017 + 0.02 * (1 - u) ** 5 + (k % 2 ? 0.002 : 0);
    const a = (i / sides) * TAU;
    return spine(u).add(V(Math.cos(a) * wide, 0, Math.sin(a) * wide));
  };
  for (let k = 0; k < cuts; k++) {
    const shade = BARK.map((c) => c * (k % 2 ? 0.8 : 1.1));
    const [s0, s1] = [k, k + 1].map((q) => 0.25 * (q / cuts) ** 2);
    for (let i = 0; i < sides; i++) {
      const [a, b, c, d] = [ring(k, i), ring(k + 1, i), ring(k + 1, i + 1), ring(k, i + 1)];
      const out = a
        .clone()
        .add(c)
        .sub(spine(k / cuts))
        .sub(spine((k + 1) / cuts))
        .normalize();
      l.tri([a, b, c], [shade, shade, shade], [s0, s1, s1], out);
      l.tri([a, c, d], [shade, shade, shade], [s0, s1, s0], out);
    }
  }
  const top = spine(1);
  const fronds = fine ? 17 : 10;
  for (let f = 0; f < fronds; f++) {
    // From young ones standing up in the middle to old dry ones hanging by the trunk.
    const age = f / (fronds - 1);
    const a = f * 2.39996 + r() * 0.3;
    const rise = 1.25 - 1.75 * age + (r() - 0.5) * 0.2;
    const long = (0.36 + 0.1 * Math.sin(age * Math.PI)) * (0.9 + 0.2 * r());
    const out = V(Math.cos(a), 0, Math.sin(a));
    const side = V(-Math.sin(a), 0, Math.cos(a));
    const n = fine ? 13 : 5;
    const rib: THREE.Vector3[] = [top.clone()];
    for (let i = 1; i <= n; i++) {
      const tilt = rise - (1.5 + 0.35 * age) * (i / n) ** 1.25;
      rib.push(
        rib[i - 1]
          .clone()
          .addScaledVector(out, (Math.cos(tilt) * long) / n)
          .add(V(0, (Math.sin(tilt) * long) / n, 0)),
      );
    }
    const base = age > 0.88 ? DRY : LEAF.map((c, i) => c + (YOUNG[i] - c) * (1 - age) * 0.7);
    for (let i = 1; i < n; i++) {
      const u = i / n;
      const wide = (fine ? 0.115 : 0.1) * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.16)) ** 0.7;
      const along = rib[i + 1].clone().sub(rib[i]).normalize();
      const over = side.clone().cross(along).normalize();
      if (over.y < 0) over.negate();
      for (const s of [-1, 1]) {
        const tip = rib[i]
          .clone()
          .addScaledVector(side, s * wide)
          .addScaledVector(along, wide * 0.62)
          .add(V(0, -wide * (0.42 + 0.3 * r()), 0));
        const dark = base.map((c) => c * 0.72);
        const lit = base.map((c) => c * (1.1 + 0.35 * r()));
        // Lit as one soft crown rather than as many flat blades.
        const face = over
          .clone()
          .addScaledVector(side, s * 0.45)
          .addScaledVector(out, 0.3);
        const w = 0.35 + 0.65 * u;
        l.tri([rib[i], rib[i + 1], tip], [dark, dark, lit], [w, w, w + 0.2], face.normalize());
      }
    }
  }
  return l.done();
}

/** Paint for everything that grows: it moves in the wind and glows a little with the sun behind. */
function leafSkin(wind: number): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aSway; uniform float uAirT; uniform float uStorm;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 root = instanceMatrix[3].xz;
          float gust = sin(uAirT * 1.1 - root.x * 0.013 + root.y * 0.009) * 0.6
            + sin(uAirT * 2.7 + root.x * 0.7 + position.x * 5.0) * 0.4;
          transformed.xz += aSway * ${wind.toFixed(3)} * (1.0 + 2.2 * uStorm) * vec2(gust, gust * 0.5 + 0.2 * sin(uAirT * 1.9 + root.y));
          transformed.y -= aSway * ${(wind * 0.4).toFixed(3)} * gust;
        #endif`,
      );
  };
  mat.customProgramCacheKey = () => `leaf-${wind}`;
  return inAir(mat, {
    key: 'leaf',
    // Leaves shake the sand off and take no rim of light: both bleached the crowns nearly white.
    ownSand: true,
    flat: true,
    light: `
      // Sun through the leaves.
      float behind = pow(max(dot(normalize(vAirP - cameraPosition), uSun), 0.0), 3.0);
      reflectedLight.directDiffuse += diffuseColor.rgb * marsLit(vec3(1.0, 0.8, 0.4)) * (0.08 + 0.9 * behind);`,
  });
}

/** Palms at the given places, `y` high at the foot, drawn finely or plainly. */
export function palmGrove(spots: (Palm & { y: number })[], fine: boolean): THREE.Group {
  const g = new THREE.Group();
  const mat = leafSkin(0.035);
  const o = new THREE.Object3D();
  for (const shape of [0, 1] as const) {
    const mine = spots.filter((p) => p.shape === shape);
    const m = new THREE.InstancedMesh(
      palmShape(shape ? 0.42 : 0.1, 5 + shape * 8, fine),
      mat,
      mine.length,
    );
    mine.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.turn, 0);
      o.scale.setScalar(p.h);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.userData.palms = mine.length;
    g.add(m);
  }
  return g;
}

const palms = (fine: boolean) =>
  palmGrove(
    OASIS_PALMS.map((p) => ({ ...p, y: landAt(p.x, p.z) - 0.4 })),
    fine,
  );

/** Low green under the palms and reeds by the water: tufts of arching blades. */
function tufts(): THREE.InstancedMesh {
  const l = new Leaves();
  const r = chance(19);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + r() * 0.5;
    const out = V(Math.cos(a), 0, Math.sin(a));
    const side = V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.075);
    const high = 0.6 + 0.45 * r();
    const mid = out
      .clone()
      .multiplyScalar(0.28)
      .setY(high * 0.75);
    const tip = out
      .clone()
      .multiplyScalar(0.62 + 0.2 * r())
      .setY(high * (0.55 + 0.4 * r()));
    const up = out.clone().multiplyScalar(0.4).setY(1).normalize();
    const [low, high2] = [LEAF.map((c) => c * 0.6), YOUNG.map((c) => c * (0.8 + 0.4 * r()))];
    l.tri([side.clone().negate(), side, mid], [low, low, LEAF], [0, 0, 0.5], up);
    l.tri(
      [mid.clone().sub(side), mid.clone().add(side), tip],
      [LEAF, LEAF, high2],
      [0.5, 0.5, 1],
      up,
    );
  }
  const spots: [number, number, number][] = [];
  while (spots.length < 620) {
    // Most stand at the foot of a palm, the rest along the shore.
    const p = OASIS_PALMS[Math.floor(r() * OASIS_PALMS.length)];
    const a = r() * TAU;
    const d = 3 + 24 * r() ** 1.5;
    const [x, z] = [p.x + Math.cos(a) * d, p.z + Math.sin(a) * d];
    if (shoreAt(x, z) > -3 || !clearOfDomes(x, z, 3)) continue;
    spots.push([x, z, 1.8 + 3.4 * r() ** 2]);
  }
  const m = new THREE.InstancedMesh(l.done(), leafSkin(0.14), spots.length);
  const o = new THREE.Object3D();
  spots.forEach(([x, z, s], i) => {
    o.position.set(x, landAt(x, z) - 0.2, z);
    o.rotation.set(0, r() * TAU, 0);
    o.scale.set(s, s * (0.8 + 0.5 * r()), s);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.userData.tufts = spots.length;
  return m;
}

/** Mars's own red stone, worn round, in clumps at the waterline and up the sand. */
function stones(): THREE.Group {
  const g = new THREE.Group();
  const r = chance(31);
  // Made near their real size, so the stone's grain is as fine as it should be.
  const size0 = 9;
  const shapes = [7, 58].map((seed) => {
    const { geo } = rockShape({ r: size0, seed, shape: [1.1, 0.85, 1] }, 4);
    bakeLight(geo, V(...MARS_LIGHT), [], []);
    return geo;
  });
  const mat = inAir(rockSkin(0x94593a), { key: 'oasis' });
  const n = 34;
  const meshes = shapes.map((s) => new THREE.InstancedMesh(s, mat, n));
  const o = new THREE.Object3D();
  for (let c = 0; c < (n * 2) / 4; c++) {
    let [x, z] = [0, 0];
    do {
      const a = r() * TAU;
      const d = shoreRadius(a) + (r() < 0.6 ? -6 + 14 * r() : 40 + 220 * r());
      [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
    } while (!clearOfDomes(x, z, 26));
    for (let i = 0; i < 4; i++) {
      const size = (i ? 1.6 + 3 * r() : 5 + 6 * r()) / size0;
      const [px, pz] = [x + (i ? (r() - 0.5) * 34 : 0), z + (i ? (r() - 0.5) * 34 : 0)];
      o.position.set(px, landAt(px, pz) + size * 2, pz);
      o.rotation.set(r() * 6, r() * 6, r() * 6);
      o.scale.set(size, size * 0.8, size);
      o.updateMatrix();
      meshes[(c * 4 + i) % 2].setMatrixAt((c * 4 + i) >> 1, o.matrix);
    }
  }
  g.add(...meshes);
  return g;
}

/* ── The golden domes ─────────────────────────────────────── */

/**
 * The great dome: broad and golden, ribbed like a shell, on a drum of tall round windows, with a
 * line of light under its brow, a ring of small windows high up and a lit lantern on its crown.
 * Four small domes stand at its corners. Its door looks along +x, over the water.
 */
export function greatDome(f: Forge, r: number) {
  const squash = 0.66;
  const drum = r * 0.27;
  f.shaft([r * 1.2, r * 1.17, r * 0.035], [0, 0, 0], 'burnt', { seg: 64, plate: r * 0.12 });
  f.shaft([r * 1.1, r * 1.08, r * 0.04], [0, r * 0.035, 0], 'sand', { seg: 64, plate: r * 0.12 });
  f.shaft([r * 0.99, r * 0.97, drum], [0, r * 0.07, 0], 'burnt', { seg: 64, plate: r * 0.13 });
  const y = r * 0.07 + drum;
  const n = 22;
  f.round(n, (i) => {
    if (i) f.at(r * 0.985, r * 0.07 + drum * 0.52, 0, 0, () => porthole(f, r * 0.072));
    f.at(0, 0, 0, TAU / n / 2, () =>
      f.box([r * 0.05, drum, r * 0.036], [r * 0.985, r * 0.07, 0], 'copper'),
    );
  });
  // The brow: a gold ledge, the light tucked under it.
  f.hoop(r * 1.0, r * 0.008, y + r * 0.004, 'neon', 0, TAU, 72);
  f.turned(
    [
      [r * 0.97, y + r * 0.012],
      [r * 1.06, y + r * 0.025],
      [r * 1.06, y + r * 0.025],
      [r * 1.05, y + r * 0.06],
      [r * 1.05, y + r * 0.06],
      [r * 0.98, y + r * 0.075],
    ],
    [0, 0, 0],
    'sand',
    { seg: 64, plate: r * 0.12 },
  );
  const foot = y + r * 0.07;
  f.turned(Forge.curve(r, squash, 0, HALF * 0.95, 20), [0, foot, 0], 'copper', {
    seg: 72,
    plate: r * 0.15,
  });
  f.round(24, (i) =>
    f.rib(r * 1.002, i % 2 ? r * 0.007 : r * 0.014, squash, foot, 0, 'sand', HALF * 0.86),
  );
  // High up: a dark band with small lit windows between two hoops.
  const a = 0.86;
  const [br, by] = [Math.cos(a) * r, foot + Math.sin(a) * r * squash];
  f.hoop(br * 1.02, r * 0.014, by, 'burnt', 0, TAU, 56);
  f.round(
    12,
    () =>
      f.at(br * 1.012, by, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.75), () =>
        porthole(f, r * 0.03),
      ),
    TAU / 24,
  );
  // The lantern.
  const top = foot + r * squash * 0.985;
  f.shaft([r * 0.2, r * 0.17, r * 0.05], [0, top - r * 0.03, 0], 'burnt', { seg: 32 });
  f.shaft([r * 0.115, r * 0.115, r * 0.1], [0, top + r * 0.02, 0], 'window', { seg: 24 });
  f.round(8, () => f.box([r * 0.02, r * 0.1, r * 0.018], [r * 0.125, top + r * 0.02, 0], 'sand'));
  f.turned(Forge.curve(r * 0.16, 0.72, 0, HALF, 10), [0, top + r * 0.12, 0], 'copper', {
    seg: 32,
    plate: r * 0.05,
  });
  f.shaft([r * 0.012, r * 0.003, r * 0.24], [0, top + r * 0.22, 0], 'sand', { seg: 6 });
  f.lamp(0, top + r * 0.07, 0, r * 0.6, 1, r * 0.75);
  // The door: one great round window in a deep gold frame, with steps to the water.
  f.at(r * 1.0, r * 0.07 + drum * 0.62, 0, 0, () => porthole(f, r * 0.15));
  for (let i = 0; i < 4; i++)
    f.box(
      [r * 0.09, r * (0.075 - i * 0.017), r * (0.42 + i * 0.05)],
      [r * (1.2 + i * 0.075), 0, 0],
      i % 2 ? 'sand' : 'burnt',
    );
  f.lamp(r * 1.35, r * 0.2, 0, r * 0.9, 1.6, r * 0.7);
  f.round(10, () => f.lamp(r * 1.2, r * 0.2, 0, r * 0.7, 0.8, 0), TAU / 20);
  for (const k of [1, 3, 5, 7])
    f.at(0, 0, 0, (k * TAU) / 8, () => f.at(r * 1.27, 0, 0, 0, () => portholeDome(f, r * 0.2, 10)));
}

/** One dome of the plan, on the sand or on a deck with legs down into the shallows. */
function standDome(f: Forge, d: OasisDome) {
  f.at(d.x, d.deck || landAt(d.x, d.z) - 0.6, d.z, d.turn, () => {
    if (d.floor) windowFloor(f, d.r * OASIS_FLOOR_WIDE, d.floor, d.r > 30 ? 16 : 10);
    f.at(0, d.floor, 0, 0, () => {
      if (d.kind === 'great') greatDome(f, d.r);
      else if (d.kind === 'cluster') domeCluster(f, d.r);
      else if (d.kind === 'tower') domeTower(f, d.r, OASIS_TOWER_HIGH);
      else if (d.kind === 'eye') eyeDome(f, d.r);
      else if (d.kind === 'stack') stackDome(f, d.r);
      else if (d.kind === 'split') splitDome(f, d.r);
      else if (d.kind === 'band') bandDome(f, d.r);
      else portholeDome(f, d.r, 12);
    });
    if (!d.deck) return;
    f.shaft([d.r * 1.36, d.r * 1.36, 1], [0, -1, 0], 'sand', { seg: 40, plate: 5 });
    f.hoop(d.r * 1.36, 0.3, -1.3, 'neon', 0, TAU, 48);
    f.round(7, () => {
      f.shaft([0.9, 0.7, d.deck + 8], [d.r * 1.16, -d.deck - 9, 0], 'burnt', { seg: 8 });
      f.lamp(d.r * 1.36, 0, 0, 16, 0.7, 0);
    });
  });
}

/** The pier over the shallows, joining the houses on legs to the shore and nearly to the islet. */
function pier(f: Forge) {
  for (let i = 1; i < PIER.length; i++) {
    const [[ax, az], [bx, bz]] = [PIER[i - 1], PIER[i]];
    const l = Math.hypot(bx - ax, bz - az);
    f.at((ax + bx) / 2, PIER_HIGH, (az + bz) / 2, -Math.atan2(bz - az, bx - ax), () => {
      f.box([l + 5, 0.9, 6.4], [0, -1, 0], 'sand', { plate: 4 });
      const n = Math.round(l / 17);
      for (const s of [-1, 1]) {
        f.box([l + 4, 0.35, 0.35], [0, -1.35, s * 3], 'neon');
        f.box([l + 2, 0.25, 0.25], [0, 1.7, s * 2.9], 'copper');
        for (let k = 0; k <= n; k++) {
          const x = -l / 2 + (k * l) / n;
          f.shaft([0.55, 0.45, 13], [x, -11, s * 2.7], 'burnt', { seg: 7 });
          f.box([0.3, 1.8, 0.3], [x, 0, s * 2.9], 'copper');
        }
      }
      for (let k = 0; k <= n; k += 2) f.lamp(-l / 2 + (k * l) / n, 2, 0, 15, 0.6, 5);
    });
  }
}

function golden(): THREE.Group {
  const f = new Forge(false, GOLD);
  for (const d of OASIS_DOMES) standDome(f, d);
  pier(f);
  const shades: Shade[] = OASIS_DOMES.map((d) => [d.x, d.deck + d.floor, d.z, d.r * 0.8]);
  const skin = inAir(copperSkin('gold'), { key: 'oasis' });
  skin.envMapIntensity = GOLD_SHINE;
  const g = f.finish(V(...MARS_LIGHT), shades, f.spills, skin);
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.Material;
    if (!m.userData.air) inAir(m, { key: `oasis-${m.type}` });
  });
  g.add(halos(f.spills, AIR.uAirT));
  g.userData.golden = OASIS_DOMES.length;
  return g;
}

/** The whole oasis, in its place on Mars, on a floor at `floor`. */
export function marsOasis(floor: number): THREE.Group {
  const g = new THREE.Group();
  const map = picture();
  const lake = water(map);
  lake.position.y = OASIS_WATER;
  lake.userData.lake = true;
  // What grows is drawn finely only from nearby; from across Mars, plainer palms do.
  const growth = new THREE.LOD();
  later(() => g.add(ground(map), lake));
  later(() => g.add(golden()));
  later(() => {
    const near = new THREE.Group();
    near.add(palms(true), tufts(), stones());
    growth.addLevel(near, 0);
    growth.addLevel(palms(false), OASIS.r * 1.9);
    g.add(growth);
  });
  g.position.set(OASIS.x, floor, OASIS.z);
  g.userData.oasis = true;
  return g;
}
