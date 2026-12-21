/**
 * Air inside the motherships (asked 2026-12-21: "work on the inside the spaceships and improve it"):
 * soft shafts of light falling from the lamps, dust drifting through them, and the command room's
 * holo projection. All additive and dim, so the rooms stay dark with light effects.
 */

import * as THREE from 'three';

/** A soft cone of light, bright at the lamp and fading to nothing on the floor. */
export function lightShaft(
  colour: THREE.ColorRepresentation,
  top: number,
  bottom: number,
  height: number,
  opacity = 0.08,
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(top, bottom, height, 32, 8, true);
  // Fade by height: vertex alpha 1 at the top, 0 at the floor.
  const pos = geo.attributes.position;
  const cols: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getY(i) / height + 0.5;
    const a = u * u;
    cols.push(a, a, a);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colour),
    vertexColors: true,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const shaft = new THREE.Mesh(geo, mat);
  shaft.userData.shaft = true;
  return shaft;
}

export interface Motes {
  points: THREE.Points;
  update(t: number): void;
}

/**
 * Dust drifting in a box (size [x, y, z], centred on the floor), rising slowly and swaying; each
 * speck wraps back to the floor when it reaches the ceiling.
 */
export function motes(
  count: number,
  size: [number, number, number],
  colour: THREE.ColorRepresentation,
  speck = 0.12,
  seed = 1,
): Motes {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const base: number[] = [];
  for (let i = 0; i < count; i++) {
    base.push((rand() - 0.5) * size[0], rand() * size[1], (rand() - 0.5) * size[2], rand() * 6.28);
  }
  const pos = new Float32Array(count * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: new THREE.Color(colour),
      size: speck,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  points.userData.motes = count;
  const update = (t: number) => {
    for (let i = 0; i < count; i++) {
      const [x, y, z, ph] = base.slice(i * 4, i * 4 + 4);
      pos[i * 3] = x + Math.sin(t * 0.2 + ph) * 0.8;
      pos[i * 3 + 1] = (y + t * 0.25) % size[1];
      pos[i * 3 + 2] = z + Math.cos(t * 0.17 + ph) * 0.8;
    }
    geo.attributes.position.needsUpdate = true;
  };
  update(0);
  return { points, update };
}

/**
 * The holo projection over the command table: a wide fan of light up from the table, a gridded
 * floor of light, and three thin scanning rings that climb and fade.
 */
export function holoProjection(colour: THREE.ColorRepresentation, r: number, h: number) {
  const g = new THREE.Group();
  g.userData.holoProjection = true;
  const fan = lightShaft(colour, r, r * 0.2, h, 0.1);
  fan.position.y = h / 2;
  g.add(fan);
  const grid = new THREE.PolarGridHelper(r, 12, 5, 64, colour, colour);
  const gm = grid.material as THREE.LineBasicMaterial;
  gm.transparent = true;
  gm.opacity = 0.35;
  gm.toneMapped = false;
  gm.blending = THREE.AdditiveBlending;
  grid.position.y = 0.05;
  g.add(grid);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.015, 4, 96),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(colour).multiplyScalar(1.6),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    rings.push(ring);
  }
  return {
    group: g,
    rings,
    update(t: number) {
      rings.forEach((ring, i) => {
        const u = (t * 0.25 + i / 3) % 1;
        ring.position.y = u * h;
        ring.scale.setScalar(r * (1 - 0.8 * u) + 0.2 * r);
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.6 * Math.sin(u * Math.PI);
      });
    },
  };
}
