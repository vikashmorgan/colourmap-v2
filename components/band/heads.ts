/**
 * The heads of the two robots in the band (docs/specs/drive-band.md), out of the shared parts: old blue
 * paint under a flat hat, and a rusty tin that opens to sing. The third man's is in `alien-head.ts`.
 */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import { mesh } from '@/components/pirates/paint';
import { type AnyHead, robotHead } from '@/components/robots/head';
import {
  ahead,
  bar,
  hang,
  pipe,
  ring,
  type Shop,
  shop,
  type Tone,
  turned,
} from '@/components/robots/kit';
import { SKULLS, type SkullKind } from '@/components/robots/skulls';

export type HeadKind = 'solace' | 'beret' | 'valve' | 'hammer' | 'delta';

export interface BandHead {
  group: THREE.Group;
  /** Where the mouthpiece goes in. */
  mouth: THREE.Vector3;
  /** Lids: 0 wide open, 1 shut. */
  lids(shut: number): void;
  /** What shines while he plays. */
  shine(k: number, t: number): void;
}

const tone = (t: Partial<Tone>): Tone => ({
  plate: '#2c4d6e',
  second: '#1b2c40',
  dark: '#201a17',
  trim: '#b98a52',
  pad: '#33231b',
  light: '#ff8a2a',
  painted: true,
  ...t,
});
const BLUE = tone({});
const BARN = tone({ plate: '#9a7f56', second: '#4a2c1c' });

/** A brass socket where a mouth would be: the horn screws into it. */
function socket(p: Shop, g: THREE.Group, skull: SkullKind): THREE.Vector3 {
  const k = SKULLS[skull];
  const at = V(0, k.mouth, ahead(k.whole, 0, k.mouth));
  const o = hang(g, at);
  const s = { p };
  turned(
    s,
    o,
    [
      [0.026, -0.012],
      [0.026, 0.004],
      [0.0235, 0.008],
      [0.0185, 0.0085],
      [0.0165, 0.004],
      [0.0165, -0.01],
    ],
    p.worn('#b98a52', false, 0.24),
    40,
  );
  bar(s, o, 0.017, -0.012, -0.006, p.metal('#070504', 0.1, 0.7), 24);
  return at.add(V(0, 0, 0.002));
}

/** Lids over the two straight glass eyes. */
function lids(p: Shop, g: THREE.Group, skull: SkullKind, colour: string) {
  const { whole, eye: y, size: k } = SKULLS[skull];
  const [x, r] = [0.0375 * k, 0.0265 * k];
  const z = Math.max(ahead(whole, x, y), ahead(whole, 0, y) - 0.02) + 0.006;
  const paint = p.worn(colour, true, 0.42);
  return [-1, 1].map((q) => {
    const o = new THREE.Group();
    o.position.set(q * x, y, z - r * 0.95);
    g.add(o);
    const cap = mesh(
      new THREE.SphereGeometry(r * 1.3, p.n(40), p.n(18), 0, Math.PI * 2, 0, 0.88).rotateX(
        Math.PI / 2,
      ),
      paint,
      o,
    );
    cap.castShadow = true;
    const rim = ring(
      { p },
      o,
      r * 1.3 * Math.sin(0.88),
      0.0011,
      r * 1.3 * Math.cos(0.88),
      p.worn('#b98a52', false, 0.3),
    );
    rim.visible = true;
    return o;
  });
}

