import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARMY, type ArmyKind, armyBoot, armyCoat, armyCut, armyRolled, stride } from './army-coats';
import { bones } from './cowboy';
import { rebelRobot } from './rebel-robot';
import { stuffs } from './tailor';

const KINDS = Object.keys(ARMY) as ArmyKind[];

function count(root: THREE.Object3D) {
  let triangles = 0;
  let whole = true;
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    triangles += o.geometry.index.count / 3;
    whole &&= Array.from(o.geometry.attributes.position.array as Float32Array).every(
      Number.isFinite,
    );
  });
  return { triangles, whole };
}

function worn(kind: ArmyKind, { rolled = false, fine = false } = {}) {
  const b = bones();
  const mats = stuffs(null);
  const paint = new THREE.MeshStandardMaterial();
  const tails = armyCoat(b.chest, b.arms, mats, paint, { kind, rolled }, fine);
  b.root.updateMatrixWorld(true);
  const waist = b.chest.getWorldPosition(new THREE.Vector3()).y;
  const hits = (x: number, y: number, from: 1 | -1) =>
    new THREE.Raycaster(
      new THREE.Vector3(x, waist + y, from * 3),
      new THREE.Vector3(0, 0, -from),
      0,
      3,
    ).intersectObject(b.chest, true).length;
  return { b, tails, paint, hits, ...count(b.root) };
}

describe('the army clothes', () => {
  it('are ten old ones and six futuristic ones', () => {
    const future = KINDS.filter((k) => armyCut(k).future);
    expect(future).toHaveLength(6);
    expect(KINDS).toHaveLength(16);
  });

  it.each(KINDS)('%s covers the back, and the front if it is buttoned up', (kind) => {
    const { whole, hits } = worn(kind);
    expect(whole).toBe(true);
    for (const y of [0.1, 0.25, 0.45]) {
      expect(hits(0.05, y, -1), `back at ${y}`).toBeGreaterThan(0);
      // Close to the middle: fur leans in over the edges of an open coat.
      expect(hits(0.02, y, 1) > 0, `front at ${y}`).toBe(armyCut(kind).closed);
    }
  });

  // Asked 2026-12-31: "no red horiz lines on the white fur jackets".
  it('has no glowing lines on the white fur', () => {
    const glows = (kind: ArmyKind) => {
      const { b } = worn(kind);
      let n = 0;
      b.root.traverse((o) => {
        if (/glow|wire/.test(o.userData.part ?? '')) n++;
      });
      return n;
    };
    expect(glows('icebear')).toBe(0);
    expect(glows('redline')).toBeGreaterThan(0);
  });

  it.each(KINDS)('%s hangs in two halves under the waist, as far as it is long', (kind) => {
    const { tails } = worn(kind);
    expect(tails).toHaveLength(2);
    for (const tail of tails) {
      const { min } = new THREE.Box3().setFromObject(tail);
      const waist = tail.getWorldPosition(new THREE.Vector3()).y;
      expect(waist - min.y).toBeGreaterThan(armyCut(kind).long - 0.02);
      expect(waist - min.y).toBeLessThan(armyCut(kind).long + 0.12);
    }
  });

  it.each(KINDS)('%s is sewn with less than half the triangles for a phone', (kind) => {
    expect(worn(kind).triangles).toBeLessThan(worn(kind, { fine: true }).triangles / 2);
  });

  it('lets each half go with its own knee, though the chest turns', () => {
    const { b, tails } = worn('greatcoat');
    b.legs[0].group.rotation.x = -0.5;
    b.legs[1].group.rotation.x = 0.5;
    b.chest.rotation.y = 0.2;
    stride(tails, b.chest, b.legs, 0, 0);
    const hem = tails.map((tail) => new THREE.Vector3(0, -0.6, 0).applyMatrix4(tail.matrix).z);
    expect(hem[0]).toBeGreaterThan(0.2);
    expect(hem[1]).toBeLessThan(-0.2);
  });

  it('has fur only on the fur coats, each with a skin of its own under it', () => {
    for (const kind of KINDS) {
      const { b } = worn(kind);
      const parts: string[] = [];
      b.root.traverse((o) => o.userData.part && parts.push(o.userData.part));
      expect(parts.includes('army fur'), kind).toBe(!!armyCut(kind).fur);
      expect(parts.includes('army hide'), kind).toBe(!!armyCut(kind).fur);
    }
  });

  it('has armour in the old paint, and only where it is armour', () => {
    const painted = (kind: ArmyKind) => {
      const { b, paint } = worn(kind);
      let any = false;
      b.root.traverse((o) => {
        any ||= o instanceof THREE.Mesh && o.material === paint;
      });
      return any;
    };
    expect(painted('iron')).toBe(true);
    expect(painted('field')).toBe(false);
  });

  it('rolls up the sleeves of the shirt only', () => {
    expect(armyRolled({ kind: 'field', rolled: true })).toBe(true);
    expect(armyRolled({ kind: 'field' })).toBe(false);
    expect(armyRolled({ kind: 'greatcoat', rolled: true })).toBe(false);
    const { b } = worn('field', { rolled: true });
    expect(b.arms[0].low.getObjectsByProperty('type', 'Mesh')).toHaveLength(0);
  });
});

describe('a robot in army clothes', () => {
  it.each(KINDS)('stands whole in %s, with trousers in boots', (kind) => {
    const d = rebelRobot(
      'plain',
      null,
      { army: { kind }, body: 'shield', cut: 'army', cloth: 'khaki', hands: 'two paints' },
      false,
    );
    expect(count(d.root).whole).toBe(true);
    const parts: string[] = [];
    d.root.traverse((o) => {
      if (o.userData.part) parts.push(o.userData.part);
    });
    expect(parts).toContain('trousers weave');
    expect(parts).toContain('shin soft');
    expect(() => d.sway(1, 1)).not.toThrow();
  });

  it('has boots that reach the ground', () => {
    const b = bones();
    armyBoot(b.legs[0], 1, stuffs(null), false);
    b.root.updateMatrixWorld(true);
    const { min } = new THREE.Box3().setFromObject(b.legs[0].group);
    expect(Math.abs(min.y)).toBeLessThan(0.02);
  });
});
