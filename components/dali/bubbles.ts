/**
 * How one of Dalí's eggs goes from the sky (docs/specs/drive-dali.md): its gold runs off from the
 * top, a soap film in the same shape is left and trembles, a hole opens in that and runs round it,
 * and the last of the gold falls as small drops. The times are BUBBLE's in lib/art/dali-eggs.ts.
 */

import * as THREE from 'three';
import { eggGold } from '@/components/space/mars-eggs';
import { BUBBLE, CROWD, type SkyEgg } from '@/lib/art/dali-eggs';
import { eggWide } from '@/lib/art/mars-eggs';
import { letGo, smooth, uneven } from './solids';

/** The most that go at once: a row overlaps. */
const MOST = CROWD.many - CROWD.few + 2;
const DROPS = 260;
/** Seconds for the hole to run round the film. */
const TEAR = 0.32;

export interface BubblesView {
  group: THREE.Group;
  /** Those that are going, each with where it is now. */
  update(t: number, going: { egg: SkyEgg; at: THREE.Matrix4 }[]): void;
  dispose(): void;
}

const FILM = `
  uniform float uT; uniform float uTear; uniform float uShow;
  varying vec3 vP; varying vec3 vN; varying vec3 vW;
  void main() {
    // From a point near its top the hole runs back over it, with a ragged wet edge.
    float round_ = acos(clamp(dot(normalize(vP), normalize(vec3(0.35, 0.8, 0.45))), -1.0, 1.0));
    float rag = 0.09 * sin(vP.x * 17.0 + vP.y * 11.0) * sin(vP.z * 19.0 - vP.y * 7.0);
    float edge = round_ + rag - uTear * 3.4;
    if (uTear > 0.0 && edge < 0.0) discard;
    vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
    float rim = 1.0 - abs(dot(n, v));
    // Thin film: its colours lie in slow bands that sink down it.
    float thick = 3.2 * rim + 0.9 * vP.y + 0.35 * sin(vP.x * 5.0 + uT * 1.7) + 0.3 * sin(vP.z * 6.0 + vP.y * 4.0 - uT);
    vec3 film = 0.5 + 0.5 * cos(6.2832 * (thick * vec3(1.0, 1.18, 1.42) + vec3(0.0, 0.33, 0.6)));
    film = mix(film, vec3(1.0, 0.80, 0.45), 0.35);
    float a = 0.10 + 0.85 * pow(rim, 2.2);
    vec3 r = reflect(-v, n);
    float spark = pow(max(dot(r, normalize(vec3(-0.5, 0.75, 0.45))), 0.0), 90.0) + 0.5 * pow(max(dot(r, normalize(vec3(0.6, -0.4, 0.5))), 0.0), 50.0);
    vec3 c = film * a + vec3(1.0, 0.95, 0.8) * spark;
    c += vec3(1.0, 0.72, 0.28) * smoothstep(0.16, 0.0, edge) * step(0.0001, uTear);
    gl_FragColor = vec4(c * uShow, (0.25 * a + spark) * uShow);
  }`;

