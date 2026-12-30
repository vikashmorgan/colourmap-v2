/**
 * What the communists' three rooms share (docs/specs/drive-communist-insides.md): how a room is put
 * together, its lamps, a polished floor that shows the room again, and pictures laid in small stones.
 */

import * as THREE from 'three';
import { ball, box, inAt, LOOKS, lathe } from '@/components/jazz/furniture';
import { lit, neonSkin } from '@/components/jazz/neon';
import { haze, worked } from '@/components/jazz/skins';
import { hoop, Kit, place, STUFF, type Stuff, skin, TAU, tube, V } from '@/components/lake/kit';
import { NOISE } from '@/components/space/hull-skin';

export type P3 = [number, number, number];
export const PAINT = {
  oxblood: { colour: '#7a2a1e', metal: 0.1, rough: 0.5, wood: -0.6 },
  green: { colour: '#5f7a62', metal: 0.1, rough: 0.45, wood: -0.6 },
  ochre: { colour: '#c08a34', metal: 0.1, rough: 0.5, wood: -0.6 },
  blue: { colour: '#6f8b92', metal: 0.1, rough: 0.5, wood: -0.6 },
  cream: { colour: '#cdb98f', metal: 0, rough: 0.7, wood: -0.6 },
  red: { colour: '#a3241a', metal: 0.05, rough: 0.55, wood: -0.6 },
  iron: { colour: '#3a2c24', metal: 0.75, rough: 0.55 },
  steel: { colour: '#9c8c78', metal: 1, rough: 0.34 },
  black: { colour: '#241b17', metal: 0.4, rough: 0.42 },
  stone: { colour: '#5d2219', metal: 0, rough: 0.24, wood: -1 },
  concrete: { colour: '#9a8468', metal: 0, rough: 0.9 },
  leather: { colour: '#4a1c12', metal: 0, rough: 0.36, wood: -1 },
  wood: { colour: '#5a2f18', metal: 0, rough: 0.42, wood: 1 },
  plank: { colour: '#7c5230', metal: 0, rough: 0.7, wood: 1 },
  brass: STUFF.brass,
} as const satisfies Record<string, Stuff>;

