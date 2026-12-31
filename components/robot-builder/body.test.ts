import * as THREE from 'three';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { alienHead, SKINS } from '@/components/aliens/looks';
import { YELLOW_ROBOTS } from '@/components/mothership/rebel-cast';
import { BIGGEST } from '@/components/robots/bubble';
import {
  ALIEN_KINDS,
  ALIEN_SKINS,
  ALIEN_STARTS,
  BACKS,
  CHESTS,
  COATS,
  DEFAULT_BUILD,
  fitsGlass,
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
/** How far its back reaches between the hips and the neck: the hem of a long coat flares out further. */
const backOf = (b: Partial<RobotBuild>) => {
  const r = built(b);
  const p = new THREE.Vector3();
  let far = 0;
  r.group.updateWorldMatrix(true, true);
  r.group.traverse((o) => {
    const at = o instanceof THREE.Mesh && o.geometry.getAttribute('position');
    if (!at) return;
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
      if (p.y > 1.1 && p.y < 1.5) far = Math.min(far, p.z);
    }
  });
  r.dispose();
  return far;
};

describe('a robot from the choices', () => {
  // A breath between robots, or the machine keeps every one of them until the last: 8 GB.
  afterEach(() => new Promise((done) => setTimeout(done, 0)));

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

  // One robot at a time: building one is slow on the test machine.
  // The map case hangs at the hip, not behind: army-packs.test.ts looks after it.
  const packs = BACKS.map((b) => b.id).filter(
    (id) => id !== 'none' && id !== 'mapcase' && !isCape(id),
  );
  describe.each(COATS.map((c) => c.id))('over the coat "%s"', (coat) => {
    let without = 0;
    beforeAll(() => {
      without = backOf({ coat });
    });
    it.each(packs)('hangs the pack "%s" behind it', (back) => {
      expect(backOf({ coat, back })).toBeLessThan(without - 0.03);
    });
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

  it('wears a hat on its head, a helmet in place of it, and no antennas in the bubble', () => {
    const on = (b: Partial<RobotBuild>) => choiceOf({ ...DEFAULT_BUILD, ...b });
    expect(on({}).head).toMatchObject({ hat: undefined, covered: false });
    expect(on({ bubble: 'teeth' }).head).toMatchObject({ skull: 'block', hat: 'teeth' });
    expect(on({ bubble: 'glass' }).head).toMatchObject({ hat: undefined, covered: true });
    const hood = on({ bubble: 'hood' });
    expect(hood).toMatchObject({ hood: { base: expect.any(String) }, head: { covered: true } });
    expect(on({}).hood).toBeUndefined();
    expect(on({ bubble: 'racer' }).lamp).toMatchObject({ helmet: 'racer' });
    const rider = on({ bubble: 'rider' });
    expect(rider.head).toBeUndefined();
    expect(rider.lamp).toMatchObject({ helmet: 'rider', tone: { plate: DEFAULT_BUILD.main } });
  });

  it('is polished all over when it is chrome, under a space helmet too', () => {
    const c = choiceOf({ ...DEFAULT_BUILD, finish: 'chrome', bubble: 'space' });
    expect(c.lamp).toMatchObject({ helmet: 'space', tone: { chrome: true, painted: false } });
    expect(toneOf({ ...DEFAULT_BUILD, finish: 'bare' })).toMatchObject({ chrome: false });
    const smooth = (finish: RobotBuild['finish']) => {
      const r = built({ finish, chest: 'lit', bubble: 'space' });
      let least = 1;
      r.group.traverse((o) => {
        const m = o instanceof THREE.Mesh && (o.material as THREE.MeshStandardMaterial);
        if (m && m.vertexColors === true && m.metalness > 0.9) least = Math.min(least, m.roughness);
      });
      r.dispose();
      return least;
    };
    expect(smooth('chrome')).toBeLessThan(0.2);
    expect(smooth('bare')).toBeGreaterThan(0.3);
  });

  it("wears the rider's suit in its colour, with no jacket and no thin legs under it", () => {
    const suit = { coat: 'rider', dye: 'ochre' } as const;
    expect(choiceOf({ ...DEFAULT_BUILD, ...suit }).suit?.base).toBe('#b27d22');
    expect(choiceOf(DEFAULT_BUILD).suit).toBeUndefined();
    const r = built(suit);
    expect(r.rise).toBe(0);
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

  it('is the yellow robot of the Rebel cast by default, with his coat as the second', () => {
    const { hero, coat } = YELLOW_ROBOTS;
    const { head, ...rest } = hero.choice;
    const mine = choiceOf(DEFAULT_BUILD);
    expect(mine).toMatchObject(rest);
    expect(mine.head).toMatchObject({ skull: head?.skull, face: head?.face, ears: head?.ears });
    expect(mine.head?.tone).toMatchObject({ plate: '#a5772c', second: '#4a3a2c' });
    const second = STARTS.find((s) => s.name === 'Red Coat')?.build;
    const dressed = choiceOf({ ...DEFAULT_BUILD, ...second });
    const { legs, pads, crate } = coat.choice;
    expect(dressed).toMatchObject({ legs, pads, crate });
    expect([mine.cables, dressed.cables]).toEqual([undefined, undefined]);
    expect(dressed.look?.long).toBe(coat.choice.long);
  });

  it('stands taller on thin legs, on the same ground', () => {
    const tall = (cut: RobotBuild['cut']) => {
      const r = buildRobot({ ...DEFAULT_BUILD, cut }, null, false);
      r.update(0);
      const box = new THREE.Box3().setFromObject(r.group, true);
      return { top: box.max.y, foot: box.min.y, rise: r.rise };
    };
    const [thin, loose] = [tall('thin'), tall('straight')];
    expect(loose.rise).toBe(0);
    expect(thin.rise).toBeGreaterThan(0.05);
    expect(thin.top - loose.top).toBeCloseTo(thin.rise, 1);
    expect(thin.foot).toBeCloseTo(loose.foot, 1);
  });

  it('puts one of the new torsos in place of the chest, and keeps the arms', () => {
    const c = choiceOf({ ...DEFAULT_BUILD, chest: 'beetle' });
    expect(c).toMatchObject({ torso: 'beetle', arms: 'shield' });
    expect([c.crate, c.body]).toEqual([undefined, undefined]);
    expect(choiceOf({ ...DEFAULT_BUILD, chest: 'crate' })).toMatchObject({ crate: true });
    expect(choiceOf({ ...DEFAULT_BUILD, chest: 'keel' }).torso).toBeUndefined();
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

  it('is only a lamp when its head is one, and wears a glass dome in place of its top', () => {
    const lamp = choiceOf({ ...DEFAULT_BUILD, head: 'bulb', top: 'brain', mouth: 'teeth' });
    expect(lamp.head).toBeUndefined();
    expect(lamp.lamp).toMatchObject({ lamp: 'bulb', tone: { plate: DEFAULT_BUILD.main } });
    expect(choiceOf({ ...DEFAULT_BUILD, top: 'frog' }).head).toMatchObject({
      glass: 'frog',
      tops: [],
    });
    expect(choiceOf({ ...DEFAULT_BUILD, top: 'valve' }).head).toMatchObject({
      glass: undefined,
      tops: ['valve'],
    });
    for (const head of ['bulb', 'valve'] as const)
      expect(size({ head, bubble: 'glass' }).max.y).toBeGreaterThan(1.8);
  });

  it('paints it in the colours that were chosen', () => {
    const b = { ...DEFAULT_BUILD, main: '#112233', second: '#445566', light: 'off' } as const;
    expect(toneOf(b)).toMatchObject({
      plate: '#112233',
      second: '#445566',
      light: null,
      painted: true,
    });
    expect(choiceOf(b).hands).toBe('two paints');
    expect(choiceOf({ ...b, forearms: 'metal' }).hands).toBe(true);
  });

  it('leaves out what was not chosen, and wears trousers or has thin legs of its own', () => {
    const c = choiceOf({ ...DEFAULT_BUILD, cut: 'straight', pads: 'none' });
    expect(c).toMatchObject({ bare: true, noPack: false, cut: 'straight', cloth: 'dark' });
    expect([c.legs, c.pads]).toEqual([undefined, undefined]);
    expect(choiceOf(DEFAULT_BUILD)).toMatchObject({ legs: 'thin', discs: false });
    expect(c.cloak).toBeUndefined();
    const p = choiceOf({
      ...DEFAULT_BUILD,
      coat: 'poncho',
      back: 'jets',
      ears: 'none',
      dye: 'moss',
    });
    expect(p).toMatchObject({ bare: false, noPack: true, cloak: { base: '#55583c', whole: true } });
  });

  it('makes a dye paler where it is worn and darker in its folds', () => {
    const light = (hex: string) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).l;
    const w = wearOf('#5a2a26');
    expect(light(w.worn)).toBeGreaterThan(light(w.base));
    expect(light(w.deep)).toBeLessThan(light(w.base));
  });

  it('takes a small machine in its hand, and puts it away', () => {
    const r = built();
    r.update(0, { act: { kind: 'take', at: 1.65 } });
    const machine = r.take(true);
    r.group.updateMatrixWorld(true);
    const at = machine.getWorldPosition(new THREE.Vector3());
    // Before its face.
    expect(at.z).toBeGreaterThan(0.2);
    expect(at.y).toBeGreaterThan(1.1);
    expect(r.take(false)).toBe(machine);
    expect(machine.visible).toBe(false);
    r.dispose();
  });
});

describe('an alien you build', () => {
  const quiff = { ...DEFAULT_BUILD, ...ALIEN_STARTS[0].build };

  it('has the skin and the glasses you chose, and no robot’s head', () => {
    const c = choiceOf({ ...quiff, skin: 'red', shades: 'weld' });
    expect(c).toMatchObject({ alien: 'quiff', skin: 'red', shades: 'weld' });
    expect(c.head ?? c.lamp).toBeUndefined();
    expect(choiceOf({ ...quiff, shades: 'none' }).shades).toBeUndefined();
    expect(choiceOf(DEFAULT_BUILD).alien).toBeUndefined();
  });

  it('knows every skin on offer by the same colour', () => {
    expect(Object.fromEntries(ALIEN_SKINS.map((s) => [s.id, s.hex]))).toEqual(
      Object.fromEntries(Object.entries(SKINS).map(([id, s]) => [id, s.skin])),
    );
  });

  it.each(
    ALIEN_STARTS.map((s) => [s.name, s.build] as const),
  )('stands on the ground, walks, and takes the machine in its hand: %s', (_, build) => {
    const r = built(build);
    const box = boxOf(r);
    expect(box.min.y).toBeGreaterThan(-0.03);
    expect(box.min.y).toBeLessThan(0.03);
    expect(box.max.y).toBeGreaterThan(1.7);
    expect(box.max.y).toBeLessThan(2.4);
    for (let i = 1; i < 20; i++) r.update(i / 20, { walk: true });
    expect(r.take(true).visible).toBe(true);
    r.dispose();
  });

  it('has all of its hair in the glass bubble where there is one', () => {
    // The biggest there is, standing in its collar.
    const up = Math.sqrt(BIGGEST ** 2 - 0.165 ** 2) - 0.2;
    for (const { id } of ALIEN_KINDS) {
      const at = alienHead(id, 0.3).scale(1.4, 1.4, 1.4).attributes.position;
      let far = 0;
      for (let i = 0; i < at.count; i++)
        if (at.getY(i) > -0.1)
          far = Math.max(far, Math.hypot(at.getX(i), at.getY(i) - up, at.getZ(i)));
      expect(far < BIGGEST, id).toBe(fitsGlass(id));
    }
  });
});
