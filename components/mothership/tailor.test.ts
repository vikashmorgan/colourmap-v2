import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crease, noise, Piece, patch, plate, sheet, sleeve, strap, stuffs } from './tailor';

const wear = { base: '#6b4125', worn: '#bd8a55', deep: '#2e1a0f' };

describe('the tailor', () => {
  it('makes the same noise every time, between its limits', () => {
    for (let i = 0; i < 200; i++) {
      const [x, y] = [i * 0.37, i * 0.91];
      expect(noise(x, y)).toBe(noise(x, y));
      expect(Math.abs(noise(x, y, 2))).toBeLessThanOrEqual(1);
      expect(crease(x, y)).toBeGreaterThanOrEqual(0);
      expect(crease(x, y)).toBeLessThanOrEqual(1);
    }
  });

  it('turns a sleeve with its outside out, closed round', () => {
    const g = sleeve(
      [
        [0.1, 0],
        [0.1, 1],
      ],
      [16, 6],
      wear,
    );
    const [p, n] = [g.attributes.position, g.attributes.normal];
    for (let i = 0; i < p.count; i++)
      expect(p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)).toBeGreaterThan(0.05);
    // The hide meets itself at the seam: a whole number of its pictures go round.
    expect(g.attributes.uv.getX(16) % 1).toBe(0);
  });

  it('rubs edges pale and lets sand gather where it is told', () => {
    const flat = (dust?: () => number) =>
      sheet((u, v) => new THREE.Vector3(u, v, 0), [20, 20], { ...wear, edges: [0, 0, 0.2], dust });
    const g = flat();
    const red = (geo: THREE.BufferGeometry, i: number, j: number) =>
      geo.attributes.color.getX(j * 21 + i);
    expect(red(g, 10, 20)).toBeGreaterThan(red(g, 10, 10) + 0.1);
    expect(
      red(
        flat(() => 1),
        10,
        10,
      ),
    ).toBeGreaterThan(red(g, 10, 10) + 0.1);
  });

  it('bends a plate onto a surface, facing out on both sides of a body', () => {
    for (const side of [1, -1]) {
      const g = plate(
        [
          [-0.1, 0],
          [0.1, 0],
          [0.1, 0.2],
          [-0.1, 0.2],
        ],
        (x, y, off) =>
          new THREE.Vector3(
            side * Math.sin(x / 0.1) * (0.1 + off),
            y,
            Math.cos(x / 0.1) * (0.1 + off),
          ),
      );
      const [p, n] = [g.attributes.position, g.attributes.normal];
      for (let i = 0; i < p.count; i++) {
        const r = Math.hypot(p.getX(i), p.getZ(i));
        expect(r).toBeGreaterThan(0.09);
        // The top face looks away from the body.
        if (r > 0.1175) expect(p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)).toBeGreaterThan(0);
      }
    }
  });

  it('sews all of one stuff into one mesh', () => {
    const on = new THREE.Group();
    const line = (t: number) => new THREE.Vector3(t, 0, 0);
    new Piece()
      .add(
        'soft',
        strap(line, () => new THREE.Vector3(0, 0, 1), 0.1, 0.01, 4, wear),
      )
      .add('soft', new THREE.BoxGeometry(), '#ff0000')
      .add('glow', new THREE.SphereGeometry(), '#ff0000', 2)
      .into(on, stuffs(null), 'test');
    expect(on.children.map((c) => c.userData.part)).toEqual(['test soft', 'test glow']);
    expect((on.children[1] as THREE.Mesh).geometry.attributes.color.getX(0)).toBe(2);
  });

  it('dyes a cloth in bands where it is told', () => {
    const g = sheet((u, v) => new THREE.Vector3(u, v, 0), [4, 20], {
      ...wear,
      folds: 0,
      dye: (_, v) => (v > 0.5 ? '#0000ff' : '#ff0000'),
    });
    const { color } = g.attributes;
    const [low, high] = [2 * 5 + 2, 18 * 5 + 2];
    expect(color.getX(low)).toBeGreaterThan(color.getZ(low));
    expect(color.getZ(high)).toBeGreaterThan(color.getX(high));
  });

  it('sews a patch just outside the cloth, not inside it', () => {
    const round = (u: number, v: number) => new THREE.Vector3(Math.sin(u), v, Math.cos(u));
    for (const at of [round, (u: number, v: number) => round(-u, v)]) {
      const on = new THREE.Group();
      const piece = new Piece();
      patch(piece, at, [0.4, 0.5], [0.4, 0.5], wear);
      piece.into(on, stuffs(null), 'patch');
      const cloth = on.children.find((c) => c.userData.part === 'patch weave') as THREE.Mesh;
      const p = cloth.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i), p.getZ(i))).toBeGreaterThan(1);
    }
  });
});