/** Always the same uneven number (0 to 1) for the same i and k. */
export const odd = (i: number, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** How much of a room there is: all for a picture, most to walk in, few on a phone. */
export type Many = 'all' | 'most' | 'few';
export const RANK: Record<Many, number> = { few: 0, most: 1, all: 2 };

export class Room {
  readonly group = new THREE.Group();
  readonly clock = { value: 0 };
  readonly kit: Kit;
  private readonly glass: Kit;
  /** Cloth, floors and walls that have a skin of their own wear the room's light too. */
  private readonly mats: THREE.MeshStandardMaterial[] = [];
  readonly stuff: THREE.MeshStandardMaterial;
  private readonly each: ((t: number) => void)[] = [];

  constructor(
    readonly fine = true,
    readonly many: Many = 'all',
  ) {
    this.kit = new Kit(fine);
    this.glass = new Kit(fine);
    this.stuff = this.worn(skin(null, fine));
  }

  worn<M extends THREE.MeshStandardMaterial>(m: M): M {
    this.mats.push(m);
    return m;
  }

  mesh(g: THREE.BufferGeometry, m: THREE.Material, casts = true): THREE.Mesh {
    const o = new THREE.Mesh(g, m);
    o.castShadow = casts;
    o.receiveShadow = true;
    this.group.add(o);
    return o;
  }

  onTick(f: (t: number) => void) {
    this.each.push(f);
  }

  /** A lamp that throws shadows. A room has room for six of them. */
  spot(c: string, power: number, from: P3, to: P3, angle: number, soft = 0.6, reach = 60) {
    const l = new THREE.SpotLight(c, power, reach, angle, soft, 1.2);
    l.position.set(...from);
    l.target.position.set(...to);
    l.castShadow = this.many !== 'few';
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.03;
    l.shadow.radius = 4;
    l.shadow.camera.near = 0.3;
    this.group.add(l, l.target);
    return l;
  }

  /** A lamp without shadows. `for` whom it hangs: everybody, those who walk here on a computer, a picture. */
  point(
    c: string,
    power: number,
    x: number,
    y: number,
    z: number,
    reach: number,
    who: Many = 'few',
  ) {
    const l = new THREE.PointLight(c, power, reach, 1.6);
    l.position.set(x, y, z);
    if (RANK[who] <= RANK[this.many]) this.group.add(l);
    return l;
  }

  /** The light from everywhere; with fewer lamps there is more of it. */
  sky(over: string, under: string, power: number, few = 1.5) {
    const k = { all: 1, most: 1.1, few }[this.many];
    this.group.add(new THREE.HemisphereLight(over, under, power * k));
  }

  air(spots: Parameters<typeof haze>[0], colour: string) {
    this.group.add(haze(spots, colour, this.clock));
  }

  /** All that was gathered becomes two shapes. */
  close() {
    this.mesh(this.kit.done(), this.stuff);
    if (this.lit) this.mesh(this.glass.done(), neonSkin(), false);
  }

  private lit = false;
  /** Adds glass that is lit. */
  glow(g: THREE.BufferGeometry, colour: string, at: THREE.Matrix4) {
    this.lit = true;
    this.glass.add(g, lit(colour), at);
  }

  dress(env: THREE.Texture) {
    for (const m of this.mats) {
      m.envMap = env;
      m.envMapIntensity = 1;
      m.needsUpdate = true;
    }
  }

  update(t: number) {
    this.clock.value = t;
    for (const f of this.each) f(t);
  }
}

/** A floor you can see the room in. `shine` is GLSL for how much of it (0 to 1), from `w`, `c`, `r`. */
export class Mirror {
  readonly uniforms = {
    uMir: { value: null as THREE.Texture | null },
    uMat: { value: new THREE.Matrix4() },
    uOn: { value: 0 },
  };
  private target: THREE.WebGLRenderTarget | null = null;
  floor: THREE.Mesh | null = null;

  skin(key: string, look: string, blur = 0.012): THREE.MeshStandardMaterial {
    const m = worked(key, `float shine = 0.0; ${look} jS = shine;`);
    const before = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r);
      Object.assign(s.uniforms, this.uniforms);
      s.fragmentShader = s.fragmentShader
        .replace(
          'varying vec3 jW;',
          'varying vec3 jW; float jS; uniform sampler2D uMir; uniform mat4 uMat; uniform float uOn;',
        )
        .replace(
          'totalEmissiveRadiance += jE;',
          `totalEmissiveRadiance += jE;
          if (uOn > 0.5) {
            vec4 q = uMat * vec4(jW, 1.0); vec2 at = q.xy / q.w; vec3 sum = vec3(0.0);
            vec2 off = (vec2(cNoise(jW * 3.0), cNoise(jW * 3.0 + 9.0)) - 0.5) * 0.008;
            float a = 6.2831 * cHash(vec3(gl_FragCoord.xy, 1.0));
            for (int i = 0; i < 10; i++) { float k = float(i) / 10.0; float t = a + float(i) * 2.4;
              sum += min(texture2D(uMir, at + off + vec2(cos(t) * 0.35, sin(t)) * sqrt(k) * ${blur.toFixed(4)} * (0.4 + 2.0 * jR)).rgb, vec3(1.6)); }
            float f = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);
            totalEmissiveRadiance += sum / 10.0 * jS * (0.16 + 0.84 * f);
          }`,
        )
        // One pixel that is not a number would put out the light of the whole room (roomLight).
        .replace(
          '#include <opaque_fragment>',
          'for (int i = 0; i < 3; i++) if (!(outgoingLight[i] >= 0.0 && outgoingLight[i] < 3.0)) outgoingLight[i] = 3.0;\n#include <opaque_fragment>',
        );
    };
    m.customProgramCacheKey = () => `mirror-${key}`;
    return m;
  }

  /** Takes the room as it stands on its head, for this camera. */
  look(
    r: THREE.WebGLRenderer,
    scene: THREE.Scene,
    cam: THREE.PerspectiveCamera,
    w: number,
    h: number,
  ) {
    if (!this.floor) return;
    this.target?.dispose();
    this.target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    const way = cam.getWorldDirection(V());
    const up = V(0, 1, 0).applyQuaternion(cam.quaternion);
    const c = cam.clone();
    c.position.set(cam.position.x, -cam.position.y, cam.position.z);
    c.up.set(up.x, -up.y, up.z);
    c.lookAt(c.position.x + way.x, c.position.y - way.y, c.position.z + way.z);
    c.updateMatrixWorld(true);
    c.projectionMatrix.copy(cam.projectionMatrix);
    this.floor.visible = false;
    this.uniforms.uOn.value = 0;
    r.setRenderTarget(this.target);
    r.render(scene, c);
    r.setRenderTarget(null);
    this.floor.visible = true;
    this.uniforms.uMir.value = this.target.texture;
    this.uniforms.uMat.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(c.projectionMatrix)
      .multiply(c.matrixWorldInverse);
    this.uniforms.uOn.value = 1;
  }
}

