import type * as THREE from 'three';
import { afterEach, expect, it } from 'vitest';
import { newRally, yourRacer } from '@/lib/art/space-rally';
import { COURSE_LENGTH, LAKE, onCourse } from '@/lib/art/space-rally-land';
import { AIR } from './mars-air';
import { rallyDust, VEILS } from './rally-dust';
import { WAKE } from './sun-shafts';

const names = (g: THREE.Object3D) => {
  const out: string[] = [];
  g.traverse((o) => {
    if (o.userData.dust) out.push(o.userData.dust);
  });
  return out.sort();
};

afterEach(() => {
  AIR.uRally.value = 0;
  AIR.uGale.value = 0;
});

it('is there only while you race, and comes and goes softly', () => {
  const v = rallyDust();
  expect(names(v.group)).toEqual(['gale', 'grains', 'haze']);
  v.update(null, 0.1);
  expect(v.group.visible).toBe(false);
  const you = yourRacer(newRally());
  v.update(you, 0.1);
  expect(v.group.visible).toBe(true);
  expect(AIR.uRally.value).toBeLessThan(0.2);
  for (let i = 0; i < 40; i++) v.update(you, 0.1);
  expect(AIR.uRally.value).toBe(1);
  expect(AIR.uGale.value).toBe(0);
  for (let i = 0; i < 40; i++) v.update(null, 0.1);
  expect(v.group.visible).toBe(false);
});

it('blows a storm on the last lap, and whirls behind you', () => {
  const v = rallyDust(true);
  const you = yourRacer(newRally());
  you.speed = 110;
  you.way = COURSE_LENGTH * 0.9;
  v.update(you, 0.1);
  expect(AIR.uGale.value).toBe(0);
  expect(WAKE.uWake.value.w).toBe(1);
  you.way = COURSE_LENGTH + 1200;
  const before = AIR.uBlown.value;
  v.update(you, 0.1);
  expect(AIR.uGale.value).toBe(1);
  expect(AIR.uBlown.value).toBeGreaterThan(before);
  v.update(null, 0.1);
  expect(AIR.uGale.value).toBe(0);
});

it('creeps over dry sand only', () => {
  const lake = onCourse(LAKE.x, LAKE.z).s;
  for (const { from, to } of VEILS) {
    expect(to).toBeGreaterThan(from);
    expect(lake > from && lake < to).toBe(false);
  }
});