export function buildBubbles(whole: THREE.BufferGeometry): BubblesView {
  const group = new THREE.Group();
  const drops = new THREE.BufferGeometry();
  const at: number[] = [];
  const own: number[] = [];
  for (let i = 0; i < DROPS; i++) {
    const up = uneven(i) * 1.96 - 0.98;
    const a = uneven(i, 1) * Math.PI * 2;
    at.push(Math.cos(a) * eggWide(up), up, Math.sin(a) * eggWide(up));
    own.push(uneven(i, 2), uneven(i, 3));
  }
  drops.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  drops.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 2));

  const all = Array.from({ length: MOST }, () => {
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    g.visible = false;
    const gold = eggGold(true);
    const film = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uTear: { value: 0 }, uShow: { value: 0 } },
      vertexShader: `uniform float uT; varying vec3 vP; varying vec3 vN; varying vec3 vW;
        void main() {
          vP = position;
          // It trembles, a wave up and one round.
          vec3 p = position * (1.0 + 0.022 * sin(uT * 7.0 + position.y * 4.0) + 0.016 * sin(uT * 5.0 + atan(position.z, position.x) * 2.0));
          vec4 w = modelMatrix * vec4(p, 1.0);
          vW = w.xyz; vN = mat3(modelMatrix) * normal;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: FILM,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const rain = new THREE.ShaderMaterial({
      uniforms: { uAge: { value: 0 }, uTall: { value: 700 } },
      vertexShader: `attribute vec2 aOwn; uniform float uAge; uniform float uTall; varying float vShow;
        void main() {
          // Thrown off as the hole runs by it, slowed by the air, then down like fine rain.
          float round_ = acos(clamp(dot(normalize(position), normalize(vec3(0.35, 0.8, 0.45))), -1.0, 1.0));
          float t = max(0.0, uAge - round_ / 3.4 * ${TEAR.toFixed(2)});
          vec3 out_ = normalize(position) * (0.35 + 0.9 * aOwn.x) * (1.0 - exp(-3.0 * t));
          vec4 w = modelMatrix * vec4(position + out_, 1.0);
          w.y -= (1.1 + 1.6 * aOwn.y) * t * t;
          w.x += 0.5 * sin(t * 2.0 + 6.0 * aOwn.x) * t;
          vShow = step(0.0001, t) * smoothstep(${(BUBBLE.gone - BUBBLE.burst).toFixed(2)}, 0.5, t) * (0.65 + 0.35 * sin(t * 22.0 + 40.0 * aOwn.y));
          vec4 q = viewMatrix * w;
          gl_Position = projectionMatrix * q;
          float big = length(modelMatrix[1].xyz) * (0.022 + 0.04 * aOwn.x * aOwn.x);
          gl_PointSize = clamp(big * projectionMatrix[1][1] * uTall / -q.z, 1.5, 40.0);
        }`,
      fragmentShader: `varying float vShow;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float d = dot(p, p);
          if (d > 1.0 || vShow <= 0.0) discard;
          vec3 c = mix(vec3(0.95, 0.56, 0.12), vec3(1.0, 0.94, 0.70), smoothstep(0.5, 0.0, length(p - vec2(-0.3, -0.35))));
          gl_FragColor = vec4(c, vShow);
        }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const shell = new THREE.Mesh(whole, gold);
    const bubble = new THREE.Mesh(whole, film);
    const mist = new THREE.Points(drops, rain);
    mist.onBeforeRender = (r) => {
      rain.uniforms.uTall.value = r.domElement.height;
    };
    g.add(shell, bubble, mist);
    for (const o of g.children) o.frustumCulled = false;
    group.add(g);
    return { g, shell, bubble, mist, gold, film, rain };
  });

  return {
    group,
    update(t, going) {
      all.forEach((b, i) => {
        const now = going[i];
        b.g.visible = !!now;
        if (!now) return;
        const age = now.egg.pop ?? 0;
        b.g.matrix.copy(now.at);
        b.g.matrixWorldNeedsUpdate = true;
        b.shell.visible = age < BUBBLE.drain;
        b.gold.uniforms.uDone.value = 1.3 - 2.6 * smooth(0, BUBBLE.drain, age);
        // It draws a last breath before it goes.
        const swell = 0.985 + 0.09 * smooth(BUBBLE.drain, BUBBLE.burst, age);
        b.bubble.scale.setScalar(swell);
        const tear = Math.max(0, age - BUBBLE.burst) / TEAR;
        b.bubble.visible = tear < 1;
        b.film.uniforms.uT.value = t + now.egg.id;
        b.film.uniforms.uTear.value = tear;
        b.film.uniforms.uShow.value = smooth(0, 0.4, age);
        b.mist.visible = age > BUBBLE.burst;
        b.rain.uniforms.uAge.value = age - BUBBLE.burst;
      });
    },
    dispose: () => letGo(group),
  };
}
