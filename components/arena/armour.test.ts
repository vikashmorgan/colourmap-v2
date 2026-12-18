import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { buildCreature } from '@/components/drive/creatures';
import { CREATURES } from '@/lib/art/creatures';

import { dressForLevel, gladiatorHelm, ownBox } from './armour';

const style = { helm: 'horns' as const, plate: '#7c7266', trim: '#c8963e' };

function lizard() {
  const spec = CREATURES.find((c) => c.id === 'sarrak');
  if (!spec) throw new Error('no sarrak');
  return buildCreature(spec);
}

const pieces = (g: THREE.Object3D) => {
  const out: THREE.Object3D[] = [];
  g.traverse((o) => {
    if (o.name === 'armour') out.push(o);
  });
  return out;
};

describe('ownBox', () => {
  it('measures only a group’s own meshes, not its child joints', () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1)));
    const child = new THREE.Group();
    child.position.y = 10;
    child.add(new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5)));
    g.add(child);
    const size = ownBox(g).getSize(new THREE.Vector3());
    expect(size.x).toBeCloseTo(1);
    expect(size.y).toBeCloseTo(2);
  });
});

describe('dressForLevel', () => {
  it('puts nothing on at level 1', () => {
    const c = lizard();
    expect(dressForLevel(c.joints, 1, style)).toEqual([]);
    expect(pieces(c.group)).toHaveLength(0);
    c.dispose();
  });

  it('adds shoulder plates and bracers at level 2', () => {
    const c = lizard();
    const added = dressForLevel(c.joints, 2, style);
    expect(added).toHaveLength(4);
    expect(
      added.filter((a) => a.parent === c.joints.shoulderL || a.parent === c.joints.shoulderR),
    ).toHaveLength(2);
    expect(
      added.filter((a) => a.parent === c.joints.elbowL || a.parent === c.joints.elbowR),
    ).toHaveLength(2);
    c.dispose();
  });

  it('adds a breastplate, a helmet and a glowing weapon at level 3', () => {
    const c = lizard();
    const weapon = c.group.getObjectByName('tip')?.parent ?? null;
    const added = dressForLevel(c.joints, 3, style, weapon);
    expect(added.some((a) => a.parent === c.joints.spine)).toBe(true);
    expect(added.some((a) => a.parent === c.joints.head)).toBe(true);
    let glows = false;
    weapon?.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m?.emissiveIntensity && m.emissiveIntensity > 0 && m.emissive?.getHex() !== 0)
        glows = true;
    });
    expect(glows).toBe(true);
    c.dispose();
  });

  it('gives robots a crest, lizardmen horns', () => {
    const a = lizard();
    const b = lizard();
    const horns = dressForLevel(a.joints, 3, style).find((p) => p.parent === a.joints.head);
    const crest = dressForLevel(b.joints, 3, { ...style, helm: 'crest' }).find(
      (p) => p.parent === b.joints.head,
    );
    const cones = (g?: THREE.Object3D) => {
      let n = 0;
      g?.traverse((o) => {
        if ((o as THREE.Mesh).geometry instanceof THREE.ConeGeometry) n++;
      });
      return n;
    };
    expect(cones(horns)).toBe(2);
    expect(cones(crest)).toBe(0);
    a.dispose();
    b.dispose();
  });
});

describe('gladiatorHelm', () => {
  it('sits a bronze helmet with a tall red crest on top of the head', () => {
    const head = new THREE.Group();
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.25), new THREE.MeshStandardMaterial()));
    const helm = gladiatorHelm(head);
    expect(helm.name).toBe('crest');
    head.add(helm);
    head.updateMatrixWorld(true);
    const top = new THREE.Box3().setFromObject(helm).max.y;
    expect(top).toBeGreaterThan(0.25 + 0.2);
    const reds = new Set<string>();
    helm.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m?.color && m.color.r > 0.5 && m.color.g < 0.25) reds.add(m.uuid);
    });
    expect(reds.size).toBeGreaterThan(0);
  });

  it('still fits a head with nothing of its own to measure', () => {
    expect(gladiatorHelm(new THREE.Group()).children.length).toBeGreaterThan(10);
  });
});
