import * as THREE from 'three';
import { expect, it } from 'vitest';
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

it('is another once you race as somebody else, who has your lights too', () => {
  const b = new RallyBike('vintage', null, false, 'buzzard');
  expect(b.is('vintage', 'buzzard')).toBe(true);
  expect(b.is('vintage')).toBe(false);
  let lights = 0;
  b.group.traverse((o) => {
    if (o instanceof THREE.Light) lights++;
  });
  expect(lights).toBeGreaterThan(0);
  b.update(yourRacer(newRally()), 1, 1 / 30, 0.4, false);
  b.dispose();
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
  const other = new RallyBike('own', null, false, 'fathom', false);
  expect(lamps(you)).toBeGreaterThan(0);
  expect(lamps(other)).toBe(0);
  you.dispose();
  other.dispose();
});

it('keeps the paint of a machine that is somebody’s own, whatever you did to that bike', () => {
  keepCoat('chopper', { ...OWN_COAT, main: '#112233' });
  const b = new RallyBike('own', null, false, 'hound');
  expect(b.coat.main).not.toBe('#112233');
  expect(b.is('own', 'hound')).toBe(true);
  expect(b.is('chopper', 'hound')).toBe(false);
  expect(new RallyBike('chopper', null, false, 'hound').coat.main).toBe('#112233');
  b.dispose();
  window.localStorage.clear();
});

it('sits low while you crouch, and a tumble turns it over round its own middle', () => {
  const b = new RallyBike('vintage', null, false);
  const c = yourRacer(newRally());
  b.update(c, 1, 1 / 30, 0, false);
  const stood = b.group.position.y;
  c.flow.crouch = 1;
  b.update(c, 1.03, 1 / 30, 0, false);
  expect(b.group.position.y).toBeLessThan(stood - 0.2);
  c.flow.crouch = 0;
  const middle = () => {
    b.group.updateMatrixWorld(true);
    return b.group.localToWorld(new THREE.Vector3(0, 1.1, 0));
  };
  b.update(c, 1.06, 1 / 30, 0, false);
  const was = middle();
  const up = () => new THREE.Vector3(0, 1, 0).applyQuaternion(b.group.quaternion).y;
  expect(up()).toBeGreaterThan(0.8);
  c.flow.tumble = { kind: 'over', u: 1 / 3 };
  b.update(c, 1.09, 1 / 30, 0, false);
  expect(up()).toBeLessThan(-0.8);
  expect(middle().distanceTo(was)).toBeLessThan(0.4);
  b.dispose();
});
