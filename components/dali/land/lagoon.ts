/**
 * The clock gone liquid in Dalí's land (docs/specs/drive-dali.md, "His land, where time melts"): a
 * lagoon of honey and gold with the hours lying in it, soft with its waves, and hands that tell the
 * true time. Its golden case has melted over the sand. What it mirrors, the sky, the moon and the
 * flames round it, is worked out in its own shader, so nothing is drawn twice.
 */

import * as THREE from 'three';
import { Hose, sheet, smooth, V } from '@/components/dali/solids';
import { AIR, AIR_GLSL } from '@/components/space/mars-air';
import { eggGold } from '@/components/space/mars-eggs';
import { CANDLES, flameOf, handsAt, LAGOON, shore } from '@/lib/art/dali-land';
import { MARS_MOON } from '@/lib/art/mars-ring';
import { MARS_GROUND } from '@/lib/art/space';

const TAU = Math.PI * 2;
/** Steps round the shore. */
const N = 240;
const HOURS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

/** Paints a clock's face without its hands, in `ink` on `paper`. */
export function clockFace(size: number, ink: string, paper: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  if (x) {
    x.fillStyle = paper;
    x.fillRect(0, 0, size, size);
    x.translate(size / 2, size / 2);
    x.scale(size / 2048, size / 2048);
    x.strokeStyle = x.fillStyle = ink;
    x.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      x.save();
      x.rotate((i / 60) * TAU);
      x.lineWidth = i % 5 ? 8 : 19;
      x.beginPath();
      x.moveTo(0, -950);
      x.lineTo(0, i % 5 ? -912 : -885);
      x.stroke();
      x.restore();
    }
    x.lineWidth = 6;
    for (const r of [964, 872]) {
      x.beginPath();
      x.arc(0, 0, r, 0, TAU);
      x.stroke();
    }
    x.font = 'bold 225px Georgia, "Times New Roman", "DejaVu Serif", serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    HOURS.forEach((n, i) => {
      x.save();
      x.rotate((i / 12) * TAU);
      x.translate(0, -732);
      x.scale(0.82, 1.15);
      x.fillText(n, 0, 0);
      x.restore();
    });
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

/** The liquid's sheet, out to the shore; its uv is the clock's face. Noon is far across it
 * (+z) as you come from the dunes, so you can read it. */
