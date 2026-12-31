/**
 * The aliens who cook and eat on the neon street (docs/specs/drive-street-food.md), as the game loads
 * them: public/models/street-diners.bin, written by scripts/bake-street-diners.ts out of
 * diner-bake.ts, in the format of components/canyon/folk-pack.ts. Building them while you wait took
 * four seconds. Near you their heads turn; from farther off each is one small shape.
 */

import * as THREE from 'three';
import type { AlienName } from '@/components/aliens/looks';
import { type FolkShape, type Level, wholeShape } from '@/components/canyon/folk-pack';
import type { GroovyKind } from '@/components/mothership/groovy';
import { inAir } from '@/components/space/mars-air';
import { inNeon } from '@/components/space/neon-light';
import type { FoodKind } from '@/lib/art/neon-street';
import { BIG, facing, houseOf, inStreet, RING } from '@/lib/art/street-food';
import type { Spot } from '@/lib/art/town-walk';

/** In the file, a point of an eye says how far it is from the middle of the iris, in steps after 1. */
export const EYE_STEPS = 1000;
export const DINERS_FILE = '/models/street-diners.bin';

/** What somebody does there. */
export type FoodDeed = 'cook' | 'serve' | 'eat' | 'buy';
export interface Diner {
  at: FoodKind;
  /** In the front's own space: out of the wall, along it, and which way they face there (0 is along
   * it, a quarter turn is to the street). */
  x: number;
  z: number;
  yaw: number;
  does: FoodDeed;
  who: AlienName;
  wears: GroovyKind;
  /** What their shirt was dyed with after it was printed. */
  dye?: string;
}
const STREET = Math.PI / 2;
const WALL = -Math.PI / 2;

/** No two are the same alien, so each goes by that name in the file. */
export const DINERS: readonly Diner[] = [
  { at: 'kitchen', x: -1.85, z: -1, yaw: STREET, does: 'cook', who: 'ladle', wears: 'daisy' },
  { at: 'kitchen', x: 1, z: -5.6, yaw: WALL + 0.3, does: 'eat', who: 'pine', wears: 'swirl' },
  {
    at: 'kitchen',
    x: 1,
    z: 2.6,
    yaw: WALL - 0.3,
    does: 'eat',
    who: 'roots',
    wears: 'vine',
    dye: '#e8a24a',
  },
  {
    at: 'diner',
    x: RING.x,
    z: 5,
    yaw: STREET,
    does: 'serve',
    who: 'whisk',
    wears: 'waves',
    dye: '#f0b45a',
  },
  {
    at: 'diner',
    x: -6.05,
    z: 1.9,
    yaw: STREET,
    does: 'eat',
    who: 'twin',
    wears: 'daisy',
    dye: '#e8d0c0',
  },
  {
    at: 'diner',
    x: -6.05,
    z: 3.9,
    yaw: STREET,
    does: 'eat',
    who: 'veil',
    wears: 'vine',
    dye: '#5ab0b0',
  },
  { at: 'diner', x: -6.05, z: 7.9, yaw: STREET, does: 'eat', who: 'trio', wears: 'sheepskin' },
  {
    at: 'jars',
    x: -2.75,
    z: 0.6,
    yaw: STREET,
    does: 'serve',
    who: 'brine',
    wears: 'vine',
    dye: '#e87a3a',
  },
  {
    at: 'jars',
    x: 1.3,
    z: -3.5,
    yaw: WALL,
    does: 'buy',
    who: 'finring',
    wears: 'waves',
    dye: '#f0c050',
  },
  { at: 'smokehouse', x: -2.75, z: 1.6, yaw: STREET, does: 'serve', who: 'smoke', wears: 'swirl' },
  { at: 'smokehouse', x: 1.3, z: -2, yaw: WALL, does: 'buy', who: 'quiff', wears: 'daisy' },
];

/** Nearer than this somebody is drawn finely, and how many at once (m). */
const NEAR = { phone: { far: 16, most: 3 }, full: { far: 30, most: 6 } };
/** From here on nobody is made out at all (m). */
const GONE = 95;
/** Nearer than this they look at you (m), and how far round their necks go. */
const SEES = 11;
const NECK = 0.9;

/** Their skin and cloth, in the light of the signs and a little of the room's own: under red neon
 * alone a blue face is grey. */
