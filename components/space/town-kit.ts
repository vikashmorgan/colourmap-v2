/**
 * What the Rebel town and the Pirate town are both built with (docs/specs/drive-towns.md): a Forge
 * that takes any colour, sheet metal worn by the desert, light lying on the sand, smoke, and the
 * small things people leave about. Everything is the size of whoever walks past it: the people of
 * Mars stand 3 m tall here, so a door is 4 m high and a floor 5.4 m.
 */

import * as THREE from 'three';
import { type ClothLook, ClothLot, DYES, type Dye } from './cloth';
import { Forge, type Glow, type Paint, PULSE, type Tone, withBake } from './copper';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import type { MarsFire } from './mars-fire';

export const TAU = Math.PI * 2;
export const HALF = Math.PI / 2;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const isGlow = (p: Paint): p is Glow => p === 'neon' || p === 'window' || p === 'deep';

/** A Forge that paints in any colour, and lights in any colour. */
export class TownForge extends Forge {
  private dye: string | null = null;
  private rooms = 0;
  /** All its cloth, drawn as one (clothOf). */
  readonly lot = new ClothLot();
  /** Where glass domes are wanted: they are drawn apart, as they are seen through. */
  userGlass: { at: THREE.Vector3; r: number }[] = [];
  /** All its fires, drawn as one (mars-fire.ts). */
  readonly burning: MarsFire[] = [];
  /** The great lamps with dust standing in their light (town-lights.ts). */
  readonly beams: { at: THREE.Vector3; rad: number }[] = [];
  /** Things that bring their own drawing, in the town's own plan. */
  readonly alive: THREE.Object3D[] = [];

  constructor(
    tones: Record<Tone, string>,
    private lights: Record<Glow, [string, number]>,
    coarse = false,
  ) {
    super(coarse, tones);
  }

  /** Everything `build` adds in metal comes out in this colour. */
  dyed(colour: string, build: () => void) {
    const back = this.dye;
    this.dye = colour;
    build();
    this.dye = back;
  }