function liquid(): THREE.BufferGeometry {
  const rows = 14;
  const [p, uv, index] = [[0, 0, 0], [0, 0], [] as number[]];
  for (let j = 1; j <= rows; j++)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const k = j / rows;
      const r = LAGOON.r * k * shore(a);
      p.push(Math.sin(a) * r, 0, Math.cos(a) * r);
      uv.push(-Math.sin(a) * k, -Math.cos(a) * k);
    }
  const at = (j: number, i: number) => (j ? 1 + (j - 1) * N + (i % N) : 0);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < N; i++) {
      index.push(at(j, i), at(j + 1, i), at(j + 1, i + 1));
      if (j) index.push(at(j, i), at(j + 1, i + 1), at(j, i + 1));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** The flames near enough to stand in its mirror. */
const MIRRORED = 8;

function liquidSkin(face: THREE.Texture, flames: THREE.Vector4[]): THREE.ShaderMaterial {
  const moon = MARS_MOON;
  return new THREE.ShaderMaterial({
    uniforms: {
      ...AIR,
      uFace: { value: face },
      uHands: { value: new THREE.Vector3() },
      uFlames: { value: flames },
      uFeet: { value: new THREE.Vector4(0, 0, 0, -1) },
    },
    vertexShader: `varying vec3 vW; varying vec2 vD;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vD = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uFace; uniform vec3 uHands; uniform vec4 uFlames[${MIRRORED}]; uniform vec4 uFeet;
      varying vec3 vW; varying vec2 vD; ${AIR_GLSL}
      vec2 swirl(vec2 p){ vec2 q = p; for (int i = 0; i < 4; i++) q += 0.55 * sin(q.yx * 1.35 + vec2(1.7, 4.1) * float(i) + uAirT * 0.12); return (q - p) * 0.35; }
      // A long soft hand, from the middle out: a thin stem, a swelling, a point.
      float hand(vec2 q, float turn, float len, float wide, float px){
        float a = turn * 6.28318; float c = cos(a); float s = sin(a);
        // Noon is toward -y here, and the hands go round to the right.
        vec2 p = vec2(q.x * c + q.y * s, q.x * s - q.y * c);
        p.x += 0.05 * sin(p.y * 5.0 + turn * 6.28) * p.y;
        float u = p.y / len;
        float w = wide * (0.55 + 0.9 * exp(-pow((u - 0.68) / 0.13, 2.0))) * smoothstep(1.0, 0.72, u);
        return smoothstep(px, -px, abs(p.x) - w) * smoothstep(-0.12, -0.11, u) * step(u, 1.0);
      }
      void main(){
        float r = length(vD);
        vec3 v = normalize(cameraPosition - vW);
        float away = distance(cameraPosition, vW);
        // Rings run out from whoever wades in it.
        vec2 foot = vW.xz - uFeet.xy; float fd = length(foot);
        float ring = sin(fd * 1.9 - uAirT * 7.0) * exp(-fd * 0.13) * uFeet.z * smoothstep(0.5, 3.0, fd);
        vec2 w = swirl(vW.xz * 0.10); vec2 w2 = swirl(vW.xz * 0.33 + w * 2.0);
        // The hours lie in it and go soft with it, more so toward the shore.
        float ang = atan(vD.x, vD.y);
        vec2 q = vD * (1.0 + 0.05 * sin(ang * 3.0 + 1.0) * r) + w * 0.045 * (0.5 + r) + w2 * 0.006 + 0.006 * ring * foot / max(fd, 1.0);
        float ink = texture2D(uFace, vec2(q.x, -q.y) * 0.5 + 0.5).r * step(max(abs(q.x), abs(q.y)), 1.0);
        ink = mix(smoothstep(0.35, 0.65, ink), ink, smoothstep(25.0, 90.0, away));
        float px = fwidth(q.x) + fwidth(q.y) + 0.002;
        ink = max(ink, hand(q, uHands.x, 0.5, 0.036, px));
        ink = max(ink, hand(q, uHands.y, 0.78, 0.024, px));
        ink = max(ink, hand(q, uHands.z, 0.86, 0.006, px));
        ink = max(ink, smoothstep(px, -px, length(q) - 0.055));
        float folds = 0.5 + 0.5 * sin(dot(w, vec2(5.0, 3.6)) + vW.x * 0.11 + w2.x * 1.4);
        float fine_ = 0.5 + 0.5 * sin(dot(w2, vec2(7.0, 5.0)) + vW.z * 0.4 + w.y * 6.0);
        vec3 deep = mix(vec3(0.72, 0.43, 0.17), vec3(0.93, 0.73, 0.42), smoothstep(0.0, 1.0, folds));
        deep = mix(deep, vec3(1.0, 0.90, 0.66), 0.28 * pow(fine_, 6.0));
        deep *= 0.8 + 0.2 * smoothstep(1.0, 0.5, r);
        deep = mix(deep, vec3(0.17, 0.065, 0.04), 0.93 * ink);
        // What stands over it, in its slow waves: the sky, the moon and the flames.
        float calm = 1.0 / (1.0 + 0.012 * away);
        vec3 n = normalize(vec3(w2.x * 0.26 * calm + 0.16 * ring * foot.x / max(fd, 1.0), 1.0, w2.y * 0.26 * calm + 0.16 * ring * foot.y / max(fd, 1.0)));
        vec3 o = reflect(-v, n); o.y = abs(o.y) + 0.002;
        vec3 over = marsSky(normalize(o));
        vec3 toMoon = vec3(${moon.at[0].toFixed(1)}, ${(moon.at[1] + MARS_GROUND).toFixed(1)}, ${moon.at[2].toFixed(1)}) - vW;
        float md = length(toMoon); float off = acos(clamp(dot(normalize(o), toMoon / md), -1.0, 1.0)); float mr = asin(${moon.r.toFixed(1)} / md);
        float mm = airNoise(o.xz / (o.y + 0.4) * 9.0);
        over = mix(over, mix(vec3(0.60, 0.32, 0.18), vec3(0.80, 0.49, 0.29), mm), smoothstep(mr + 0.008, mr - 0.008, off) * (1.0 - 0.7 * stormHere()));
        for (int i = 0; i < ${MIRRORED}; i++) {
          vec3 f = uFlames[i].xyz - vW; float d = length(f); f /= d;
          // A flame's mirror image is drawn out toward you.
          float side = length(cross(vec3(f.x, 0.0, f.z), vec3(o.x, 0.0, o.z)) / max(length(f.xz) * length(o.xz), 1e-3));
          float up = abs(o.y - f.y);
          float size = uFlames[i].w / d;
          over += vec3(1.0, 0.60, 0.24) * 1.5 * exp(-pow(side / (size * 0.8 + 0.006), 2.0)) * exp(-up / (size * 2.5 + 0.09));
        }
        float fr = 0.15 + 0.55 * pow(1.0 - max(dot(v, n), 0.0), 4.0);
        vec3 c = mix(deep, over * vec3(1.08, 0.94, 0.76), fr);
        c += vec3(1.0, 0.8, 0.45) * (0.07 * pow(fine_, 10.0) + 0.14 * max(ring, 0.0));
        // The light of the sky's bright side slides over its folds, as on honey.
        vec3 key = normalize(vec3(0.55, 0.62, 0.55));
        float shine = pow(max(dot(normalize(o), key), 0.0), 90.0) + 0.6 * pow(max(dot(normalize(o), uSun), 0.0), 60.0);
        c += vec3(1.0, 0.84, 0.56) * 0.55 * shine * (1.0 - stormHere());
        gl_FragColor = vec4(marsAir(min(c, vec3(1.0, 0.95, 0.82)), vW), 1.0);
      }`,
    fog: false,
    toneMapped: false,
  });
}

/** Its case: gold gone soft, that hangs over the edge and runs down on the sand. */
function rim(ground: (x: number, z: number) => number): THREE.BufferGeometry {
  const rows = 12;
  return sheet(
    Array.from({ length: rows + 1 }, (_, j) =>
      Array.from({ length: N + 1 }, (_, i) => {
        const a = (i / N) * TAU;
        const u = j / rows;
        const wide = 2.5 + 0.9 * Math.sin(a * 5 + 1) + 0.6 * Math.sin(a * 13);
        const r = LAGOON.r * shore(a) - 0.8 + wide * u;
        const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
        const top = 0.9 * Math.sqrt(Math.max(0, 1 - ((u - 0.32) / 0.36) ** 2));
        const y =
          u < 0.55
            ? Math.max(-0.1, top)
            : THREE.MathUtils.lerp(0.68, ground(x, z), smooth(0.5, 1, u));
        return V(x, y, z);
      }),
    ),
  );
}

export interface LagoonView {
  group: THREE.Group;
  /** How high the liquid stands in the world. */
  level: number;
  /** `feet`: where someone wades in it, and how hard they stir it (0 to 1). */
  update(now: number, feet?: { x: number; z: number; stir: number }): void;
}

/** The lagoon, lying on the sand as `floor` gives it. */
export function clockLagoon(floor: (x: number, z: number) => number): LagoonView {
  const group = new THREE.Group();
  // It lies just over the highest sand under it.
  let level = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < 48; i++)
    for (const k of [0, 0.35, 0.7, 1]) {
      const a = (i / 48) * TAU;
      const r = LAGOON.r * k * shore(a);
      level = Math.max(level, floor(LAGOON.x + Math.sin(a) * r, LAGOON.z + Math.cos(a) * r));
    }
  level += LAGOON.deep;
  group.position.set(LAGOON.x, level, LAGOON.z);

  const flames = CANDLES.map((c) => {
    const f = flameOf(c);
    const y = floor(c.x, c.z) + f.at[1] + f.tall / 2;
    return {
      at: new THREE.Vector4(f.at[0], y, f.at[2], f.tall),
      d: Math.hypot(c.x - LAGOON.x, c.z - LAGOON.z),
    };
  })
    .sort((a, b) => a.d - b.d)
    .slice(0, MIRRORED)
    .map((f) => f.at);
  const skin = liquidSkin(clockFace(1024, '#ffffff', '#000000'), flames);
  const water = new THREE.Mesh(liquid(), skin);
  water.userData.lagoon = true;
  const gold = eggGold(false, false);
  const lip = new THREE.Mesh(
    rim((x, z) => floor(LAGOON.x + x, LAGOON.z + z) - level - 1.7),
    gold,
  );
  group.add(water, lip);

  // The stem you wind it by, lying where noon is, and its ring.
  const stem = new THREE.Group();
  const knob = new THREE.Mesh(new THREE.SphereGeometry(3.1, 24, 16).scale(1, 0.8, 0.85), gold);
  const ringLine = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * TAU;
    return V(Math.sin(a) * 5.2, 0.2 + 0.4 * Math.sin(a * 2), 6.4 + Math.cos(a) * 5.2);
  });
  stem.add(knob, new THREE.Mesh(new Hose(48, 8, () => 0.62).lay(ringLine, V(0, 1, 0)).geo, gold));
  stem.position.set(0, 0.2, LAGOON.r * shore(0) + 2.6);
  group.add(stem);

  const { uHands, uFeet } = skin.uniforms;
  return {
    group,
    level,
    update(now, feet) {
      const h = handsAt(now, new Date(now).getTimezoneOffset());
      uHands.value.set(h.hour, h.minute, h.second);
      if (feet) uFeet.value.set(feet.x, feet.z, feet.stir, 0);
      else uFeet.value.z = 0;
    },
  };
}
