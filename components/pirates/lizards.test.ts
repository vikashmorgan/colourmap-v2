import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildLizardPirate, type LizardPirate } from './lizards';
import { paints } from './paint';

const built = (kind: LizardPirate) => buildLizardPirate(paints(null, false), kind);
const leather = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((c) => {
    if (c instanceof THREE.Mesh && 'USE_UV' in (c.material.defines ?? {})) n++;
  });
  return n;
};
const named = (o: THREE.Object3D, name: string) => o.getObjectByName(name);

describe('the robot lizards of the crew', () => {
  it('puts jackets on two of them and leaves one in bare copper', () => {
    expect(leather(built('skarn').top)).toBeGreaterThan(0);
    expect(leather(built('vesk').top)).toBeGreaterThan(0);
    expect(leather(built('grit').top)).toBe(0);
  });

  it('wears no hat, whoever it is', () => {
    for (const k of ['skarn', 'vesk', 'grit'] as const)
      expect(named(built(k).head, 'hat')).toBeUndefined();
  });

  it('gives only Skarn a fur collar', () => {
    expect(built('skarn').hair).toHaveLength(1);
    expect(built('vesk').hair).toHaveLength(0);
  });

  it('sways its tail', () => {
    const l = built('grit');
    const turns = () => {
      const out: number[] = [];
      l.legs.traverse((o) => o.userData.moving && out.push(o.rotation.y));
      return out;
    };
    l.live?.(0.1);
    const was = turns();
    for (let i = 0; i < 10; i++) l.live?.(0.1);
    expect(turns()).not.toEqual(was);
    expect(was.length).toBeGreaterThan(8);
  });
});