/** Felt, turned on a lathe and pushed about by hand. */
function felt(
  p: Shop,
  g: THREE.Object3D,
  line: [number, number][],
  colour: string,
  push: (q: THREE.Vector3) => void,
) {
  const pts = new THREE.CatmullRomCurve3(
    line.map(([r, y]) => V(r, y, 0)),
    false,
    'centripetal',
  ).getPoints(90);
  const geo = new THREE.LatheGeometry(
    pts.map((v) => new THREE.Vector2(Math.max(0.0002, v.x), v.y)),
    p.n(72),
  );
  const at = geo.attributes.position;
  const q = V(0, 0, 0);
  for (let i = 0; i < at.count; i++) {
    q.fromBufferAttribute(at, i);
    push(q);
    at.setXYZ(i, q.x, q.y, q.z);
  }
  geo.computeVertexNormals();
  const o = mesh(geo, p.pad(colour), g);
  (o.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  return o;
}

/** Flat on top with a rim round it, a short brim turned up. */
function porkpie(p: Shop, g: THREE.Group, colour: string, band: string) {
  const o = new THREE.Group();
  o.position.set(0, 0.074, -0.014);
  o.rotation.set(-0.13, 0, 0.09);
  g.add(o);
  const long = (q: THREE.Vector3) => {
    const r = Math.hypot(q.x, q.z);
    // The brim dips ahead and behind.
    if (r > 0.105) q.y += 0.1 * (r - 0.105) - 1.8 * (r - 0.1) * (q.z / r) ** 2 * 0.22;
    q.z *= 1.14;
  };
  felt(
    p,
    o,
    [
      [0, 0.061],
      [0.05, 0.061],
      [0.076, 0.061],
      [0.084, 0.064],
      [0.089, 0.072],
      [0.0945, 0.074],
      [0.097, 0.066],
      [0.0975, 0.03],
      [0.0985, 0.006],
      [0.104, 0.0],
      [0.125, -0.001],
      [0.142, 0.006],
      [0.147, 0.013],
      [0.1475, 0.0155],
      [0.144, 0.0125],
      [0.125, 0.0035],
    ],
    colour,
    long,
  );
  felt(
    p,
    o,
    [
      [0.0985, 0.028],
      [0.1005, 0.027],
      [0.1012, 0.016],
      [0.101, 0.005],
      [0.099, 0.004],
    ],
    band,
    long,
  );
  const bow = mesh(new THREE.BoxGeometry(0.005, 0.021, 0.026), p.pad(band), o);
  bow.position.set(0.102, 0.016, 0.004);
}

/** Soft, pulled down over one side. */
function beret(p: Shop, g: THREE.Group, colour: string) {
  const o = new THREE.Group();
  o.position.set(0, 0.072, -0.014);
  o.rotation.set(-0.1, 0, 0.16);
  g.add(o);
  felt(
    p,
    o,
    [
      [0, 0.062],
      [0.05, 0.06],
      [0.1, 0.05],
      [0.126, 0.033],
      [0.13, 0.018],
      [0.118, 0.007],
      [0.1, 0.001],
      [0.096, -0.008],
      [0.0965, -0.013],
      [0.092, -0.008],
    ],
    colour,
    (q) => {
      const over = Math.max(0, q.y) / 0.06;
      q.x += -0.03 * over ** 0.7 - 0.0 * q.y;
      if (q.x < -0.08) q.y -= (-q.x - 0.08) * 0.55;
      q.y += 0.003 * Math.sin(q.x * 60) * Math.sin(q.z * 50) * over;
      q.z *= 1.12;
    },
  );
  pipe(
    { p },
    o,
    [V(-0.03, 0.06, 0), V(-0.032, 0.07, 0.002), V(-0.028, 0.079, 0.004)],
    0.0024,
    p.pad(colour),
  );
}

/** A traveller's hat with a pinched crown, bleached by the sun. */
function roadHat(p: Shop, g: THREE.Group, colour: string, band: string) {
  const o = new THREE.Group();
  o.position.set(0, 0.086, -0.014);
  o.rotation.set(-0.16, 0, -0.07);
  g.add(o);
  const shape = (q: THREE.Vector3) => {
    const r = Math.hypot(q.x, q.z);
    if (q.y > 0.05) {
      const k = (q.y - 0.05) / 0.06;
      q.y -= 0.024 * Math.exp(-((q.x / 0.022) ** 2)) * k;
      if (q.z > 0) q.x *= 1 - 0.3 * k * (q.z / 0.09);
      q.y -= 0.12 * Math.max(0, -q.z) * k;
    }
    if (r > 0.11) {
      const out = (r - 0.11) / 0.08;
      q.y +=
        0.03 * out ** 1.6 * (q.x / r) ** 2 -
        0.022 * out * (q.z / r) ** 2 +
        0.004 * Math.sin(Math.atan2(q.x, q.z) * 5 + 1) * out;
    }
    q.z *= 1.13;
  };
  felt(
    p,
    o,
    [
      [0, 0.108],
      [0.04, 0.108],
      [0.066, 0.104],
      [0.08, 0.092],
      [0.087, 0.065],
      [0.094, 0.03],
      [0.099, 0.006],
      [0.106, 0.0],
      [0.125, -0.001],
      [0.147, 0.0],
      [0.17, 0.001],
      [0.1715, 0.003],
      [0.169, 0.005],
      [0.147, 0.004],
      [0.125, 0.003],
    ],
    colour,
    shape,
  );
  felt(
    p,
    o,
    [
      [0.0945, 0.031],
      [0.0965, 0.03],
      [0.0995, 0.016],
      [0.1015, 0.006],
      [0.0985, 0.005],
    ],
    band,
    shape,
  );
}

const RECIPES: Record<HeadKind, AnyHead & { skull: SkullKind }> = {
  solace: {
    skull: 'bell',
    face: 'straight',
    ears: 'pebble',
    neck: 'bellows',
    covered: true,
    tone: BLUE,
  },
  beret: {
    skull: 'crate',
    face: 'straight',
    ears: 'pebble',
    neck: 'bellows',
    covered: true,
    tone: BLUE,
  },
  valve: {
    skull: 'crate',
    face: 'straight',
    ears: 'speaker',
    neck: 'bellows',
    covered: true,
    tops: ['valve'],
    tone: BLUE,
  },
  hammer: {
    skull: 'hammer',
    face: 'straight',
    ears: 'sink',
    earSize: 0.8,
    neck: 'bellows',
    covered: true,
    tone: BLUE,
  },
  delta: {
    skull: 'tin',
    face: 'straight',
    ears: 'pebble',
    neck: 'bellows',
    covered: true,
    tone: BARN,
  },
};

export function bandHead(kind: HeadKind, env: THREE.Texture | null, fine = true): BandHead {
  const r = RECIPES[kind];
  const p = shop(env, fine);
  const { group: g } = robotHead(r, env, fine, p);
  const plays = kind !== 'delta';
  const mouth = plays ? socket(p, g, r.skull) : V(0, SKULLS[r.skull].mouth, 0.1);
  const t = r.tone as Tone;
  const eyes = lids(p, g, r.skull, t.plate);
  if (kind === 'solace' || kind === 'hammer') porkpie(p, g, '#241c19', '#c9b994');
  if (kind === 'beret') beret(p, g, '#191517');
  if (kind === 'delta') roadHat(p, g, '#a5814f', '#3a1d10');
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && !(o.material as THREE.Material).transparent)
      o.castShadow = o.receiveShadow = true;
  });
  const head: BandHead = {
    group: g,
    mouth,
    lids: (shut) => {
      for (const o of eyes) o.rotation.x = -1.75 * (1 - shut);
    },
    shine: () => {},
  };
  head.lids(0.45);
  head.shine(0, 0);
  return head;
}
