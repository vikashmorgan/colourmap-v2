import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Foe } from '@/lib/art/lizard-ride';
import { newScorpion, type ScorpionAct, STAB, STING, UNDER } from '@/lib/art/scorpion';
import { buildScorpion, jointOf, LOOKS, tailAt } from './scorpion';

const foe = (act: ScorpionAct, o: Partial<Foe> = {}): Foe => ({
  id: 3,
  kind: 'scorpion',
  pos: [900, -400],
  y: 5,
  hp: 30,
  yaw: 0,
  state: 'run',
  since: 0,
  side: 1,
  turnAt: 9,
  push: [0, 0],
  hurt: 0,
  scorpion: { ...newScorpion(30), act },
  ...o,
});
const flat = () => 5;
const LEGS8 = [0, 1, 2, 3, 4, 5, 6, 7];
const part = (g: THREE.Object3D, name: string) => g.getObjectByName(name) as THREE.Mesh;
/** The point of its sting, in the world. */
const tip = (g: THREE.Object3D) => {
  g.updateMatrixWorld(true);
  return part(g, 'sting').localToWorld(new THREE.Vector3(0, 1.82, 0.36));
};
const footOf = (g: THREE.Object3D, i: number) => {
  g.updateMatrixWorld(true);
  const m = new THREE.Matrix4();
  (part(g, 'shins') as THREE.InstancedMesh).getMatrixAt(i, m);
  return new THREE.Vector3(0, 1, 0).applyMatrix4(m).applyMatrix4(g.matrixWorld);
};

describe('the scorpion, drawn', () => {
  it('stands with all eight feet on the sand and its sting high over its back', () => {
    const v = buildScorpion(null, 0);
    v.update(0, foe('hunt'), flat, 1 / 60);
    for (let i = 0; i < 8; i++) expect(footOf(v.group, i).y).toBeCloseTo(5, 1);
    expect(tip(v.group).y).toBeGreaterThan(8);
    v.dispose();
  });

  it('keeps its feet still as it goes, and steps to keep up', () => {
    const v = buildScorpion(null, 1);
    v.update(0, foe('hunt'), flat, 1 / 60);
    const was = LEGS8.map((i) => footOf(v.group, i));
    v.update(0.1, foe('hunt', { pos: [900, -399.6] }), flat, 1 / 60);
    expect(footOf(v.group, 0).distanceTo(was[0])).toBeLessThan(0.05);
    for (let i = 1; i <= 60; i++)
      v.update(i / 60, foe('hunt', { pos: [900, -400 + i / 10] }), flat, 1 / 60);
    for (const i of LEGS8) expect(footOf(v.group, i).distanceTo(was[i])).toBeGreaterThan(4);
    v.dispose();
  });

  it('shows only the end of its tail while it hides', () => {
    const v = buildScorpion(null, 0);
    v.update(0, foe('lurk', { y: 5 - UNDER, calm: true }), flat, 1 / 60);
    v.group.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(part(v.group, 'body')).max.y).toBeLessThan(5);
    expect(part(v.group, 'venom').getWorldPosition(new THREE.Vector3()).y).toBeGreaterThan(5);
    v.dispose();
  });

  it('brings its sting down ahead of it, where the rules say it stabs', () => {
    const v = buildScorpion(null, 2);
    const since = STING.wind + STING.stab;
    for (let i = 0; i < 40; i++) v.update(i / 60, foe('sting', { since }), flat, 1 / 60);
    const at = tip(v.group);
    expect(Math.abs(at.z + 400 - STAB)).toBeLessThan(1.4);
    expect(at.y).toBeLessThan(7);
    expect(tailAt(0)).toEqual(tailAt(STING.wind + STING.stab + STING.stuck));
    v.dispose();
  });

  it('throws its claws up as it bursts out, digs in again, snips, and glows when hit', () => {
    const v = buildScorpion(null, 0);
    const high = () => {
      v.group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(part(v.group, 'hands')).max.y;
    };
    v.update(0, foe('hunt'), flat, 1 / 60);
    const low = high();
    v.update(0.3, foe('burst', { since: 0.35, y: 5 }), flat, 1 / 60);
    (part(v.group, 'hands') as THREE.InstancedMesh).computeBoundingBox();
    expect(high()).toBeGreaterThan(low + 0.8);
    v.update(0.4, foe('dive', { since: 0.3, y: 3 }), flat, 1 / 60);
    v.update(0.5, foe('snip', { since: 0.3 }), flat, 1 / 60);
    const skin = part(v.group, 'body').material as THREE.MeshStandardMaterial;
    expect(skin.emissiveIntensity).toBe(0);
    v.update(0.6, foe('hunt', { hurt: 1 }), flat, 1 / 60);
    expect(skin.emissiveIntensity).toBeGreaterThan(0.1);
    v.update(0.7, foe('hunt', { state: 'pop', since: 0.1 }), flat, 1 / 60);
    expect(v.group.scale.x).toBeGreaterThan(1);
    v.dispose();
  });

  it('is few draws, and has no black claws', () => {
    const v = buildScorpion(null, 0);
    let draws = 0;
    v.group.traverse((o) => {
      if (o instanceof THREE.Mesh) draws++;
    });
    expect(draws).toBeLessThan(20);
    const c = part(v.group, 'fingers').geometry.attributes.color;
    expect(c.getX(0)).toBeGreaterThan(0.4);
    expect(new Set(LOOKS.map((l) => l.venom)).size).toBe(LOOKS.length);
    v.dispose();
  });
});

describe('a joint', () => {
  it('bends between two points at the right lengths, and draws in what is too far', () => {
    const from = new THREE.Vector3(0, 1, 0);
    const near = jointOf(from, new THREE.Vector3(2, 0, 0), 1.75, 2.35, 1);
    expect(near.knee.distanceTo(from)).toBeCloseTo(1.75);
    expect(near.knee.distanceTo(near.end)).toBeCloseTo(2.35);
    expect(near.knee.y).toBeGreaterThan(1);
    expect(jointOf(from, new THREE.Vector3(9, 1, 0), 1, 1, 1).end.x).toBeLessThan(2);
    const straight = jointOf(from, new THREE.Vector3(0, 0, 0), 1, 1, 1);
    expect(straight.knee.toArray().every(Number.isFinite)).toBe(true);
  });
});
