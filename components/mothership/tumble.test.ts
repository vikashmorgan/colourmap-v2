import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { buildYou } from '@/components/mothership/rebels';
import { onFoot } from '@/components/mothership/tumble';
import { Walker } from '@/components/space/walker';
import type { MainCharacter } from '@/lib/art/main-character';
import type { Roll, Way } from '@/lib/art/roll';

const DT = 1 / 60;
const WAYS: Way[] = ['ahead', 'back', 'left', 'right'];
const FLOOR = 3;

/** Who rolls: as on a phone, and made once, because making them is what takes long. */
const made = new Map<MainCharacter, ReturnType<typeof buildYou>>();
const robot = (who: MainCharacter) => {
  const you = made.get(who) ?? buildYou(who, null, false);
  made.set(who, you);
  return you;
};
afterAll(() => {
  for (const you of made.values()) you.dispose();
});

/** Somebody who stands on a floor at 3 m and turns a little aside; `see` looks at each picture. */
function roll(who: MainCharacter, way: Way, see: (t: number, g: THREE.Object3D) => void) {
  const you = robot(who);
  const scene = new THREE.Scene();
  scene.add(you.group);
  const feet = new Walker(you.build, { floor: () => FLOOR });
  const frame = (now: Roll | null, t: number) => {
    you.group.position.set(5, FLOOR, 2);
    you.group.rotation.set(0, 0.7, 0);
    onFoot(you, feet, now, t, DT);
    scene.updateMatrixWorld(true);
  };
  for (let i = 0; i < 30; i++) frame(null, i * DT);
  const stands = you.group.matrixWorld.clone();
  const now: Roll = { way, t: 0 };
  for (; now.t < 1; now.t += 1 / 45) {
    frame(now, 0.5 + now.t);
    see(now.t, you.group);
  }
  frame(null, 2);
  return { stands, after: you.group.matrixWorld.clone() };
}
const headUp = (g: THREE.Object3D) => new THREE.Vector3(0, 1, 0).transformDirection(g.matrixWorld);

describe('the roll of whoever you play', () => {
  it.each(WAYS)('goes over the way it should, %s, and comes back up where he stood', (way) => {
    let least = 1;
    let first: THREE.Vector3 | null = null;
    const { stands, after } = roll('yellow', way, (_, g) => {
      const up = headUp(g);
      least = Math.min(least, up.y);
      if (!first && up.y < 0.8) first = up;
    });
    expect(least).toBeLessThan(-0.95);
    // His head goes first to where he rolls, as he faces it.
    const falls = (first as unknown as THREE.Vector3).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      -0.7,
    );
    const to = { ahead: falls.z, back: -falls.z, left: falls.x, right: -falls.x }[way];
    expect(to).toBeGreaterThan(0.5);
    after.elements.forEach((e, i) => {
      expect(e).toBeCloseTo(stands.elements[i], 5);
    });
  });

  it.each<MainCharacter>([
    'yellow',
    'lantern',
  ])('lies on the ground, never in it nor over it: %s', (who) => {
    for (const way of WAYS) {
      let n = 0;
      roll(who, way, (t, g) => {
        // Every third picture: each point of the robot is measured.
        if (n++ % 3) return;
        const { min, max } = new THREE.Box3().setFromObject(g, true);
        expect(min.y, `${way} ${t}`).toBeGreaterThan(FLOOR - 0.25);
        expect(min.y, `${way} ${t}`).toBeLessThan(FLOOR + 0.2);
        if (t > 0.35 && t < 0.6) expect(max.y, `${way} ${t}`).toBeLessThan(FLOOR + 1.9);
      });
    }
  });
});