  override add(geo: THREE.BufferGeometry, paint: Paint, own?: Float32Array) {
    const colour = isGlow(paint) ? this.lights[paint] : this.dye ? ([this.dye, 1] as const) : null;
    if (own || !colour || paint === 'amber' || paint === 'pulse') return super.add(geo, paint, own);
    const g = geo.index ? geo : withIndex(geo);
    const c = new THREE.Color(colour[0]).multiplyScalar(colour[1]);
    const col = new Float32Array(g.attributes.position.count * 3);
    if (paint !== 'neon') {
      // A lit room is brighter low down, where its lamp stands, and no two rooms are alike.
      g.computeBoundingBox();
      const { min, max } = g.boundingBox as THREE.Box3;
      const k = 0.72 + 0.5 * ((this.rooms++ * 0.618) % 1);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const up = (p.getY(i) - min.y) / Math.max(0.01, max.y - min.y);
        const l = k * (1.25 - 0.62 * up);
        col.set([c.r * l, c.g * l * (1.04 - 0.16 * up), c.b * l * (1.05 - 0.3 * up)], i * 3);
      }
    } else for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
    super.add(g, paint, col);
  }

  /** An open fire with its foot here, and its light on what is round it. It breathes `lag` seconds
   * behind the planet, over a bed of coals `bed` wide. */
  burn(x: number, y: number, z: number, r: number, high: number, lag = 0, bed = 0) {
    this.burning.push({ at: this.where(x, y, z).toArray(), r, high, lag, bed });
    this.lamp(x, y + high * 0.3, z, 7 + high * 2.6, 1.9, 0);
  }

  /** A wavy sheet `w` wide and `h` high, its foot on y, facing +x and as good from behind. */
  sheet(w: number, h: number, [x, y, z]: [number, number, number], paint: Paint, wave = 0.62) {
    const n = Math.max(2, Math.round((w / wave) * 4));
    const pos: number[] = [];
    const uv: number[] = [];
    const nor: number[] = [];
    const idx: number[] = [];
    for (const side of [1, -1])
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const a = ((u * w) / wave) * TAU;
        const deep = 0.075 * Math.sin(a);
        const lean = -0.075 * Math.cos(a) * (TAU / wave);
        const l = Math.hypot(1, lean);
        for (const v of [0, 1]) {
          pos.push(x + deep + side * 0.02, y + v * h, z + (u - 0.5) * w);
          nor.push(side / l, 0, (side * lean) / l);
          uv.push(u * w * 0.5, v * h * 0.33);
        }
      }
    for (const s of [0, 1])
      for (let i = 0; i < n; i++) {
        const a = s * (n + 1) * 2 + i * 2;
        if (s) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.add(g, paint);
  }

  /** A thin plate cut to any outline (z across, y up), facing +x at x. */
  cut(points: [number, number][], thick: number, x: number, paint: Paint) {
    const g = new THREE.ExtrudeGeometry(
      new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y))),
      { depth: thick, bevelEnabled: false },
    );
    const uv = g.attributes.uv;
    const p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * 0.4, p.getY(i) * 0.3);
    g.rotateY(HALF).translate(x, 0, 0);
    this.add(g, paint);
  }

  /** A cloth hanging from a line between two places, `h` long; `torn` 1 hangs in rags. */
  cloth(
    a: THREE.Vector3,
    b: THREE.Vector3,
    h: number,
    dye: Dye,
    seed = 0,
    torn = 0,
    look: ClothLook = {},
  ) {
    this.lot.under(this.here, () =>
      this.lot.hang(a, b, h, { fine: 0.6, ...look, dye, torn, seed: whole(seed) }),
    );
  }

  /** A sail stretched between four corners (in order round it), its middle hanging `sag` low. */
  sail(corners: readonly THREE.Vector3[], sag: number, dye: Dye, look: ClothLook = {}) {
    this.lot.under(this.here, () =>
      this.lot.sail([...corners], { fine: 0.7, ...look, dye, sag, seed: this.lot.count + 1 }),
    );
  }

  /** One whole tent roof from its peak to its rim, a colour to each side of it (`ClothLot.tent`). */
  tent(peak: THREE.Vector3, rim: readonly THREE.Vector3[], look: ClothLook) {
    this.lot.under(this.here, () =>
      this.lot.tent(peak, rim, { seed: this.lot.count + 1, ...look }),
    );
  }

  /** The whole of the space being built in, as the town counts it. */
  get place(): THREE.Matrix4 {
    return this.here.clone();
  }

  /** A place in the space being built in, as the whole town counts it. */
  where(x: number, y: number, z: number): THREE.Vector3 {
    return V(x, y, z).applyMatrix4(this.here);
  }
}

/** A seed the cloth kit can use: a whole number over 0. */
const whole = (seed: number) => 1 + Math.abs(Math.round(seed * 10));

function withIndex(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  return g;
}

/** Down the plates' own count, the mark of metal that stands in fire: rust and scale, no sand on it. */
const FIRED = -9;

/**
 * Sheet metal at arm's length. What a piece is made of is read off its colour: pale and grey is
 * chrome, near black is oiled iron, anything else rusts. `glow` is the colour the lamps give it.
 */
