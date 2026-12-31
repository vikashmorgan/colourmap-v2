import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TRACKS } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { newRally } from '@/lib/art/space-rally';
import { lightsView, ROWS } from './race-lights';

describe('the three lights, drawn', () => {
  it('hang over the start of both races, high over whoever rides under them', () => {
    for (const track of Object.values(TRACKS)) {
      const v = lightsView(track);
      const box = new THREE.Box3();
      v.group.updateMatrixWorld(true);
      v.group.children[0].traverse((o) => {
        // The glow is only light.
        if (o instanceof THREE.Mesh && o.renderOrder === 0) box.expandByObject(o, true);
      });
      const { x, z } = track.gates[0];
      expect(box.min.y - MARS_GROUND - track.floor(x, z)).toBeGreaterThan(7);
      expect(box.distanceToPoint(new THREE.Vector3(x, box.min.y, z))).toBeLessThan(8);
    }
  });

  it('hang nearer to before you on a phone, all three in sight', () => {
    for (const track of Object.values(TRACKS)) {
      const you = newRally(track).racers.find((r) => r.id === 'you');
      const { left, apart } = ROWS[track.id].phone;
      const lane = you ? track.on(you.pos[0], you.pos[2]).off : 0;
      expect(Math.abs(left + apart - lane) + ROWS[track.id].round).toBeLessThan(27);
      expect(Math.abs(lane - left)).toBeLessThan(2);
    }
  });

  it('glow only from the first number on', () => {
    const track = TRACKS.rally;
    const v = lightsView(track, true);
    const glow = () => {
      let on = false;
      v.group.children[0].traverse((o) => {
        if (o.renderOrder === 7) on = o.visible;
      });
      return on;
    };
    const rally = newRally(track);
    v.update(rally, 0);
    expect(glow()).toBe(false);
    rally.count = 2.9;
    v.call(3, 0.1);
    v.update(rally, 0.1);
    expect(glow()).toBe(true);
    v.update(null, 1);
    expect(glow()).toBe(false);
  });
});
