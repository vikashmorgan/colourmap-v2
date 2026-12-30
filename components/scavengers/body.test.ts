import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { stolenArm, twitch, wield } from './body';
import { PAINT, SCAVENGER_HEADS } from './heads';

const own = {
  tone: PAINT.siren,
  head: (env: THREE.Texture | null, fine: boolean) => SCAVENGER_HEADS.siren(PAINT.siren, env, fine),
};

describe('a Scavenger body', () => {
  it('holds his head, then snaps it round, and never too far', () => {
    expect(twitch(0.2, 0)).toEqual(twitch(0.5, 0));
    expect(twitch(0.5, 0)).not.toEqual(twitch(0.9, 0));
    for (let t = 0; t < 20; t += 0.13) {
      const [turn, tilt] = twitch(t, 3);
      expect(Math.abs(turn)).toBeLessThanOrEqual(0.3);
      expect(Math.abs(tilt)).toBeLessThanOrEqual(0.16);
    }
  });

  it('paints one arm in another paint and leaves the other', () => {
    const redder = (arm: THREE.Object3D) => {
      let [r, b] = [0, 0];
      arm.traverse((o) => {
        const c = o instanceof THREE.Mesh ? o.geometry.attributes.color : null;
        for (let i = 0; c && i < c.count; i++) {
          r += c.getX(i);
          b += c.getZ(i);
        }
      });
      return r / b;
    };
    let arms: THREE.Object3D[] = [];
    rebelRobot(
      'plain',
      null,
      {
        own,
        torso: 'coin',
        bare: true,
        hands: 'paint',
        extra: (b) => {
          stolenArm(b, 1, '#7a1a10');
          arms = b.arms.map((a) => a.group);
          return () => {};
        },
      },
      false,
    );
    expect(redder(arms[1])).toBeGreaterThan(redder(arms[0]) * 1.5);
  });

  it('keeps the weapon in his fist while he moves', () => {
    let far = 0;
    const d = rebelRobot(
      'plain',
      null,
      {
        own,
        torso: 'coin',
        bare: true,
        hands: 'paint',
        extra: (b) => {
          const move = wield(b, 1, 'harpoon', {
            arm: [-0.3, 0.4, -1.3],
            way: [0, 1, 0],
            grip: 0.8,
          });
          return (t, w) => {
            move(t, w);
            b.root.updateWorldMatrix(true, true);
            const pole = b.root.children.find((o) => o.userData.part === 'weapon');
            const held = pole?.localToWorld(new THREE.Vector3(0, 0, 0.8));
            const hand = b.arms[1].tip.getWorldPosition(new THREE.Vector3());
            far = Math.max(far, held?.distanceTo(hand) ?? 9);
          };
        },
      },
      false,
    );
    for (const t of [0, 0.7, 1.9]) d.sway(t, 1);
    expect(far).toBeLessThan(0.2);
  });
});