export function sheetSkin(key: string, glow: string): THREE.MeshStandardMaterial {
  const mat = withBake(
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.6 }),
    `town-${key}`,
    `
    vec3 own = diffuseColor.rgb;
    float top = max(own.r, max(own.g, own.b)); float low = min(own.r, min(own.g, own.b));
    float chrome = smoothstep(0.30, 0.12, (top - low) / max(top, 0.001)) * smoothstep(0.2, 0.35, top);
    float black = smoothstep(0.10, 0.045, top);
    float px = 1.0 - smoothstep(0.05, 0.35, length(fwidth(vOwn)));
    float wide = cFbm(vOwn * 0.23 + 11.0); float mid = cFbm(vOwn * 0.9 + 3.0); float fine = cFbm(vOwn * 4.2);
    float run = cNoise(vec3(vOwn.x * 2.6, vOwn.y * 0.22, vOwn.z * 2.6));
    vec2 pe = min(fract(vPlate), 1.0 - fract(vPlate)); float edge = min(pe.x, pe.y);
    vec2 pw = fwidth(vPlate); float wp = max(pw.x, pw.y);
    float seam = (1.0 - smoothstep(0.012, 0.012 + max(wp, 0.01) * 1.3, edge)) * (1.0 - smoothstep(0.1, 0.4, wp));
    float tone = cHash(vec3(floor(vPlate), 3.0));
    // Rust: dark scale, and the fresh orange bleeding out from under it in long runs.
    vec3 base = own * (0.72 + 0.5 * wide) * (0.88 + 0.24 * tone);
    float eaten = smoothstep(0.46, 0.66, mid * 0.6 + wide * 0.4 + 0.12 * (fine - 0.5));
    base = mix(base, base * vec3(0.40, 0.31, 0.28), eaten * 0.75);
    base = mix(base, vec3(0.46, 0.155, 0.045), 0.62 * smoothstep(0.52, 0.8, run) * (1.0 - eaten));
    base *= mix(1.0, 0.72 + 0.56 * fine, px * 0.8);
    // Chrome keeps its shine, but for the rust that creeps in from its seams and the grime below.
    float creep = smoothstep(0.60, 0.72, mid * 0.55 + wide * 0.25 + 0.30 * smoothstep(0.2, 0.0, edge) + 0.1 * run);
    vec3 shiny = mix(own * (0.92 + 0.16 * tone), vec3(0.26, 0.10, 0.045) * (0.7 + 0.6 * fine), creep);
    shiny *= 1.0 - 0.28 * smoothstep(0.5, 0.9, run);
    vec3 oiled = own * (0.75 + 0.6 * tone) + vec3(0.05, 0.02, 0.012) * smoothstep(0.62, 0.8, run) + vec3(0.035, 0.03, 0.028) * smoothstep(0.05, 0.0, edge) * fine;
    // A bowl that fire has stood in for years: scale over rust over what is left of the metal.
    float fired = step(vPlate.y, ${FIRED + 1}.0);
    if (fired > 0.5) {
      float pit = cNoise(vOwn * 17.0) * 0.6 + cNoise(vOwn * 41.0) * 0.4; float blot = cFbm(vOwn * 2.6 + 5.0); float flake = cFbm(vOwn * 7.5);
      float scale = smoothstep(0.44, 0.56, blot * 0.62 + flake * 0.38); float fresh = smoothstep(0.50, 0.72, cNoise(vec3(vOwn.x * 9.0, vOwn.y * 1.6, vOwn.z * 9.0)) * 0.7 + 0.3 * flake);
      base = own * (0.55 + 0.9 * flake) * mix(1.0, 0.55 + 0.9 * pit, px);
      base = mix(base, own * vec3(1.55, 1.12, 0.75), fresh * 0.7 * (1.0 - scale));
      base = mix(base, own * vec3(0.27, 0.24, 0.26) + vec3(0.012, 0.007, 0.006) * pit, scale * 0.88);
      eaten = scale * 0.35 + pit * 0.3; chrome = 0.0; black = 0.0; seam = 0.0; run = 0.0;
    }
    diffuseColor.rgb = mix(mix(base, shiny, chrome), oiled, black) * (1.0 - 0.55 * seam);
    cRough = mix(mix(0.82 - 0.12 * fine, mix(0.16 + 0.16 * mid, 0.85, creep), chrome), 0.36 + 0.22 * mid, black);
    cMetal = mix(mix(0.25, mix(0.92, 0.2, creep), chrome), 0.55, black);
    cHigh = (fine * 0.035 + eaten * 0.02) * px * (1.0 - 0.8 * black);`,
    glow,
  );
  mat.side = THREE.FrontSide;
  return inAir(mat, {
    key: `town-${key}`,
    ownSand: true,
    colour: `
    {
      // Sand blown against its foot, and a little lying on what is flat.
      vec3 upN = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
      float n = airNoise(vAirP.xz * 0.5) * 0.6 + airNoise(vAirP.xz * 1.7) * 0.4;
      settled = clamp(max(smoothstep(0.4 + 2.2 * n, 0.0, vOwn.y) * 0.9, smoothstep(0.7, 0.97, upN.y) * (0.1 + 0.75 * n)), 0.0, 1.0) * step(${FIRED + 1}.0, vPlate.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.19, 0.09) * (0.8 + 0.35 * n), settled);
    }`,
  });
}