/** A picture laid in small stones, some of them fallen out; `vary`
 * is how far one stone's tone is from the next. Its uv is in metres; it is `wide` by `high`. */
export function mosaic(
  wide: number,
  high: number,
  draw: (c: CanvasRenderingContext2D) => void,
  { stone = 0.05, lost = 0.3, px = 110, vary = 0.62 } = {},
): THREE.MeshStandardMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = wide * px;
  canvas.height = high * px;
  // None in a test, where nothing is drawn.
  const c = canvas.getContext('2d');
  c?.scale(px, px);
  if (c) draw(c);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = worked(
    `mosaic-${wide}-${high}-${vary}`,
    `vec2 g = p / ${stone.toFixed(3)}; g += (vec2(cNoise(vec3(p * 2.3, 1.0)), cNoise(vec3(p * 2.3, 8.0))) - 0.5) * 1.6; vec2 id = floor(g); vec2 f = fract(g);
     float t = cHash(vec3(id, 2.0)); float t2 = cHash(vec3(id, 6.0));
     vec2 at = p / vec2(${wide.toFixed(3)}, ${high.toFixed(3)}); vec2 cell = (id + 0.5) * ${stone.toFixed(3)} / vec2(${wide.toFixed(3)}, ${high.toFixed(3)});
     vec3 k = texture2D(uPic, mix(at, cell, 0.9)).rgb; vec2 q = min(f, 1.0 - f); float in1 = smoothstep(0.03, 0.13, min(q.x, q.y) - 0.03 * t2); in1 = mix(in1, 0.88, smoothstep(0.18, 0.6, length(fwidth(p)) / ${stone.toFixed(3)}));
     float gone = smoothstep(${(0.92 - lost * 0.4).toFixed(3)}, ${(0.935 - lost * 0.4).toFixed(3)}, cFbm(vec3(p * 0.9, 4.0)) + 0.16 * t);
     float dirt = cFbm(vec3(p * vec2(2.0, 0.6), 2.0));
     c = k * (${(0.99 - vary / 2).toFixed(3)} + ${vary.toFixed(3)} * t) * (0.6 + 0.6 * dirt); float gold = step(0.55, k.r) * step(k.b, 0.3) * step(0.3, k.g) * step(0.35, t2);
     m = gold * 0.85; r = 0.22 + 0.4 * t2 + 0.25 * dirt; vec3 bed = vec3(0.4, 0.31, 0.22) * (0.5 + 0.6 * dirt);
     float s = in1 * (1.0 - gone); c = mix(bed * 0.75, c, s); m *= s; r = mix(0.95, r, s); h = s * (0.008 + 0.006 * t2);`,
  );
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.uniforms.uPic = { value: map };
    s.fragmentShader = s.fragmentShader.replace(
      'varying vec3 jW;',
      'varying vec3 jW; uniform sampler2D uPic;',
    );
  };
  return m;
}

