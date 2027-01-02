/**
 * The tracks a hover bike leaves (docs/specs/drive-bike.md, "What it leaves in the sand"): its two
 * jets blow a pair of furrows with sand heaped up beside them and a little washboard along the bottom.
 * One long ribbon for every rider, laid over the drawn sand, all in one drawing. The oldest sand
 * closes again first.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';

/** Half as wide as the ribbon, how long one piece of it is, and how far off it still shows (m). */
const WIDE = 1.9;
const PIECE = 1.5;
const SEEN = 210;
/** Seconds until a track is blown over. */
export const RUT_LIFE = 75;
/** From here to there in one step is a jump and no track (m). */
const JUMP = 14;
/** Columns across: the sand under it may be hollow. */
const ACROSS = [-1, -0.34, 0.34, 1];
const ROW = ACROSS.length;
const LIFT = 0.05;

const VERTEX = `
  attribute vec2 aAt; attribute vec2 aWay; attribute vec2 aBorn;
  varying vec2 vAt; varying vec2 vSun; varying float vOld; varying float vFar; varying float vDeep;
  uniform float uTime; uniform vec2 uSun;
  void main() {
    vAt = aAt; vOld = (uTime - aBorn.x) / ${RUT_LIFE.toFixed(1)}; vDeep = aBorn.y;
    // The sun as the track has it: across, and along.
    vSun = vec2(uSun.x * aWay.y - uSun.y * aWay.x, dot(uSun, aWay));
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;

const FRAGMENT = `
  varying vec2 vAt; varying vec2 vSun; varying float vOld; varying float vFar; varying float vDeep;
  float hash(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
  // How high the sand lies, in metres. p: across and along, in metres.
  float high(vec2 p){
    float edge = (noise(p * vec2(1.3, 2.1)) - 0.5) * 0.22;
    float x = abs(p.x) + edge;
    float furrow = smoothstep(0.34, 0.16, abs(x - 0.52));
    float heap = exp(-pow((x - 1.0) / 0.17, 2.0)) * (0.8 + 0.4 * noise(p * vec2(1.4, 0.5) + 9.0));
    float ridge = exp(-pow(x / 0.17, 2.0));
    float board = (sin(p.y * 9.0 + 3.0 * noise(p * 0.7)) * 0.05 + (noise(p * vec2(3.0, 1.6)) - 0.5) * 0.16) * furrow;
    return -furrow - board + 0.62 * heap + 0.35 * ridge;
  }
  void main() {
    float e = 0.07;
    float h = high(vAt);
    vec2 fall = vec2(high(vAt + vec2(e, 0.0)) - high(vAt - vec2(e, 0.0)), high(vAt + vec2(0.0, e)) - high(vAt - vec2(0.0, e))) / (2.0 * e);
    // What leans to the sun shines, what leans away is dark, and the bottom is fresh dark sand.
    float lit = clamp(-dot(fall, vSun) * 0.42, -1.0, 1.0);
    float shade = 0.5 * max(0.0, -h) + 0.6 * max(0.0, -lit);
    float shine = 0.5 * max(0.0, lit) + 0.24 * max(0.0, h);
    // Thrown sand lies loose beside it.
    float loose = step(0.80, hash(floor(vAt * 13.0))) * smoothstep(1.9, 1.1, abs(vAt.x)) * smoothstep(0.9, 1.2, abs(vAt.x));
    shine += 0.16 * loose * smoothstep(40.0, 10.0, vFar);
    vec3 c = mix(vec3(0.115, 0.034, 0.012), vec3(0.95, 0.47, 0.17), shine / max(0.001, shine + shade));
    float a = max(shade, shine) * vDeep * smoothstep(0.0, 0.004, vOld) * (1.0 - smoothstep(0.55, 1.0, vOld)) * (1.0 - smoothstep(${(SEEN * 0.45).toFixed(1)}, ${SEEN.toFixed(1)}, vFar));
    if (a < 0.012) discard;
    gl_FragColor = vec4(c, min(a, 0.86));
    #include <colorspace_fragment>
  }`;

interface Rider {
  at: [number, number];
  /** The last row laid, and how far he has come. */
  row: [number, number, number][] | null;
  way: [number, number];
  gone: number;
}

export class Ruts {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private next = 0;
  private t = 0;
  private riders = new Map<string, Rider>();
  private lanes: Record<'at' | 'corner' | 'way' | 'born', THREE.BufferAttribute>;

  /** `size` pieces at most; `sand` is the drawn sand's height, or null where there is rock. */
  constructor(
    readonly size: number,
    private sand: (x: number, z: number) => number | null,
  ) {
    const geo = new THREE.BufferGeometry();
    const make = (name: string, n: number) => {
      const a = new THREE.BufferAttribute(new Float32Array(size * ROW * 2 * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name, a);
      return a;
    };
    this.lanes = {
      at: make('position', 3),
      corner: make('aAt', 2),
      way: make('aWay', 2),
      born: make('aBorn', 2),
    };
    const index: number[] = [];
    for (let i = 0; i < size; i++)
      for (let k = 0; k < ROW - 1; k++) {
        const a = i * ROW * 2 + k;
        index.push(a, a + ROW, a + 1, a + 1, a + ROW, a + ROW + 1);
      }
    geo.setIndex(index);
    const [x, , z] = MARS_LIGHT;
    const l = Math.hypot(x, z);
    this.mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uSun: { value: new THREE.Vector2(x / l, z / l) },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    this.mesh.name = 'ruts';
    this.mesh.frustumCulled = false;
    // On the sand, which is drawn late itself.
    this.mesh.renderOrder = 3;
  }

  /** Pieces laid since the start. */
  get left(): number {
    return this.next;
  }

  /** A rider is at a place now. `deep` is how hard his jets blow into the sand, 0 to 1: at 0, in the
   * air, the track ends. */
  go(who: string, x: number, z: number, deep: number) {
    const was = this.riders.get(who);
    if (!was || deep <= 0 || Math.hypot(x - was.at[0], z - was.at[1]) > JUMP) {
      this.riders.set(who, { at: [x, z], row: null, way: was?.way ?? [0, 1], gone: 0 });
      return;
    }
    for (;;) {
      const [dx, dz] = [x - was.at[0], z - was.at[1]];
      const d = Math.hypot(dx, dz);
      if (d < PIECE) return;
      const way: [number, number] = [dx / d, dz / d];
      const to: [number, number] = [was.at[0] + way[0] * PIECE, was.at[1] + way[1] * PIECE];
      const row = this.row(to, way);
      if (row && was.row) this.lay(was, row, way, deep);
      was.gone = (was.gone + PIECE) % 4096;
      [was.at, was.way, was.row] = [to, way, row];
    }
  }

  private row([x, z]: [number, number], [s, c]: [number, number]) {
    const out: [number, number, number][] = [];
    for (const u of ACROSS) {
      const [px, pz] = [x - c * u * WIDE, z + s * u * WIDE];
      const y = this.sand(px, pz);
      if (y === null) return null;
      out.push([px, y + LIFT, pz]);
    }
    return out;
  }

  private lay(was: Rider, row: [number, number, number][], way: [number, number], deep: number) {
    const i = (this.next % this.size) * ROW * 2;
    const { at, corner, way: ways, born } = this.lanes;
    [was.row as [number, number, number][], row].forEach((pts, end) => {
      pts.forEach((p, k) => {
        const n = i + end * ROW + k;
        at.setXYZ(n, ...p);
        corner.setXY(n, ACROSS[k] * WIDE, was.gone + end * PIECE);
        ways.setXY(n, ...(end ? way : was.way));
        born.setXY(n, this.t, deep);
      });
    });
    for (const a of Object.values(this.lanes)) {
      a.addUpdateRange(i * a.itemSize, ROW * 2 * a.itemSize);
      a.needsUpdate = true;
    }
    this.next++;
  }

  update(dt: number) {
    this.t += dt;
    this.mesh.material.uniforms.uTime.value = this.t;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
