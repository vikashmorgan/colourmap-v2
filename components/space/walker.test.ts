import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel } from '@/components/mothership/rebels';
import { Tracks } from '@/components/ride/tracks';
import { Dust } from '@/components/space/rally-fx';
import { SINK, Walker } from './walker';

const DT = 1 / 30;
const slope = (x: number, z: number) => 0.12 * x + 0.15 * Math.sin(z * 0.8);

describe('feet on the ground', () => {
  it('holds the soles of a Rebel on the sand, a little pressed in, while he walks over it', () => {
    const r = buildRebel('robot-lone');
    const tracks = new Tracks(50, slope);
    const dust = new Dust(60);
    const feet = new Walker({ leg: 1.1, wide: 0.15 }, { floor: slope, sand: slope, tracks, dust });
    const tips: THREE.Object3D[] = [];
    r.group.traverse((o) => {
      if (o.userData.part === 'boot soft') tips.push(o.parent as THREE.Object3D);
    });
    expect(tips).toHaveLength(2);
    const was: (THREE.Vector3 | null)[] = [null, null];
    for (let t = 0; t < 4; t += DT) {
      r.group.position.set(0, slope(0, t * 2), t * 2);
      feet.go(r.group, DT);
      r.update(t, 1, feet);
      r.group.updateMatrixWorld(true);
      feet.steps.feet.forEach((foot, i) => {
        // The ball of the foot: it is what stays put from the landing to the last push.
        const ball = tips[i].localToWorld(new THREE.Vector3(0, -0.07, 0.1));
        if (t > 1 && foot.down && foot.pitch >= 0 && foot.press > 0.95) {
          const deep = slope(ball.x, ball.z) - ball.y;
          expect(deep).toBeGreaterThan(0);
          expect(deep).toBeLessThan(SINK * 1.1 + 0.02);
          const w = was[i];
          if (w) expect(ball.distanceTo(w)).toBeLessThan(0.012);
          was[i] = ball;
        } else was[i] = null;
      });
    }
    expect(tracks.left).toBeGreaterThan(5);
    dust.update(0, 800);
    expect(dust.live).toBeGreaterThan(0);
    r.dispose();
  });

  it('leaves no print and no dust on hard ground', () => {
    const group = new THREE.Group();
    const tracks = new Tracks(50, () => 0);
    const dust = new Dust(20);
    const feet = new Walker(
      { leg: 1.1, wide: 0.15 },
      { floor: () => 0, sand: () => null, tracks, dust },
    );
    for (let t = 0; t < 3; t += DT) {
      group.position.z = t * 2;
      feet.go(group, DT);
    }
    expect(tracks.left).toBe(0);
    expect(dust.live).toBe(0);
  });

  it('sways the body over the planted feet, each in their own way', () => {
    const swing = (sway: number) => {
      const r = buildRebel('robot-swept');
      const feet = new Walker({ leg: 1.1, wide: 0.15 }, { floor: () => 0 }, { sway });
      const hips = r.group.children[0].children[0];
      let most = 0;
      let slid = 0;
      let was: (number[] | null)[] = [null, null];
      for (let t = 0; t < 3; t += DT) {
        r.group.position.z = t * 2;
        feet.go(r.group, DT);
        r.update(t, 1, feet);
        most = Math.max(most, Math.abs(hips.position.x));
        was = feet.steps.feet.map((foot, i) => {
          const w = was[i];
          if (foot.down && w) slid = Math.max(slid, Math.abs(foot.at[2] - w[2]));
          return foot.down ? [...foot.at] : null;
        });
      }
      r.dispose();
      expect(slid).toBeLessThan(0.001);
      return most;
    };
    expect(swing(0)).toBeCloseTo(0);
    expect(swing(1)).toBeGreaterThan(0.015);
    expect(swing(1)).toBeLessThan(0.05);
  });

  it('stands with the weight on one leg once it stops, the hip on that side up', () => {
    const r = buildRebel('robot-swept');
    const feet = new Walker({ leg: 1.1, wide: 0.15 }, { floor: () => 0 });
    const hips = r.group.children[0].children[0];
    for (let t = 0; t < 6; t += DT) {
      r.group.position.z = Math.min(t, 2) * 2;
      feet.go(r.group, DT);
      r.update(t, 1, feet);
    }
    const on = feet.steps.loose === 1 ? 1 : -1;
    expect(hips.position.x * on).toBeGreaterThan(0.03);
    expect(hips.rotation.z * on).toBeGreaterThan(0.05);
    r.dispose();
  });
});