/** All the cloth of a town as one mesh, brighter where its lamps shine on it. */
export function clothOf(f: TownForge): THREE.Mesh {
  const m = f.lot.finish();
  const { position: p, color } = m.geometry.attributes;
  for (let i = 0; i < p.count; i++) {
    let lit = 1;
    for (const s of f.spills) {
      const d = Math.hypot(p.getX(i) - s.at.x, p.getY(i) - s.at.y, p.getZ(i) - s.at.z) / s.reach;
      if (d < 1) lit += s.power * (1 - d) ** 2 * 0.4;
    }
    lit = Math.min(lit, 1.4);
    color.setXYZ(i, color.getX(i) * lit, color.getY(i) * lit, color.getZ(i) * lit);
  }
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Light lying on the sand: x, z in the town, how far it reaches, how strong, and how long it is
 * drawn out along `turn` (1: round). */
export interface Pool {
  x: number;
  z: number;
  r: number;
  power: number;
}

/** Every pool of light, or every dark stain, of a town as one drawing laid on its floor. */
export function pools(
  spots: Pool[],
  floor: (x: number, z: number) => number,
  colour: string,
  dark = false,
): THREE.Mesh {
  const n = 10;
  const pos: number[] = [];
  const at: number[] = [];
  const idx: number[] = [];
  for (const s of spots) {
    const first = pos.length / 3;
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const [u, v] = [(i / n) * 2 - 1, (j / n) * 2 - 1];
        const [x, z] = [s.x + u * s.r, s.z + v * s.r];
        pos.push(x, floor(x, z) + 0.09, z);
        at.push(u, v, s.power);
      }
    const w = n + 1;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = first + j * w + i;
        idx.push(k, k + w, k + 1, k + 1, k + w, k + w + 1);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  const c = new THREE.Color(colour).convertLinearToSRGB();
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uBeat: { value: 1 }, uC: { value: new THREE.Vector3(c.r, c.g, c.b) } },
      vertexShader: `attribute vec3 aAt; varying vec3 vAt; varying vec3 vW;
        void main(){ vAt = aAt; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= 0.00006 * gl_Position.w; }`,
      fragmentShader: `uniform vec3 uC; uniform float uBeat; varying vec3 vAt; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float d = length(vAt.xy);
          float n = airNoise(vW.xz * 1.3) * 0.6 + airNoise(vW.xz * 4.7) * 0.4;
          ${
            dark
              ? 'float a = smoothstep(1.0, 0.35, d + (n - 0.5) * 0.6) * vAt.z; gl_FragColor = vec4(uC, a);'
              : 'float a = pow(max(0.0, 1.0 - d), 1.7) * vAt.z * (0.8 + 0.4 * n) * (1.0 - marsHaze(vW)); gl_FragColor = vec4(uC * a * uBeat, 1.0);'
          }
        }`,
      transparent: true,
      blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  m.renderOrder = dark ? 3 : 4;
  return m;
}

/** Smoke from a stove or a stack: where, how wide at the mouth, how high it climbs. */
export interface Smoke {
  at: THREE.Vector3;
  wide: number;
  high: number;
}

