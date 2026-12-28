import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shop } from './kit';
import { buildMachine, dullPaint, layoutOf } from './machine';

const tone = {
  plate: '#a5772c',
  second: '#4a3a2c',
  dark: '#33271f',
  trim: '#a9743f',
  pad: '#5a3a26',
  light: '#ff5a12',
  painted: true,
};
const inside = (a: { x: number; y: number; w: number; h: number }, w: number, h: number) =>
  a.x > 0 && a.y > 0 && a.w > 0 && a.h > 0 && a.x + a.w < w && a.y + a.h < h;

describe('the machine a robot holds', () => {
  it.each([
    { w: 412, h: 473, head: 104, foot: 34 },
    { w: 390, h: 636, head: 84, foot: 72 },
    { w: 640, h: 390, head: 68, foot: 58, side: 34 },
  ])('has its screen between a row on top and one below: $w by $h', (size) => {
    const { screen, head, foot } = layoutOf(size);
    for (const r of [screen, head, foot]) expect(inside(r, size.w, size.h)).toBe(true);
    expect(head.y + head.h).toBeLessThan(screen.y);
    expect(foot.y).toBeGreaterThan(screen.y + screen.h);
    // As far from the left edge as from the right one.
    for (const r of [screen, head, foot]) expect(r.x * 2 + r.w).toBe(size.w);
  });

  it('is as big as its picture, with nothing in front of the screen', () => {
    const size = { w: 412, h: 473, head: 104, foot: 34 };
    const g = buildMachine(size, shop(null, false), tone);
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g, true);
    expect(box.max.y - box.min.y).toBeGreaterThan(0.42);
    expect(box.max.y - box.min.y).toBeLessThan(0.52);
    const eye = (x: number, y: number) =>
      new THREE.Raycaster(
        new THREE.Vector3((x - size.w / 2) / 1000, (size.h / 2 - y) / 1000, 1),
        new THREE.Vector3(0, 0, -1),
      ).intersectObject(g, true).length;
    const { screen: s, head } = layoutOf(size);
    expect(eye(s.x + s.w / 2, s.y + s.h / 2)).toBe(0);
    expect(eye(s.x + s.w / 2, s.y + 6)).toBe(0);
    expect(eye(head.x + head.w / 2, head.y + head.h / 2)).toBeGreaterThan(0);
  });

  it('has a lit screen when a robot in a scene holds it', () => {
    const size = { w: 300, h: 340, head: 90, foot: 30 };
    const g = buildMachine(size, shop(null, false), tone, true);
    g.updateMatrixWorld(true);
    const { screen: s } = layoutOf(size);
    const from = new THREE.Vector3(0, (size.h / 2 - s.y - s.h / 2) / 1000, 1);
    const [hit] = new THREE.Raycaster(from, new THREE.Vector3(0, 0, -1)).intersectObject(g, true);
    expect(hit).toBeTruthy();
  });

  it('takes the shine off paint once, however many parts share it', () => {
    const paint = new THREE.MeshStandardMaterial({ metalness: 0, envMapIntensity: 1 });
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(), paint));
    dullPaint(g);
    expect(paint.envMapIntensity).toBeCloseTo(0.22);
  });
});