function skin(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aHow; varying vec2 vHow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHow = aHow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vHow;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float eye = step(0.5, vHow.y); float ring = (vHow.y - 1.0) / ${EYE_STEPS}.0;
        // A wide round pupil in the iris, and the ball dark round it, as in components/aliens/flesh.ts.
        diffuseColor.rgb *= mix(1.0, mix(0.16, 1.0, 1.0 - smoothstep(0.93, 1.04, ring)) * (0.03 + 0.97 * smoothstep(0.57, 0.65, ring)), eye);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.1, eye);',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = min(vHow.x, 1.0) * 0.6;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 upV = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
        float room = 0.21 + 0.25 * max(0.0, normal.z) + 0.17 * dot(normal, upV);
        totalEmissiveRadiance += (eye > 0.5 ? diffuseColor.rgb : vColor.rgb) * (vHow.x > 1.5 ? 1.4 : max(0.05, room));`,
      );
  };
  mat.customProgramCacheKey = () => 'street-diner';
  return inNeon(inAir(mat, { key: 'street-diner', ownSand: true }), 0.7);
}

/** Some parts of somebody as one shape. */
function shapeOf(file: Map<string, FolkShape>, who: AlienName, parts: string[], level: Level) {
  const g = wholeShape(
    parts.map((part) => {
      const s = file.get(`${who} ${part} ${level}`);
      if (!s) throw new Error(`${DINERS_FILE} has no ${who} ${part} ${level}`);
      return s;
    }),
  );
  g.setAttribute('color', g.attributes.aPaint);
  g.deleteAttribute('aPaint');
  return g;
}

interface Person {
  near: THREE.Group;
  far: THREE.Mesh;
  head: THREE.Object3D;
  at: Spot;
  yaw: number;
}

export class Diners {
  readonly group = new THREE.Group();
  readonly people: Person[];

  constructor(
    file: Map<string, FolkShape>,
    private phone: boolean,
  ) {
    const mat = skin();
    this.people = DINERS.map((d) => {
      const house = houseOf(d.at);
      const at = inStreet(house, d.x, d.z);
      const yaw = facing(house, d.yaw);
      const near = new THREE.Group();
      const head = new THREE.Mesh(shapeOf(file, d.who, ['head'], 'near'), mat);
      const neck = new THREE.Vector3().fromArray(file.get(`${d.who} neck near`)?.position ?? []);
      head.geometry.translate(-neck.x, -neck.y, -neck.z);
      head.position.copy(neck);
      near.add(new THREE.Mesh(shapeOf(file, d.who, ['body'], 'near'), mat), head);
      const far = new THREE.Mesh(shapeOf(file, d.who, ['body', 'head'], 'far'), mat);
      for (const o of [near, far]) {
        o.position.set(at[0], 0, at[1]);
        o.rotation.y = yaw;
        o.scale.setScalar(BIG);
        this.group.add(o);
      }
      near.visible = false;
      return { near, far, head, at, yaw };
    });
  }

  /** `you` in the plan of the street. */
  update(t: number, [x, z]: Spot) {
    const { far, most } = this.phone ? NEAR.phone : NEAR.full;
    const off = this.people.map(({ at }) => Math.hypot(at[0] - x, at[1] - z));
    const fine = off
      .map((_, i) => i)
      .filter((i) => off[i] < far)
      .sort((a, b) => off[a] - off[b])
      .slice(0, most);
    this.people.forEach((p, i) => {
      const near = fine.includes(i);
      p.near.visible = near;
      p.far.visible = !near && off[i] < GONE;
      if (!near) return;
      const s = t + i * 2.7;
      const to = Math.atan2(x - p.at[0], z - p.at[1]) - p.yaw;
      const turn = Math.atan2(Math.sin(to), Math.cos(to));
      // Whoever has their back to you goes on eating.
      const sees = off[i] < SEES && Math.abs(turn) < 1.5;
      const want = sees ? THREE.MathUtils.clamp(turn, -NECK, NECK) : 0.3 * Math.sin(s * 0.31);
      p.head.rotation.set(
        (sees ? 0 : 0.06) * Math.sin(s * 1.3),
        p.head.rotation.y + (want - p.head.rotation.y) * 0.06,
        0.04 * Math.sin(s * 0.7),
        'YXZ',
      );
    });
  }
}