/** Slow smoke leaning on the wind. `lit` is the colour that lights it from below. */
export function smokes(
  spots: Smoke[],
  colour: string,
  lit: string,
  thick = 0.5,
  pace = 0.05,
): THREE.Mesh {
  const each = 9;
  const at: number[] = [];
  const look: number[] = [];
  spots.forEach((s, i) => {
    for (let j = 0; j < each; j++) {
      at.push(s.at.x, s.at.y, s.at.z, (j / each + i * 0.137) % 1);
      look.push(s.wide, s.high);
    }
  });
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  g.setAttribute('aLook', new THREE.InstancedBufferAttribute(new Float32Array(look), 2));
  g.instanceCount = at.length / 4;
  const srgb = (h: string) => {
    const c = new THREE.Color(h).convertLinearToSRGB();
    return new THREE.Vector3(c.r, c.g, c.b);
  };
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uC: { value: srgb(colour) }, uLit: { value: srgb(lit) } },
      vertexShader: `attribute vec4 aAt; attribute vec2 aLook; uniform float uAirT;
        varying vec2 vU; varying float vA; varying float vSeed; varying vec3 vW; varying float vLow;
        void main(){
          vU = uv - 0.5; vSeed = aAt.w * 31.0;
          float u = fract(uAirT * ${pace.toFixed(3)} + aAt.w);
          float rise = aLook.y;
          vec3 p = aAt.xyz + vec3(0.0, (1.0 - pow(1.0 - u, 1.5)) * rise, 0.0);
          vec4 w = modelMatrix * vec4(p, 1.0);
          w.xz += vec2(-0.9, 0.2) * u * u * rise * 0.7 + sin(vec2(1.7, 2.3) * vSeed + u * 5.0) * rise * 0.035 * u;
          vW = w.xyz; vLow = 1.0 - u;
          vA = smoothstep(0.0, 0.1, u) * pow(1.0 - u, 1.2);
          float s = aLook.x * mix(1.6, 9.0, u); float a = vSeed + u * 0.9;
          vec4 v = viewMatrix * w; v.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * s;
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `uniform vec3 uC; uniform vec3 uLit; varying vec2 vU; varying float vA; varying float vSeed; varying vec3 vW; varying float vLow; ${AIR_GLSL}
        void main(){
          float r = length(vU) * 2.0;
          float n = airNoise(vU * 5.0 + vSeed) * 0.65 + airNoise(vU * 12.0 - vSeed) * 0.35;
          float a = smoothstep(1.0, 0.2, r + (n - 0.5) * 0.9) * vA * ${thick.toFixed(2)};
          if (a < 0.004) discard;
          vec3 c = mix(uC, uLit, pow(vLow, 2.0) * 0.55) * (0.72 + 0.55 * n);
          c += vec3(0.30, 0.18, 0.09) * pow(max(dot(normalize(vW - cameraPosition), uSun), 0.0), 5.0) * (1.0 - uGloom);
          gl_FragColor = vec4(marsAir(c, vW), a);
        }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}

/* ── Small things ─────────────────────────────────────────── */

export function barrel(f: TownForge, x: number, z: number, y = 0) {
  f.shaft([0.62, 0.62, 1.9], [x, y, z], 'copper', { seg: 14, plate: 1.6 });
  for (const h of [0.05, 0.62, 1.24, 1.86])
    f.at(x, y, z, 0, () => f.hoop(0.64, 0.045, h, 'burnt', 0, TAU, 14));
}

/** What a bowl of fire is like: how wide, how high its rim, and how high it burns (m). */
export interface Bowl {
  r?: number;
  rim?: number;
  high?: number;
  /** Without legs it hangs on, or lies in, whatever you put under it. */
  legs?: boolean;
}

/** A bowl's wall from its foot, over the lip and down inside: across, and up from the rim (widths). */
const BOWL: [number, number][] = [
  [0.02, -0.6],
  [0.3, -0.6],
  [0.48, -0.56],
  [0.64, -0.48],
  [0.78, -0.37],
  [0.88, -0.25],
  [0.95, -0.12],
  [0.99, 0],
  [1.05, 0.025],
  [1.065, 0.04],
  [1.05, 0.055],
  [0.975, 0.03],
  [0.93, -0.1],
  [0.86, -0.22],
  [0.75, -0.34],
  [0.5, -0.45],
  [0.02, -0.48],
];
/** Its rust outside, where hands and weather have rubbed the lip, and the soot inside. */
const RUST = { out: '#a5512a', lip: '#b8734a', in: '#2b1710' };

/**
 * An old bowl of rusty metal on three legs, beaten out by hand and burnt through at its lip, with
 * coals in it and fire over them (asked 2026-12-27: "fires should be in more like rusty bowls").
 */
