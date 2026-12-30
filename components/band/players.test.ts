import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LIMBS } from '@/components/tower/robots';
import { STRINGS } from './guitars';
import { BELL, PEARLS, TIP } from './horn';
import { MUSICIANS, type Musician, musician, type Player } from './players';

const men = Object.fromEntries(MUSICIANS.map((w) => [w, musician(w, null, 0.4)])) as Record<
  Musician,
  Player
>;
/** Where a fingertip is, in the space of the instrument. */
const tip = (man: Player, hand: 0 | 1, i: number) => man.hands[hand].tip(i);

describe('the three musicians', () => {
  it('are whole and light enough for a phone', () => {
    for (const who of MUSICIANS) {
      let n = 0;
      men[who].group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const at = o.geometry.getAttribute('position');
        n += (o.geometry.index?.count ?? at.count) / 3;
        for (let i = 0; i < at.count; i += 97)
          expect(Number.isFinite(at.getX(i) + at.getY(i) + at.getZ(i)), who).toBe(true);
      });
      expect(n, who).toBeGreaterThan(20000);
      expect(n, who).toBeLessThan(260000);
    }
  });

  it('gives the horn to one and a guitar to each of the others', () => {
    expect(men.solace.horn).not.toBeNull();
    expect(men.solace.guitar).toBeNull();
    for (const who of ['delta', 'afro'] as const) {
      expect(men[who].guitar?.strings).toHaveLength(6);
      expect(men[who].horn).toBeNull();
    }
  });

  it('keeps his fingers on the keys, however he moves', () => {
    for (const t of [0, 1.7, 4.2])
      for (const level of [0, 1]) {
        men.solace.play({ t, level, keys: [1, 1, 1, 1, 1, 1] });
        expect(tip(men.solace, 0, 1).distanceTo(PEARLS[1])).toBeLessThan(0.02);
        expect(tip(men.solace, 1, 1).distanceTo(PEARLS[4])).toBeLessThan(0.02);
      }
  });

  it('lifts only the finger whose key is up', () => {
    men.solace.play({ t: 1, keys: [1, 1, 1, 1, 1, 1] });
    const down = [0, 1, 2].map((i) => tip(men.solace, 0, i).clone());
    men.solace.play({ t: 1, keys: [1, 0, 1, 1, 1, 1] });
    const moved = [0, 1, 2].map((i) => tip(men.solace, 0, i).distanceTo(down[i]));
    expect(moved[1]).toBeGreaterThan(0.004);
    expect(moved[0]).toBeLessThan(1e-6);
    expect(moved[2]).toBeLessThan(1e-6);
  });

  it('puts the guitarists on the strings, and further along the neck for a higher fret', () => {
    for (const who of ['delta', 'afro'] as const) {
      const at = [2, 9].map((fret) => {
        men[who].play({ t: 1, fret });
        const p = tip(men[who], 0, 1).clone();
        expect(Math.abs(p.z - STRINGS), who).toBeLessThan(0.02);
        return p.x;
      });
      expect(at[0]).toBeGreaterThan(at[1] + 0.05);
    }
  });

  it('strums across the strings', () => {
    const y = [-1, 1].map((strum) => {
      men.afro.play({ t: 1, strum });
      return tip(men.afro, 1, 0).y;
    });
    expect(y[0] - y[1]).toBeGreaterThan(0.03);
  });

  it('glows in the bell when it is loud', () => {
    men.solace.play({ t: 1, level: 0.8 });
    expect(men.solace.horn?.glow.value).toBeCloseTo(0.8);
  });

  const bone = (man: Player, i: number) => man.robot.bones[i].position.clone();
  const still = { t: 1, sway: 0, turn: 0, dip: 0, tap: 0 };

  it('opens and folds the whole body with the horn, and the horn stays in his mouth', () => {
    const at = [1, -1].map((lift) => {
      men.solace.play({ ...still, lift });
      const mouth = men.solace.head.group.localToWorld(men.solace.head.mouth.clone());
      const horn = men.solace.horn?.group.localToWorld(TIP.clone());
      expect(horn?.distanceTo(mouth)).toBeLessThan(0.03);
      return men.solace.horn?.group.localToWorld(BELL.clone()).y ?? 0;
    });
    expect(at[0]).toBeGreaterThan(at[1] + 0.5);
  });

  it('takes the horn out of his mouth between two phrases', () => {
    men.solace.play({ ...still, lift: 0, rest: 1 });
    const mouth = men.solace.head.group.localToWorld(men.solace.head.mouth.clone());
    expect(men.solace.horn?.group.localToWorld(TIP.clone()).distanceTo(mouth)).toBeGreaterThan(
      0.15,
    );
  });

  it('hangs the electric guitar lower than his ribs, and throws the arm over his shoulder', () => {
    men.afro.play({ ...still, lift: 0 });
    const chest = bone(men.afro, 1).y;
    expect(men.afro.guitar?.group.position.y).toBeLessThan(chest - 0.1);
    const hand = () => men.afro.hands[1].group.getWorldPosition(new THREE.Vector3()).y;
    men.afro.group.updateMatrixWorld(true);
    const low = hand();
    men.afro.play({ ...still, lift: 0, swing: 1 });
    men.afro.group.updateMatrixWorld(true);
    expect(hand()).toBeGreaterThan(low + 2);
  });

  it('leaves the Delta man on his seat', () => {
    for (const lift of [-1, 1]) {
      men.delta.play({ ...still, lift, dip: 1, sway: 1 });
      expect(bone(men.delta, 0).toArray()).toEqual([0, 0.6, -0.12]);
    }
  });

  it('never stretches an arm: the wrist stays at the hand', () => {
    for (const who of MUSICIANS)
      for (const lift of [-1, 0, 1])
        for (const swing of who === 'afro' ? [0, 0.5, 1] : [0]) {
          men[who].play({ t: 2, level: 0.8, lift, swing, fret: 3 });
          men[who].group.updateMatrixWorld(true);
          for (const i of [0, 1]) {
            const hand = men[who].hands[i].group.getWorldPosition(new THREE.Vector3());
            const wrist = men[who].robot.bones[LIMBS + i * 3 + 2].getWorldPosition(
              new THREE.Vector3(),
            );
            expect(hand.distanceTo(wrist), `${who} ${lift} ${swing} ${i}`).toBeLessThan(0.06);
          }
        }
  });

  it('moves without a jerk when a note starts suddenly', () => {
    const at: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) {
      men.solace.play({ t: 20 + i / 60, level: i < 60 ? 0 : 1 });
      at.push(bone(men.solace, 2));
    }
    const steps = at.slice(1).map((p, i) => p.distanceTo(at[i]));
    expect(Math.max(...steps)).toBeLessThan(0.02);
  });

  it('hangs long fringes on the electric man alone, on hem, chest and both arms', () => {
    expect(men.afro.strings).toHaveLength(6);
    for (const f of men.afro.strings)
      expect(f.geometry.attributes.position.count).toBeGreaterThan(0);
    expect(men.solace.strings).toHaveLength(0);
    expect(men.delta.strings).toHaveLength(0);
  });
});
