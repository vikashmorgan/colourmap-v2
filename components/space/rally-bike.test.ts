import * as THREE from 'three';
import { expect, it } from 'vitest';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { keepCoat, OWN_COAT } from '@/lib/art/bikes';
import { newRally, yourRacer } from '@/lib/art/space-rally';
import { RallyBike } from './rally-bike';

it('stands where your racer is, over the sand, and hides from its own seat and between races', () => {
  const b = new RallyBike('vintage', null, false);
  expect(b.id).toBe('vintage');
  expect(b.group.visible).toBe(false);
  const c = yourRacer(newRally());
  b.update(c, 1, 1 / 30, 0, false);
  expect(b.group.visible).toBe(true);
  expect(b.group.position.x).toBeCloseTo(c.pos[0]);
  expect(b.group.position.z).toBeCloseTo(c.pos[2]);
  expect(b.group.rotation.y).toBeCloseTo(c.yaw);
  b.update(c, 1.1, 1 / 30, 0, true);
  expect(b.group.visible).toBe(false);
  b.update(null, 1.2, 1 / 30, 0, false);
  expect(b.group.visible).toBe(false);
  let air = 0;
  b.group.traverse((o) => {
    if (o instanceof THREE.Mesh && (o.material as THREE.Material).userData.air) air++;
  });
  expect(air).toBeGreaterThan(3);
  b.dispose();
});

it('is another bike once you painted it or swapped a part', () => {
  const b = new RallyBike('chopper', null, false);
  expect(b.is('chopper')).toBe(true);
  expect(b.is('bobber')).toBe(false);
  keepCoat('chopper', { ...OWN_COAT, nose: 'missile' });
  expect(b.is('chopper')).toBe(false);
  b.dispose();
  window.localStorage.clear();
});

it('lights the way for you alone: a rival brings no more lights', () => {
  const lamps = (b: RallyBike) => {
    let n = 0;
    b.group.traverse((o) => {
      if (o instanceof THREE.Light) n++;
    });
    return n;
  };
  const you = new RallyBike('nomad', null, false);
  const other = new RallyBike('nomad', null, false, OWN_COAT, rebelRobot('fin', null, {}, false));
  expect(lamps(you)).toBeGreaterThan(0);
  expect(lamps(other)).toBe(0);
  you.dispose();
  other.dispose();
});
