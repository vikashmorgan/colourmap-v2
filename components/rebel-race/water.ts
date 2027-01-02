/**
 * The green river and its lake (docs/specs/drive-camp-race.md): jade water under the Mars sky, running
 * down towards you, lit green from below, with a wake behind every bike that flies over it. River and
 * lake are one water: where one ends the other has begun.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import { AIR, AIR_GLSL } from '@/components/space/mars-air';
import { type CampLand, inLake, LAKE, REACHES } from '@/lib/art/camp-land';
import { MARS_GROUND } from '@/lib/art/space';
import { WAKE_GLSL, type Wake } from './glow';

interface Sheet {
  pos: number[];
  /** How far from the shore, how much it runs (0 to 1), and where along and across the river. */
  run: number[];
  index: number[];
}

/** The river's sheet, a little wider than its bed, so the sand cuts its edge. */
function riverSheet(land: CampLand, o: Sheet, fine: boolean) {
  const n = fine ? 18 : 10;
  const from = o.pos.length / 3;
  REACHES.forEach((r, i) => {
    const wide = r.half + 3;
    for (let k = 0; k <= n; k++) {
      const off = ((k / n) * 2 - 1) * wide;
      const x = r.at[0] + Math.cos(r.yaw) * off;
      const z = r.at[1] - Math.sin(r.yaw) * off;
      o.pos.push(x, land.river[i], z);
      const left = REACHES[REACHES.length - 1].s - r.s;
      const runs = THREE.MathUtils.smoothstep(left, 20, 130);
      o.run.push(Math.max(r.half - Math.abs(off), inLake(x, z)), runs, off, r.s);
      if (i && k < n) {
        const b = from + i * (n + 1) + k;
        const a = b - n - 1;
        o.index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  });
}
function lakeSheet(land: CampLand, o: Sheet, fine: boolean) {
  const from = o.pos.length / 3;
  const [round, rings] = fine ? [96, 20] : [60, 12];
  for (let j = 0; j <= rings; j++)
    for (let i = 0; i <= round; i++) {
      const a = (i / round) * Math.PI * 2;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const shore = inLake(LAKE.x + s, LAKE.z + c) + 1;
      const r = (j / rings) * (shore + 3);
      const [x, z] = [LAKE.x + s * r, LAKE.z + c * r];
      o.pos.push(x, land.lake - 0.004, z);
      // At the river's mouth there is no shore.
      let open = shore - r;
      for (const q of REACHES) open = Math.max(open, q.half - Math.hypot(x - q.at[0], z - q.at[1]));
      o.run.push(open, 0, 0, 0);
      if (j && i < round) {
        const b = from + j * (round + 1) + i;
        const p = b - round - 1;
        o.index.push(p, b, p + 1, p + 1, b, b + 1);
      }
    }
}

export function greenWater(land: CampLand, wake: Wake, fine: boolean): THREE.Mesh {
  const o: Sheet = { pos: [], run: [], index: [] };
  lakeSheet(land, o, fine);
  riverSheet(land, o, fine);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
  g.setAttribute('aRun', new THREE.Float32BufferAttribute(o.run, 4));
  g.setIndex(o.index);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...AIR, ...wake.all },
    vertexShader: `attribute vec4 aRun; varying vec4 vRun; varying vec3 vW;
      void main(){ vRun = aRun; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec4 vRun; varying vec3 vW; ${AIR_GLSL} ${NOISE} ${WAKE_GLSL}
      float still(vec2 p){ return cNoise(vec3(p * vec2(0.30, 0.46), uT * 0.3)) + 0.42 * cNoise(vec3(p * 1.15 + 4.0, uT * 0.55)) + 0.16 * cNoise(vec3(p * 3.7, uT * 1.1)); }
      // The river's own ripples run down it, drawn out along its stream.
      float runs(vec2 q){ return cNoise(vec3(q.x * 0.55, (q.y + uT * 7.0) * 0.20, uT * 0.12)) + 0.45 * cNoise(vec3(q.x * 1.5 + 3.0, (q.y + uT * 9.0) * 0.55, uT * 0.3)) + 0.2 * cNoise(vec3(q.x * 4.4, (q.y + uT * 9.0) * 1.9, uT * 0.8)); }
      float face(vec2 p, vec2 q){ return mix(still(p), runs(q), vRun.y); }
      void main(){
        vec2 p = vW.xz; vec3 v = vW - cameraPosition; float far = length(v); v /= far; vec2 q = vRun.zw;
        float h = face(p, q); float e = 0.10 + far * 0.004;
        // The slope, by steps in the world; on the river by its own two ways.
        vec2 s = vec2(face(p + vec2(e, 0.0), q + vec2(e, 0.0)) - h, face(p + vec2(0.0, e), q + vec2(0.0, e)) - h) / e * 0.17 / (1.0 + far * 0.012);
        float foam = 0.0; float shine = 0.0;
        for (int i = 0; i < 5; i++) {
          vec2 d = p - uRide[i].xy; vec2 way = vec2(sin(uRide[i].z), cos(uRide[i].z)); float back = -dot(d, way); float side = d.x * way.y - d.y * way.x;
          float on = uRide[i].w * smoothstep(-3.0, 2.0, back) * exp(-max(back, 0.0) / 26.0);
          // Two arms that open behind him, and the trough between them.
          float arm = abs(side) - 0.7 - 0.20 * max(back, 0.0); float line = exp(-arm * arm / (0.12 + 0.012 * max(back, 0.0)));
          foam += on * (line * 0.95 + 0.55 * exp(-side * side * 0.9) * exp(-max(back, 0.0) / 7.0)) * (0.45 + 0.9 * cNoise(vec3(p * 2.4, uT * 1.5)));
          s += on * vec2(way.y, -way.x) * sign(side) * line * 0.5; shine += uRide[i].w * exp(-dot(d, d) / 60.0);
        }
        vec3 n = normalize(vec3(-s.x, 1.0, -s.y)); float g = max(dot(-v, n), 0.0); float fr = 0.03 + 0.97 * pow(1.0 - g, 4.2);
        vec3 up = reflect(v, n); up.y = abs(up.y) + 0.02; vec3 sky = marsSky(normalize(up));
        float murk = cFbm(vec3(p * 0.045, 2.0 + uT * 0.02)); float deep = smoothstep(0.0, 14.0, vRun.x);
        vec3 c = mix(vec3(0.16, 0.50, 0.33), vec3(0.018, 0.235, 0.165), deep * (0.55 + 0.6 * murk));
        // Light stands in the crests, where the water is thin.
        c += vec3(0.05, 0.20, 0.11) * smoothstep(0.85, 1.3, h) * (0.5 + 0.5 * deep);
        c += vec3(0.06, 0.34, 0.20) * shine * 0.4;
        c = marsLit(c); c = mix(c, sky, fr * 0.72);
        c += vec3(1.0, 0.72, 0.38) * pow(max(dot(normalize(up), uSun), 0.0), 220.0) * 0.9;
        // White water: at the shore, in the river's fast threads, behind the bikes.
        float lace = smoothstep(0.52, 0.80, cNoise(vec3(q.x * 0.9, (q.y + uT * 8.0) * 0.16, 3.0)) * 0.7 + 0.42 * cNoise(vec3(q.x * 3.1, (q.y + uT * 8.0) * 0.8, 1.0)));
        float edge = smoothstep(1.5, 0.1, abs(vRun.x - 0.7 - 0.45 * sin(uT * 0.7 + p.x * 0.3 + p.y * 0.2))) * smoothstep(0.35, 0.7, cNoise(vec3(p * 1.3, uT * 0.25)));
        foam = clamp(foam + 0.55 * lace * vRun.y + 0.5 * edge, 0.0, 1.0); foam *= smoothstep(0.15, 0.62, foam * 0.55 + 0.62 * cNoise(vec3(mix(p, q + vec2(0.0, uT * 8.0), vRun.y) * vec2(6.5, 4.0), uT)) * (0.6 + 0.4 * foam));
        c = mix(c, vec3(0.78, 0.95, 0.82) * mix(0.95, 0.6, uDusk), foam * 0.85);
        gl_FragColor = vec4(marsAir(c, vW), smoothstep(-0.3, 1.6, vRun.x) * 0.97);
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.position.y = MARS_GROUND;
  m.renderOrder = 4;
  m.name = 'water';
  return m;
}

/** Drops thrown up from the water behind the bikes. */
export class Spray {
  readonly points: THREE.Points;
  private g = new THREE.BufferGeometry();
  private at: THREE.BufferAttribute;
  private go: THREE.BufferAttribute;
  private next = 0;
  private t = 0;
  private mat: THREE.ShaderMaterial;

  constructor(readonly size: number) {
    const attr = (name: string, n: number) => {
      const a = new THREE.BufferAttribute(new Float32Array(size * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      this.g.setAttribute(name, a);
      return a;
    };
    this.at = attr('position', 3);
    // The way it flies, and when it was thrown.
    this.go = attr('aGo', 4);
    for (let i = 0; i < size; i++) this.go.setW(i, -99);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uTall: { value: 800 } },
      vertexShader: `attribute vec4 aGo; uniform float uT; uniform float uTall; varying float vU; varying float vK;
        void main(){ float a = uT - aGo.w; vU = a / 0.95; vK = fract(aGo.w * 91.7); vec3 p = position + aGo.xyz * (1.0 - exp(-a * 1.6)) / 1.6 - vec3(0.0, 5.0 * a * a, 0.0);
          vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
          gl_PointSize = (vU > 1.0 || -v.z < 1.5) ? 0.0 : min(uTall * 0.12, (0.05 + 0.55 * vK * vK * vK) * (1.0 + 2.2 * vU) * projectionMatrix[1][1] * uTall * 0.5 / -v.z); }`,
      fragmentShader: `varying float vU; varying float vK; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
        float soft = mix(1.0, 0.16, smoothstep(0.1, 0.7, vK)); gl_FragColor = vec4(mix(vec3(0.60, 0.95, 0.74), vec3(0.94, 1.0, 0.93), vK), (1.0 - vU) * (1.0 - r * r) * soft * 0.9); }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    this.points = new THREE.Points(this.g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
  }

  throwUp(x: number, y: number, z: number, gx: number, gy: number, gz: number) {
    const i = this.next;
    this.next = (i + 1) % this.size;
    this.at.setXYZ(i, x, y, z);
    this.go.setXYZW(i, gx, gy, gz, this.t);
  }

  update(dt: number, tall: number) {
    this.t += dt;
    this.mat.uniforms.uT.value = this.t;
    this.mat.uniforms.uTall.value = tall;
    this.at.needsUpdate = true;
    this.go.needsUpdate = true;
  }
}