/** Coloured glass with light behind it: uneven, brighter toward the middle `at`. */
export function stained(colour: string, at: THREE.Vector3, reach: number): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({
    color: colour,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uAt = { value: at };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 gP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ngP = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 gP; uniform vec3 uAt; ${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float far = length(gP - uAt) / ${reach.toFixed(2)}; float n = cFbm(gP * 1.6); float ripple = cFbm(gP * vec3(9.0, 3.0, 9.0));
        diffuseColor.rgb *= mix(1.25, 0.42, smoothstep(0.0, 1.0, far)) * (0.55 + 0.6 * n + 0.35 * ripple);`,
      );
  };
  m.customProgramCacheKey = () => `stained-${reach}`;
  return m;
}

/** The corners of a star, its first point up. */
export const starLine = (r: number, inner = 0.4) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i / 10) * TAU;
    const d = i % 2 ? r * inner : r;
    return new THREE.Vector2(Math.cos(a) * d, Math.sin(a) * d);
  });
export const starShape = (r: number, inner = 0.4) => new THREE.Shape(starLine(r, inner));
/** A flat star with some depth, looking along +z. */
export const starPlate = (r: number, deep: number, bevel = 0.02) =>
  new THREE.ExtrudeGeometry(starShape(r), {
    depth: deep,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });

/** An enamelled works lamp hanging from `top`, its rim at `y`. */
export function worksLamp(
  o: Room,
  x: number,
  y: number,
  z: number,
  top: number,
  r = 0.42,
  paint: Stuff = PAINT.green,
) {
  const a = inAt(o.kit, place(x, y, z, 0, r / 0.42));
  o.kit.add(tube(0.012, 0.012, top - y - 0.3, 6), PAINT.iron, place(x, (top + y + 0.3) / 2, z));
  a.add(
    lathe(
      [
        [0.42, 0],
        [0.38, 0.05],
        [0.2, 0.17],
        [0.09, 0.23],
        [0.075, 0.33],
        [0.03, 0.36],
        [0, 0.36],
      ],
      32,
    ),
    paint,
  );
  a.add(
    lathe(
      [
        [0.41, 0.004],
        [0.37, 0.044],
        [0.19, 0.16],
        [0.05, 0.2],
      ],
      32,
    ),
    { colour: '#ffdca0', metal: 0, rough: 0.5, glow: 0.7, wood: -1 },
  );
  a.add(hoop(0.42, 0.01, 32), LOOKS.lacquer);
  a.add(ball(0.065, 14), { ...STUFF.bulb, glow: 4 }, 0, 0.08);
}

/** A wheel to turn: rim, spokes, hub; its axle along z. */
export function wheel(
  k: Kit,
  at: THREE.Matrix4,
  r: number,
  thick: number,
  paint: Stuff,
  spokes = 6,
) {
  const a = inAt(k, at);
  a.add(new THREE.TorusGeometry(r, thick, 12, 56), paint);
  a.add(tube(r * 0.16, r * 0.16, thick * 3.4, 20).rotateX(Math.PI / 2), paint);
  for (let i = 0; i < spokes; i++)
    a.put(
      box(thick * 1.1, r, thick * 0.8),
      paint,
      new THREE.Matrix4().makeRotationZ((i / spokes) * TAU).multiply(place(0, r / 2, 0)),
    );
  a.add(tube(r * 0.07, r * 0.07, thick * 5, 14).rotateX(Math.PI / 2), PAINT.steel);
}

/** A radiator under a wall, as in every school and barracks. Looks along +z. */
export function radiator(k: Kit, at: THREE.Matrix4, long: number, high = 0.75) {
  const a = inAt(k, at);
  for (let x = -long / 2; x <= long / 2; x += 0.085)
    a.add(
      new THREE.CapsuleGeometry(0.034, high - 0.07, 4, 10).scale(1, 1, 1.9),
      PAINT.cream,
      x,
      high / 2 + 0.12,
    );
  for (const y of [0.17, high + 0.05])
    a.add(tube(0.02, 0.02, long + 0.3, 10).rotateZ(Math.PI / 2), PAINT.cream, 0, y);
}

export { haze, lit, worked };
