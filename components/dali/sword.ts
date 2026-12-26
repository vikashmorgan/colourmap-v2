/**
 * Dalí's old fencing sword (docs/specs/drive-dali.md), which he walks on like a cane: a slim blade,
 * a pierced steel cup, a long golden bar and a round pommel. Its handle is at 0 and stands along y;
 * the point is at -SWORD.
 */

import * as THREE from 'three';
import { bakeStill } from '@/components/space/bake';
import type { Cloth } from './cloth';
import { V } from './solids';

export const SWORD = 1.12;
const HILT = 0.1;

export function daliSword(m: Cloth): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(0, y, z);
    g.add(o);
    return o;
  };
  const long = SWORD - HILT;
  const blade = new THREE.CylinderGeometry(0.0105, 0.0035, long, 4).scale(1.5, 1, 1);
  add(blade, m.steel, -HILT - long / 2);
  add(new THREE.SphereGeometry(0.007, 8, 6), m.gold, -SWORD);
  add(new THREE.CylinderGeometry(0.0125, 0.0145, 0.12, 14), m.leather);
  add(new THREE.SphereGeometry(0.024, 18, 12), m.gold, 0.087);
  add(new THREE.CylinderGeometry(0.017, 0.013, 0.014, 14), m.gold, 0.064);
  const cup = [
    [0.012, -0.108],
    [0.04, -0.104],
    [0.064, -0.088],
    [0.076, -0.064],
    [0.076, -0.051],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  add(new THREE.LatheGeometry(cup, 28), m.steel);
  add(new THREE.TorusGeometry(0.078, 0.0038, 6, 32).rotateX(Math.PI / 2), m.gold, -0.053);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const hole = add(new THREE.TorusGeometry(0.0125, 0.0022, 5, 12), m.gold);
    hole.position.set(Math.cos(a) * 0.069, -0.081, Math.sin(a) * 0.069);
    hole.lookAt(Math.cos(a), -0.83, Math.sin(a));
  }
  add(new THREE.CapsuleGeometry(0.0052, 0.25, 4, 8).rotateX(Math.PI / 2), m.gold, -0.048);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.0115, 10, 8), m.gold, -0.048, s * 0.132);
  const bow = [V(0, -0.052, 0.076), V(0, -0.01, 0.086), V(0, 0.045, 0.066), V(0, 0.076, 0.02)];
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bow), 16, 0.0045, 6), m.gold);
  return bakeStill(g);
}