export function fireBowl(
  f: TownForge,
  x: number,
  z: number,
  y = 0,
  lag = 0,
  { r = 1.2, rim = 1.6, high = 4.2 * r, legs = true }: Bowl = {},
) {
  const seed = f.burning.length;
  const g = beatenBowl(r, seed);
  f.at(x, y + rim, z, seed * 1.9, () => {
    f.add(g, 'burnt', rusted(g));
    // A band riveted round it, and two rings to carry it by.
    f.hoop(0.965 * r, 0.035 * r, -0.13 * r, 'iron', 0, TAU, 30);
    f.round(12, () =>
      f.add(new THREE.SphereGeometry(0.035 * r, 6, 4).translate(r, -0.13 * r, 0), 'burnt'),
    );
    f.round(2, () =>
      f.add(
        new THREE.TorusGeometry(0.1 * r, 0.02 * r, 5, 14).translate(0, -0.23 * r, 1.0 * r),
        'iron',
      ),
    );
    if (legs)
      f.dyed('#4a2a1c', () => {
        const t = 0.042 * r + 0.018;
        f.round(3, () => {
          f.bar(V(0.99 * r, -0.1 * r, 0), V(0.74 * r, -rim * 0.62, 0), t, 'burnt', 6);
          f.bar(V(0.74 * r, -rim * 0.62, 0), V(0.98 * r, -rim - 0.1, 0), t, 'burnt', 6);
        });
        if (rim > 0.8 * r) f.hoop(0.74 * r, t * 0.7, -rim * 0.62, 'burnt', 0, TAU, 24);
      });
    f.burn(0, -0.2 * r, 0, 0.78 * r, high, lag, 0.82 * r);
  });
}

function beatenBowl(r: number, seed: number): THREE.BufferGeometry {
  const seg = 64;
  const g = new THREE.LatheGeometry(
    BOWL.map(([a, b]) => new THREE.Vector2(a, b)),
    seg,
  );
  const p = g.attributes.position;
  const n = BOWL.length;
  for (let i = 0; i < p.count; i++) {
    const turn = (Math.floor(i / n) / seg) * TAU;
    const [wide, up] = BOWL[i % n];
    const lip = Math.max(0, 1 + Math.min(0, up - 0.02) * 4) * (wide > 0.7 ? 1 : 0);
    // Out of round and hammered all over; its lip bent, and eaten through in two places.
    const dent =
      0.016 * Math.sin(turn * 2 + seed) +
      0.012 * Math.sin(turn * 7 + up * 11 + seed * 3) +
      0.009 * Math.sin(turn * 17 - up * 23 + seed * 5);
    const eaten = (at: number, w: number) => {
      const off = Math.abs(Math.atan2(Math.sin(turn - at), Math.cos(turn - at))) / w;
      return off < 1 ? (1 - off ** 3) * (0.8 + 0.2 * Math.sin(turn * 41)) : 0;
    };
    const bite = 0.17 * eaten(seed * 2.1, 0.24) + 0.1 * eaten(seed + 2.6, 0.13);
    const k = 1 + dent;
    p.setXYZ(
      i,
      p.getX(i) * k * r,
      (up + lip * (0.014 * Math.sin(turn * 3 + seed * 2) + 0.007 * Math.sin(turn * 19) - bite)) * r,
      p.getZ(i) * k * r,
    );
    g.attributes.uv.setXY(i, 0.5, FIRED);
  }
  g.computeVertexNormals();
  // The two edges where it closes are one.
  const q = g.attributes.normal;
  for (let j = 0; j < n; j++) {
    const m = V(
      q.getX(j) + q.getX(j + seg * n),
      q.getY(j) + q.getY(j + seg * n),
      q.getZ(j) + q.getZ(j + seg * n),
    ).normalize();
    for (const i of [j, j + seg * n]) q.setXYZ(i, m.x, m.y, m.z);
  }
  return g;
}

function rusted(g: THREE.BufferGeometry): Float32Array {
  const n = BOWL.length;
  const own = BOWL.map((_, i) => new THREE.Color(i < 7 ? RUST.out : i < 12 ? RUST.lip : RUST.in));
  const out = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < out.length / 3; i++) own[i % n].toArray(out, i * 3);
  return out;
}

export function crate(f: TownForge, x: number, z: number, s: number, turn: number, y = 0) {
  f.at(x, y, z, turn, () => {
    f.box([s, s, s], [0, 0, 0], 'burnt', { plate: 1.1 });
    for (const a of [-1, 1])
      for (const b of [-1, 1]) f.box([0.14, s + 0.06, 0.14], [(a * s) / 2, 0, (b * s) / 2], 'iron');
  });
}

