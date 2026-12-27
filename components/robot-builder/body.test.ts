import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BACKS,
  CHESTS,
  COATS,
  DEFAULT_BUILD,
  isCape,
  type RobotBuild,
  STARTS,
} from '@/lib/art/robot-build';
import { type BuiltRobot, buildRobot, choiceOf, toneOf, wearOf } from './body';

const built = (b: Partial<RobotBuild> = {}) => buildRobot({ ...DEFAULT_BUILD, ...b }, null, false);
const boxOf = (r: BuiltRobot) => new THREE.Box3().setFromObject(r.group, true);
/** How far each part reaches, then lets go of the robot. */
const size = (b: Partial<RobotBuild>) => {
  const r = built(b);
  const box = boxOf(r);
  r.dispose();
  return box;
};

describe('a robot from the choices', () => {
  it.each(
    STARTS.map((s) => [s.name, s.build] as const),
  )('%s stands on its feet, man high', (_, b) => {
    const box = size(b);
    expect(Math.abs(box.min.y)).toBeLessThan(0.04);
    expect(box.max.y).toBeGreaterThan(1.7);
    expect(box.max.y).toBeLessThan(2.4);
    for (const v of [...box.min.toArray(), ...box.max.toArray()])
      expect(Number.isFinite(v)).toBe(true);
  });

  it.each(
    CHESTS.map((c) => c.id),
  )('has the chest "%s", with an old-paint finish or without', (chest) => {
    for (const finish of ['old', 'bare'] as const)
      expect(size({ chest, finish }).max.y).toBeGreaterThan(1.7);
  });

  it('hangs a pack behind it, on the bare back and on every coat', () => {
    for (const coat of COATS.map((c) => c.id)) {
      const without = size({ coat }).min.z;
      for (const back of BACKS.map((b) => b.id).filter((id) => id !== 'none' && !isCape(id)))
        expect(size({ coat, back }).min.z).toBeLessThan(without - 0.03);
    }
  });

  it('is wider when it is big and narrower when it is slim, not taller or shorter by much', () => {
    const [slim, big] = [size({ build: 'slim' }), size({ build: 'big' })];
    expect(big.max.x - big.min.x).toBeGreaterThan(slim.max.x - slim.min.x + 0.05);
    expect(big.max.y / slim.max.y).toBeCloseTo(1.06, 1);
  });

  it('wears the glass bubble, and no shadow falls from it', () => {
    const r = built({ bubble: 'glass' });
    const clear: THREE.Object3D[] = [];
    r.group.traverse((o) => {
      if (o.userData.clear) clear.push(o);
    });
    expect(clear).toHaveLength(1);
    expect(clear[0].castShadow).toBe(false);
    r.dispose();
  });

  it('breathes', () => {
    const r = built();
    const posed = () => {
      const turns: number[] = [];
      r.group.traverse((o) => turns.push(o.rotation.x, o.rotation.y));
      return turns;
    };
    r.update(0);
    const first = posed();
    r.update(1);
    expect(posed()).not.toEqual(first);
    r.dispose();
  });

  it('leaves the lower part off a small head, and gives no second mouth to a head that is one', () => {
    const headOf = (b: Partial<RobotBuild>) => choiceOf({ ...DEFAULT_BUILD, ...b }).head;
    expect(headOf({ mouth: 'teeth' })).toMatchObject({ jaw: 'teeth', short: false });
    expect(headOf({ mouth: 'teeth', size: 'short' })).toMatchObject({
      jaw: undefined,
      short: true,
    });
    expect(headOf({ mouth: 'teeth', head: 'tin' })).toMatchObject({ jaw: undefined });
  });

  it('paints it in the colours that were chosen', () => {
    const b = { ...DEFAULT_BUILD, main: '#112233', second: '#445566', light: 'off' } as const;
    expect(toneOf(b)).toMatchObject({
      plate: '#112233',
      second: '#445566',
      light: null,
      painted: true,
    });
    expect(choiceOf(b).fore).toEqual({ metal: '#112233', second: '#445566', painted: true });
    expect(choiceOf({ ...b, forearms: 'metal' }).fore).toMatchObject({
      metal: '#a9743f',
      painted: false,
    });
  });

  it('leaves out what was not chosen, and always wears trousers', () => {
    const c = choiceOf(DEFAULT_BUILD);
    expect(c).toMatchObject({ bare: true, noPack: false, cut: 'straight', cloth: 'dark' });
    expect(c.cloak).toBeUndefined();
    const p = choiceOf({
      ...DEFAULT_BUILD,
      coat: 'poncho',
      back: 'jets',
      ears: 'none',
      dye: 'moss',
    });
    expect(p).toMatchObject({ bare: false, noPack: true, cloak: { base: '#55583c' } });
  });

  it('makes a dye paler where it is worn and darker in its folds', () => {
    const light = (hex: string) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).l;
    const w = wearOf('#5a2a26');
    expect(light(w.worn)).toBeGreaterThan(light(w.base));
    expect(light(w.deep)).toBeLessThan(light(w.base));
  });
});
