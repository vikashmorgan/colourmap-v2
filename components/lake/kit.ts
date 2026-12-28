/**
 * What Jack's place is made of (docs/specs/drive-jack-lake.md). Wood, brass, stone, cloth and lamps
 * share one skin: each piece brings its own colour and shine, so a whole house is a single drawing.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NOISE } from '@/components/space/hull-skin';

export interface Stuff {
  colour: string;
  metal: number;
  rough: number;
  /** How much it lights itself. */
  glow?: number;
  /** 1: a grain runs along it; -1: skin or cloth, that does not wear. */
  wood?: number;
}
export const STUFF = {
  brass: { colour: '#b9812f', metal: 1, rough: 0.32 },
  dark: { colour: '#5f3c17', metal: 1, rough: 0.44 },
  roof: { colour: '#7a4a1c', metal: 1, rough: 0.42 },
  wood: { colour: '#4a2210', metal: 0, rough: 0.52, wood: 1 },
  wall: { colour: '#5a2a12', metal: 0, rough: 0.5, wood: 1 },
  post: { colour: '#2c1d14', metal: 0.1, rough: 0.75 },
  hide: { colour: '#2b1109', metal: 0, rough: 0.4 },
  gold: { colour: '#d98f22', metal: 1, rough: 0.4 },
  note: { colour: '#5b5c3a', metal: 0, rough: 0.9 },
  band: { colour: '#8a5a1c', metal: 0, rough: 0.8 },
  bulb: { colour: '#ffbe5e', metal: 0, rough: 1, glow: 1.6 },
  lamp: { colour: '#ffa53c', metal: 0, rough: 1, glow: 1.3 },
  emerald: { colour: '#0f8f52', metal: 0.1, rough: 0.12, glow: 0.12 },
  amber: { colour: '#d06c08', metal: 0.1, rough: 0.12, glow: 0.14 },
  violet: { colour: '#6a2cc0', metal: 0.1, rough: 0.12, glow: 0.14 },
  silver: { colour: '#b9a88c', metal: 1, rough: 0.24 },
  black: { colour: '#0a0806', metal: 0.2, rough: 0.08 },
  fur: { colour: '#8a7254', metal: 0, rough: 0.95 },
} as const satisfies Record<string, Stuff>;

export const TAU = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Gathers pieces, and makes one shape of them. */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];

  /** `fine`: for a computer, not for a phone; whoever adds pieces may ask. */
  constructor(readonly fine = true) {}

  /** `tinted`: the piece keeps the colours it brings. */
  add(geo: THREE.BufferGeometry, stuff: Stuff, at?: THREE.Matrix4, tinted = false): this {
    const g = geo.index ? geo.clone() : indexed(geo.clone());
    const n = g.attributes.position.count;
    const c = new THREE.Color(stuff.colour);
    const colour = new Float32Array(n * 3);
    const look = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      c.toArray(colour, i * 3);
      look.set([stuff.rough, stuff.metal, stuff.glow ?? 0, stuff.wood ?? 0], i * 4);
    }
    for (const name of Object.keys(g.attributes))
      if (name !== 'position' && name !== 'normal' && !(tinted && name === 'color'))
        g.deleteAttribute(name);
    if (!tinted) g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    g.setAttribute('aLook', new THREE.BufferAttribute(look, 4));
    if (at) g.applyMatrix4(at);
    this.parts.push(g);
    return this;
  }

  /** The same piece at many places. */
  many(geo: THREE.BufferGeometry, stuff: Stuff, at: THREE.Matrix4[]): this {
    for (const m of at) this.add(geo, stuff, m);
    return this;
  }

  done(): THREE.BufferGeometry {
    const g = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    this.parts = [];
    return g;
  }
}

function indexed(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  return g;
}

/** Turned `a` about up, `k` as big, at a place. */
export const place = (x: number, y: number, z: number, a = 0, k = 1) =>
  new THREE.Matrix4()
    .makeRotationY(a)
    .scale(V(k, k, k))
    .setPosition(x, y, z);
/** `n` places round a ring, each facing out. */
export const ringOf = (n: number, r: number, y: number, off = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + off) / n) * TAU;
    return place(Math.sin(a) * r, y, Math.cos(a) * r, a);
  });
export const tube = (r0: number, r1: number, h: number, n = 24, open = false) =>
  new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
export const hoop = (r: number, t: number, n = 60) =>
  new THREE.TorusGeometry(r, t, 8, n).rotateX(Math.PI / 2);
export const bend = (pts: THREE.Vector3[], r: number, every = 0.5, sides = 8) => {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  return new THREE.TubeGeometry(c, Math.max(6, Math.round(c.getLength() / every)), r, sides);
};

/** The one skin. `fine`: with a grain you can feel. */
export function skin(env: THREE.Texture | null, fine: boolean): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 1,
    roughness: 1,
    envMap: env,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 aLook; varying vec4 vLook; varying vec3 vIn;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLook = aLook; vIn = position;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec4 vLook; varying vec3 vIn; float wear; ${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        wear = cFbm(vIn * mix(vec3(2.4), vec3(0.8, 0.9, 7.0), max(vLook.w, 0.0)));
        diffuseColor.rgb *= mix(mix(0.5, 1.25, smoothstep(0.25, 0.75, wear)), 1.0, mix(min(vLook.z, 1.0), 0.86, max(-vLook.w, 0.0)));`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor = clamp(vLook.x * (0.7 + 0.7 * wear), 0.05, 1.0);',
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vLook.y;')
      .replace(
        '#include <normal_fragment_maps>',
        fine
          ? '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, wear * 0.012 * step(-0.5, vLook.w));'
          : '#include <normal_fragment_maps>',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += diffuseColor.rgb * vLook.z;',
      );
  };
  m.customProgramCacheKey = () => `lake-skin-${fine}`;
  return m;
}
