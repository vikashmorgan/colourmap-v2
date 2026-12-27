/**
 * The lizard men of the desert (components/desert-lizards/) as what comes at you in the story
 * (docs/specs/drive-story.md, "The ambush"): up out of the sand, at you, a blow, and down again.
 */

import * as THREE from 'three';
import { buildDesertLizard } from '@/components/desert-lizards/crew';
import { inAir } from '@/components/space/mars-air';
import type { DesertLizard } from '@/lib/art/desert-lizards';
import { PACE } from '@/lib/art/lizard-manner';
import type { Foe, Vec2 } from '@/lib/art/lizard-ride';
import { FALL_TIME } from '@/lib/art/lizard-ride';
import { SNAP_TIME } from '@/lib/art/space-crabs';
import type { FoeView } from './termite';

export type LizardManKind = 'lizardman' | 'chief';
const LOOKS: DesertLizard[] = ['cape', 'scarf', 'shawl', 'bare'];
export const lookOf = (kind: LizardManKind, look: number): DesertLizard =>
  kind === 'chief' ? 'chief' : LOOKS[look % LOOKS.length];

/** Burgundy the sun has bleached, with bands of ochre and old cream. */
const CLOTH = ['#6b2a28', '#7a3430', '#5a2224', '#a8793e', '#6b2a28', '#c9b08a'];
const HEM = 11;

function cloth(geo: THREE.BufferGeometry, colours: THREE.Color[]): THREE.Mesh {
  const c = new Float32Array(colours.length * 3);
  colours.forEach((k, i) => {
    k.toArray(c, i * 3);
  });
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(
    geo,
    inAir(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.95,
        side: THREE.DoubleSide,
      }),
      { ownSand: true },
    ),
  );
  m.castShadow = true;
  return m;
}

/** A cloak from the neck to the thighs, open in front, its hem torn. Its origin is the neck. */
export function cloak(look: number): THREE.Mesh {
  const [round, down] = [30, HEM];
  const pos: number[] = [];
  const colours: THREE.Color[] = [];
  const index: number[] = [];
  for (let j = 0; j <= down; j++)
    for (let i = 0; i <= round; i++) {
      const v = j / down;
      // From one side of the chest round the back to the other.
      const a = 0.62 + (i / round) * (Math.PI * 2 - 1.24);
      const fold = Math.sin(a * 9 + look) * 0.035 * v + Math.sin(a * 4 + look * 2) * 0.03 * v;
      const r = 0.12 + 0.24 * Math.sqrt(Math.min(1, v * 3.2)) + 0.1 * v + fold;
      const torn = j === down ? Math.abs(Math.sin(i * 2.3 + look)) * 0.16 : 0;
      pos.push(Math.sin(a) * r, 0.03 - v * 0.98 + torn, Math.cos(a) * r * 0.8);
      const band = CLOTH[j === 8 ? 3 : j === 9 && i % 4 < 2 ? 5 : (i + look) % 3];
      colours.push(new THREE.Color(band).multiplyScalar(0.85 + 0.15 * Math.sin(a * 9 + look)));
      if (j < down && i < round) {
        const k = j * (round + 1) + i;
        index.push(k, k + round + 1, k + 1, k + 1, k + round + 1, k + round + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return cloth(g, colours);
}

export interface LizardManView extends FoeView {
  readonly who: DesertLizard;
  /** He shows the way to a place with his free arm, or lets it down. */
  point(at: Vec2 | null): void;
}

export function buildLizardMan(
  kind: LizardManKind,
  env: THREE.Texture | null,
  look: number,
  fine = true,
): LizardManView {
  const who = lookOf(kind, look);
  const man = buildDesertLizard(who, env, fine);
  const { group } = man;
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = true;
    // It moves by its bones: where it stands at rest says nothing of what is seen.
    o.frustumCulled = false;
    const m = o.material as THREE.Material;
    if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
  });
  let id: number | null = null;
  let last: Vec2 = [0, 0];
  let walk = 0;
  let aim: Vec2 | null = null;
  return {
    group,
    kind,
    who,
    point(at) {
      aim = at;
    },
    update(t: number, c: Foe, _floor, dt) {
      if (c.id !== id) {
        id = c.id;
        last = c.pos;
        walk = 0;
      }
      const speed = dt > 0 ? Math.hypot(c.pos[0] - last[0], c.pos[1] - last[1]) / dt : 0;
      last = c.pos;
      walk += (Math.min(1.6, speed / (PACE * man.size)) - walk) * (1 - Math.exp(-10 * dt));
      const down = c.state === 'pop' ? Math.min(1, c.since / (FALL_TIME * 0.45)) : 0;
      // Once it lies there the sand takes it back.
      const under = c.state === 'pop' ? Math.max(0, c.since / FALL_TIME - 0.6) * 2 : 0;
      group.position.set(c.pos[0], c.y - under, c.pos[1]);
      group.rotation.y = c.yaw;
      const way = aim && Math.atan2(aim[0] - c.pos[0], aim[1] - c.pos[1]) - c.yaw;
      man.update(
        t,
        walk,
        c.state === 'snap' ? Math.min(1, c.since / SNAP_TIME) : null,
        down,
        way === null ? null : Math.atan2(Math.sin(way), Math.cos(way)),
      );
    },
    dispose: man.dispose,
  };
}