/** A lamp under a tin shade on an arm, hanging out from a wall toward +x. */
export function wallLamp(f: TownForge, x: number, y: number, z: number, reach = 9, power = 1.4) {
  f.pipe(
    [
      [x - 0.1, y, z],
      [x + 0.5, y + 0.45, z],
      [x + 1.1, y + 0.25, z],
    ],
    0.05,
    'iron',
    5,
  );
  f.shaft([0.46, 0.1, 0.32], [x + 1.1, y - 0.02, z], 'iron', { seg: 12 });
  f.add(new THREE.SphereGeometry(0.2, 10, 8).translate(x + 1.1, y - 0.05, z), 'neon');
  f.lamp(x + 1.1, y - 0.2, z, reach, power, 3.4);
}

/** Bulbs on a wire between two places. */
export function bulbs(
  f: TownForge,
  a: [number, number, number],
  b: [number, number, number],
  sag: number,
) {
  f.cable(a, b, sag, 0.035);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const n = Math.round(l / 2.1);
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const p = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u) as [number, number, number];
    p[1] -= sag * 4 * u * (1 - u) + 0.24;
    f.add(new THREE.SphereGeometry(0.13, 8, 6).translate(...p), 'neon');
    f.lamp(...p, 6.5, 0.4, 1.5);
  }
}

/** A market stall facing +x: a counter, a cloth on poles, a lamp, and what is for sale. */
export function stall(f: TownForge, dye: Dye, goods: readonly string[], seed: number) {
  const w = 4.4;
  for (const z of [-w / 2, w / 2]) {
    f.box([0.16, 4.5, 0.16], [0.9, 0, z], 'iron');
    f.box([0.16, 3.7, 0.16], [-1.7, 0, z], 'iron');
  }
  f.box([1.3, 1.3, w], [0.3, 0, 0], 'burnt', { plate: 1.2 });
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.28);
  f.at(-0.4, 4.15, 0, q, () =>
    f.dyed(DYES[dye], () => f.box([3.6, 0.07, w + 0.7], [0, 0, 0], 'sand', { plate: 40 })),
  );
  f.cloth(V(1.38, 4.7, -w / 2 - 0.3), V(1.38, 4.7, w / 2 + 0.3), 0.9, dye, seed, 0.7, {
    loose: 0.5,
  });
  for (let i = 0; i < 15; i++) {
    const k = (seed * 0.37 + i * 0.618) % 1;
    const s = 0.2 + 0.26 * k;
    const at: [number, number, number] = [
      -0.05 + 0.32 * (i % 3),
      1.3,
      -w * 0.44 + (i / 14) * w * 0.88,
    ];
    f.dyed(goods[i % goods.length], () =>
      i % 3
        ? f.shaft([s * 0.6, s * 0.5, s * 1.8], at, 'copper', { seg: 9 })
        : f.box([s, s, s * 1.3], at, 'copper'),
    );
  }
  f.bar(V(0.5, 4.3, 0), V(0.5, 3.6, 0), 0.03, 'iron');
  f.shaft([0.4, 0.08, 0.28], [0.5, 3.35, 0], 'iron', { seg: 12 });
  f.add(new THREE.SphereGeometry(0.17, 10, 8).translate(0.5, 3.3, 0), 'neon');
  f.lamp(0.7, 3, 0, 9, 1.7, 3.1);
}

/** Finishes a town: its metal, its lights, and one beat (lib/art/faction-towns.ts) for all of them. */
export function beating(g: THREE.Group, beat: (t: number) => number) {
  const lights: { colour: THREE.Color }[] = [];
  const uniforms: THREE.IUniform[] = [];
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.userData.light) lights.push({ colour: (o.material as THREE.MeshBasicMaterial).color });
    const u = (o.material as THREE.ShaderMaterial).uniforms?.uBeat;
    if (u) uniforms.push(u);
  });
  g.userData.tick = (t: number) => {
    const k = beat(t);
    // The fires and what runs in the pipes keep the planet's own time.
    PULSE.value = t;
    for (const l of lights) l.colour.setScalar(k);
    for (const u of uniforms) u.value = k;
  };
}
