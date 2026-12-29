import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import { buildFolk, CANYON_FOLK, FOLK_NAMES } from './folk';

/** The middle of an arm, which is enough to tell up from down. */
const middle = (arm: THREE.Object3D) =>
  new THREE.Box3().setFromObject(arm).getCenter(new THREE.Vector3());

describe('the people of the canyon', () => {
  it.each(FOLK_NAMES)('%s is built from the robot pack, about as tall as the others', (name) => {
    const { view, parts } = buildFolk(name, null, false);
    view.update(0, 0);
    parts.staff.removeFromParent();
    parts.gun.removeFromParent();
    const box = new THREE.Box3().setFromObject(view.group);
    expect(box.min.y).toBeGreaterThan(-0.1);
    expect(box.max.y).toBeGreaterThan(2);
    expect(box.max.y).toBeLessThan(3);
  });

  it('all have one bar of light for a face, and no discs on their shoulders', () => {
    for (const name of FOLK_NAMES) {
      const choice: RobotChoice = CANYON_FOLK[name].choice;
      // Those who push the carts wear the old mine's heads, a lamp on each.
      if (choice.own) continue;
      if (choice.head) expect(choice.head.face).toBe('neonBar');
      else expect(choice.lamp).toMatchObject({ helmet: 'racer' });
      if (choice.biker) expect(choice.discs).toBe(false);
    }
  });

  it('holds a rifle only when armed and a staff only on foot', () => {
    const { view, parts, mood } = buildFolk('watch', null, false);
    const shows = () => {
      view.update(0, 0);
      return [parts.gun.visible, parts.staff.visible];
    };
    mood('guard', true);
    expect(shows()).toEqual([true, false]);
    mood('lean', false);
    expect(shows()).toEqual([false, false]);
    mood('walk', false);
    expect(shows()).toEqual([false, true]);
  });

  it('raises both arms to wave', () => {
    const { view, parts, mood } = buildFolk('ace', null, false);
    const high = () => {
      view.update(0, 0);
      view.group.updateMatrixWorld(true);
      return parts.arms.map((a) => middle(a).y);
    };
    mood('lean', false);
    const down = high();
    mood('wave', false);
    const up = high();
    expect(up[0]).toBeGreaterThan(down[0] + 0.3);
    expect(up[1]).toBeGreaterThan(down[1] + 0.3);
  });

  it('holds both hands low before him to push a cart', () => {
    const { view, parts, mood } = buildFolk('hauler', null, false);
    mood('push', false);
    view.update(0, 0);
    view.group.updateMatrixWorld(true);
    const [left, right] = parts.arms.map(middle);
    expect(left.y).toBeCloseTo(right.y, 1);
    for (const m of [left, right]) expect(m.z).toBeGreaterThan(0.05);
    expect([parts.gun.visible, parts.staff.visible]).toEqual([false, false]);
  });
});
