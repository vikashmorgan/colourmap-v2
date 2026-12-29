import * as THREE from 'three';
import { expect, it } from 'vitest';
import { stuffs } from '@/components/mothership/tailor';
import { buzzard, ruff } from './buzzard';

it('has a head that reaches forward on its neck, the beak hooked down', () => {
  const head = buzzard.own?.head(null, false);
  if (!head) throw new Error('no head');
  const box = new THREE.Box3().setFromObject(head.group);
  expect(box.max.z).toBeGreaterThan(0.35);
  expect(box.min.z).toBeLessThan(-0.05);
});

it('wears a ruff all round, over the shoulders', () => {
  const chest = new THREE.Group();
  ruff({ chest, mats: stuffs(null) as never }, false);
  const box = new THREE.Box3().setFromObject(chest);
  expect(box.max.x).toBeGreaterThan(0.2);
  expect(box.min.x).toBeLessThan(-0.2);
  expect(box.max.y).toBeLessThan(0.75);
});
