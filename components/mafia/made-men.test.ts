import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GANG, gangster } from '@/components/tower/gang';
import { CHEST, LIMBS, type TowerRobot } from '@/components/tower/robots';
import { MADE_MEN, type MadeMan, madeMan, pull, STANCES, type StanceName, take } from './made-men';
import { M } from './skin';
import { FOREGRIP, GRIP } from './tommy';

const WHO = ['boss', 'gunman'] as const satisfies MadeMan[];
const men: Record<MadeMan, TowerRobot> = {
  boss: madeMan('boss', null, 0.4),
  gunman: madeMan('gunman', null, 0.4),
};
const MOST_BUTTONS = 1500;
const skin = (who: MadeMan) => men[who].group.children[0] as THREE.SkinnedMesh;

describe('the Boss and his gunman', () => {
  it('are light enough for a phone, and whole', () => {
    for (const who of WHO) {
      expect(men[who].triangles, who).toBeGreaterThan(20000);
      expect(men[who].triangles, who).toBeLessThan(100000);
      for (const name of ['position', 'normal', 'color', 'aLook']) {
        const p = skin(who).geometry.getAttribute(name);
        for (let i = 0; i < p.count; i += 53)
          expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)), `${who} ${name}`).toBe(true);
      }
    }
  });

  it('stand on the same bones as the gang, the Boss as big as the old one', () => {
    const old = gangster('boss', null, 0.4);
    for (const who of WHO) expect(men[who].bones).toHaveLength(old.bones.length);
    expect(MADE_MEN.boss.frame.scale).toBe(GANG.boss.frame.scale);
    expect(MADE_MEN.gunman.frame.scale).toBeLessThan(MADE_MEN.boss.frame.scale);
    old.dispose();
  });

  it('are black iron in cloth, with a walnut gun; only the Boss wears much gold', () => {
    const count = (who: MadeMan, paint: number, colour: string) => {
      const look = skin(who).geometry.getAttribute('aLook');
      const tint = skin(who).geometry.getAttribute('color');
      const c = new THREE.Color(colour);
      let n = 0;
      for (let i = 0; i < look.count; i++)
        if (look.getX(i) === paint && Math.abs(tint.getX(i) - c.r) < 1e-5) n++;
      return n;
    };
    for (const who of WHO)
      for (const k of ['iron', 'walnut', 'blued', 'glass', 'shirt'] as const)
        expect(count(who, M[k].paint, M[k].colour), `${who} ${k}`).toBeGreaterThan(0);
    const gold = (who: MadeMan) => count(who, M.gold.paint, M.gold.colour);
    expect(gold('boss')).toBeGreaterThan(gold('gunman') * 2);
  });

  it('has Don Gigio without a gold chain on his chest', () => {
    const g = skin('boss').geometry;
    const [look, tint, bone] = ['aLook', 'color', 'skinIndex'].map((n) => g.getAttribute(n));
    const red = new THREE.Color(M.gold.colour).r;
    let n = 0;
    for (let i = 0; i < look.count; i++)
      if (
        bone.getX(i) === CHEST &&
        look.getX(i) === M.gold.paint &&
        Math.abs(tint.getX(i) - red) < 1e-5
      )
        n++;
    // Only the buttons of his jacket are left.
    expect(n).toBeLessThan(MOST_BUTTONS);
  });

  it.each([
    ['boss', -0.27, 0.5],
    ['gunman', -0.205, 0.7],
  ] as const)('wear trousers that part low, in a short level piece and no sharp V: %s', (who, fork, fine) => {
    // Finer than in the game, so there are points enough to measure by.
    const man = madeMan(who, null, fine);
    const { position: p, skinIndex: bone } = (man.group.children[0] as THREE.SkinnedMesh).geometry
      .attributes;
    // The cloth over the hips is the only one that goes with bones of its own. Down to the knee it
    // would close again, so this looks no further than a hand under the fork.
    const lowest = (from: number, to: number) => {
      let y = 0;
      for (let i = 0; i < p.count; i++)
        if (
          bone.getY(i) >= man.bones.length &&
          p.getX(i) >= from &&
          p.getX(i) < to &&
          p.getY(i) > fork - 0.07
        )
          y = Math.min(y, p.getY(i));
      return y;
    };
    const across = [-0.021, -0.007, 0.007].map((x) => lowest(x, x + 0.014));
    for (const y of across) expect(Math.abs(y - fork), who).toBeLessThan(0.03);
    expect(Math.max(...across) - Math.min(...across), who).toBeLessThan(0.02);
    expect(lowest(0.08, 0.12), who).toBeLessThan(fork - 0.055);
    man.dispose();
  });

  it('bend that cloth at the hips: the belt stays, each thigh takes its own side', () => {
    expect(pull(0.1, 0.1, 0, -0.2)).toEqual([0, 0]);
    expect(pull(0.1, -0.3, 0, -0.2)).toEqual([1, 0]);
    expect(pull(-0.1, -0.3, 0, -0.2)).toEqual([0, 1]);
    const [left, right] = pull(0, -0.19, 0.05, -0.2);
    expect(left).toBeCloseTo(right);
    // What he sits on stays with the hips longer.
    expect(pull(0.1, -0.1, -0.1, -0.2)[0]).toBeLessThan(pull(0.1, -0.1, 0.1, -0.2)[0]);
  });

  it('keep both feet on the floor in every stance', () => {
    for (const who of WHO)
      for (const [name, { pose }] of Object.entries(STANCES[who])) {
        expect(pose.hands, `${who} ${name}`).toHaveLength(2);
        for (const f of pose.feet) expect(f.at.y, `${who} ${name}`).toBeCloseTo(0.05);
      }
  });

  it('put the left hand on the front grip when the gun takes two', () => {
    for (const who of WHO)
      for (const name of Object.keys(STANCES[who]) as StanceName[]) {
        const s = STANCES[who][name];
        if (!s.two) continue;
        take(men[who], who, s);
        const [left, right] = [men[who].bones[LIMBS + 2], men[who].bones[LIMBS + 5]];
        // From hand to hand is the way from grip to grip, as big as the gun is.
        const apart = left.position.clone().sub(right.position);
        const along = apart.dot(new THREE.Vector3(0, 0, 1).applyQuaternion(right.quaternion));
        expect(along / FOREGRIP.clone().sub(GRIP).z, `${who} ${name}`).toBeGreaterThan(1.1);
        expect(along / FOREGRIP.clone().sub(GRIP).z, `${who} ${name}`).toBeLessThan(1.25);
      }
  });
});
