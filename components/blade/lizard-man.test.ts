import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { newDuel } from '@/lib/art/blade-duel';
import { DuelBody } from './body';
import { dressLizard, LizardTail, lizardLimb, lizardMats } from './lizard-man';

const DT = 1 / 60;
const KINDS = ['drifter', 'sneak'] as const;

/** Every link of a tail in the space of its hips. */
function line(tail: LizardTail, hips: THREE.Object3D) {
  hips.updateMatrixWorld(true);
  return tail.links.map((l) => l.getWorldPosition(new THREE.Vector3()));
}

describe('the lizard men', () => {
  it('only the drifter wears a hat', () => {
    const hat = (k: (typeof KINDS)[number]) => new DuelBody(k).group.getObjectByName('hat');
    expect(hat('drifter')).toBeDefined();
    expect(hat('sneak')).toBeUndefined();
  });

  it('leaves the hat off a drifter of the pirate crew', () => {
    const chest = new THREE.Group();
    dressLizard(lizardMats(null), 'drifter', chest, new THREE.Group(), null, false);
    expect(chest.children.length).toBeGreaterThan(0);
    expect(chest.getObjectByName('hat')).toBeUndefined();
  });

  it.each(KINDS)('%s has plates the worn copper can be laid on, and pale claws', (kind) => {
    const m = lizardMats(null);
    for (const leg of [true, false])
      for (const part of lizardLimb(m, kind, leg).parts)
        part.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          expect(o.material).toBe(m.suit);
          for (const a of ['color', 'aPlate', 'aSeed'])
            expect(o.geometry.attributes[a]).toBeDefined();
        });
    const foot = lizardLimb(m, kind, true).parts[3].children[0] as THREE.Mesh;
    const c = foot.geometry.attributes.color;
    const p = foot.geometry.attributes.position;
    let tip = 0;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > p.getZ(tip)) tip = i;
    expect(c.getX(tip)).toBeGreaterThan(0.6);
  });

  it.each(
    KINDS,
  )('%s keeps its tail off the floor and behind it, and swings it out in a turn', (kind) => {
    const hips = new THREE.Group();
    hips.position.y = 0.85;
    const tail = new LizardTail(lizardMats(null), kind, hips);
    for (let i = 0; i < 120; i++) {
      tail.step(DT, 0, 1, i * 0.12, 0);
      const at = line(tail, hips);
      expect(Math.min(...at.map((a) => a.y))).toBeGreaterThan(0.06);
      expect(at[at.length - 1].z).toBeLessThan(-0.5);
    }
    const calm = Math.abs(line(tail, hips)[8].x);
    for (let i = 0; i < 40; i++) tail.step(DT, 6, 0, 0, 0);
    expect(Math.abs(line(tail, hips)[8].x)).toBeGreaterThan(calm + 0.2);
  });

  it('drops its jaw to strike, and shuts it again', () => {
    const b = new DuelBody('drifter');
    const f = { ...newDuel().you, kind: 'drifter' as const };
    const jaw = () => (b as unknown as { gape: number }).gape;
    for (let i = 0; i < 60; i++) b.update(f, DT, 6);
    expect(jaw()).toBeLessThan(0.15);
    f.act = 'strike';
    for (let i = 0; i < 20; i++) b.update(f, DT, 2);
    expect(jaw()).toBeGreaterThan(0.6);
    b.dispose();
  });
});
