/** What Dalí wears and carries, as materials (docs/specs/drive-dali.md). */

import * as THREE from 'three';

const SIZE = 256;

/** A small repeating picture, worked out point by point: `at` gives a colour for x, y in 0 to 1. */
function woven(at: (x: number, y: number) => THREE.Color): THREE.DataTexture {
  const px = new Uint8Array(SIZE * SIZE * 4);
  for (let j = 0; j < SIZE; j++)
    for (let i = 0; i < SIZE; i++) {
      const c = at((i + 0.5) / SIZE, (j + 0.5) / SIZE);
      const srgb = c.clone().convertLinearToSRGB();
      px.set([srgb.r * 255, srgb.g * 255, srgb.b * 255, 255], (j * SIZE + i) * 4);
    }
  const t = new THREE.DataTexture(px, SIZE, SIZE, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Golden suns with wavy rays, on brown silk. */
function suns() {
  const silk = new THREE.Color('#5b2a12');
  const thread = new THREE.Color('#e8b254');
  const RAYS = 14;
  return woven((x, y) => {
    // One sun in the corners and one in the middle: the nearer of the two.
    const [cx, cy] = [Math.round(x), Math.round(y)];
    const corner = Math.hypot(x - cx, y - cy) < Math.hypot(x - 0.5, y - 0.5);
    const [dx, dy] = corner ? [x - cx, y - cy] : [x - 0.5, y - 0.5];
    const r = Math.hypot(dx, dy);
    if (r < 0.05) return thread;
    const u = (r - 0.075) / 0.15;
    if (u < 0 || u > 1) return silk;
    const turn = ((Math.atan2(dy, dx) / (Math.PI * 2)) * RAYS + RAYS) % RAYS;
    const ray = Math.round(turn) % RAYS;
    const long = ray % 2 === 0;
    const wave = long ? 0.012 * Math.sin(u * 9) : 0;
    const off = Math.abs((turn - Math.round(turn)) * ((Math.PI * 2) / RAYS) * r - wave);
    return off < 0.009 && (long || u < 0.66) ? thread : silk;
  });
}

function stripes() {
  const dark = new THREE.Color('#2a2026');
  const line = new THREE.Color('#8d7660');
  return woven((x) => (Math.abs(((x * 12) % 1) - 0.5) < 0.09 ? line : dark));
}

const again = (t: THREE.DataTexture, x: number, y: number) => {
  const o = t.clone();
  o.repeat.set(x, y);
  o.needsUpdate = true;
  return o;
};

export function daliCloth(env: THREE.Texture | null) {
  const plain = (color: string, metalness: number, roughness: number, side = THREE.FrontSide) =>
    new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      envMap: env,
      side: side as THREE.Side,
    });
  const both = THREE.DoubleSide as THREE.Side;
  const brocade = suns();
  const silk = (side: THREE.Side, x: number, y: number) =>
    new THREE.MeshStandardMaterial({
      map: again(brocade, x, y),
      metalness: 0.45,
      roughness: 0.42,
      envMap: env,
      side,
    });
  const velvet = (side: THREE.Side) =>
    new THREE.MeshPhysicalMaterial({
      color: '#4a1230',
      roughness: 0.78,
      sheen: 1,
      sheenRoughness: 0.38,
      sheenColor: new THREE.Color('#c0547e'),
      envMap: env,
      side,
    });
  return {
    velvet: velvet(both),
    /** The skirts of the coat are velvet outside and gold inside. */
    outside: velvet(THREE.BackSide),
    lining: silk(THREE.FrontSide, 5, 3),
    vest: silk(both, 9, 4.5),
    trousers: new THREE.MeshStandardMaterial({ map: stripes(), roughness: 0.8, envMap: env }),
    satin: new THREE.MeshStandardMaterial({
      color: '#23101a',
      metalness: 0.25,
      roughness: 0.3,
      envMap: env,
      side: both,
    }),
    shirt: new THREE.MeshStandardMaterial({
      color: '#f3e8d4',
      roughness: 0.7,
      envMap: env,
      side: both,
    }),
    scarf: new THREE.MeshPhysicalMaterial({
      color: '#7a1409',
      roughness: 0.45,
      sheen: 0.35,
      sheenColor: new THREE.Color('#ff8a60'),
      envMap: env,
      side: both,
    }),
    skin: new THREE.MeshStandardMaterial({
      color: '#d2946a',
      roughness: 0.58,
      envMap: env,
      side: both,
    }),
    gold: plain('#e9ae45', 1, 0.2),
    steel: new THREE.MeshStandardMaterial({
      color: '#d6dade',
      metalness: 1,
      roughness: 0.13,
      envMap: env,
      side: both,
    }),
    leather: plain('#2a1712', 0.1, 0.5),
    hair: new THREE.MeshPhysicalMaterial({
      color: '#0d0a0b',
      roughness: 0.3,
      clearcoat: 0.7,
      clearcoatRoughness: 0.25,
      envMap: env,
      side: both,
    }),
    /** For what carries its own colours: the face and the shoes. */
    painted: new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.5,
      clearcoat: 0.12,
      clearcoatRoughness: 0.45,
      envMap: env,
    }),
  };
}

export type Cloth = ReturnType<typeof daliCloth>;
