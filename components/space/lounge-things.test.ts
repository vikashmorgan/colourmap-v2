import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARCH } from '@/lib/art/lounge';
import {
  arch,
  bolster,
  column,
  cushion,
  horseshoe,
  Pile,
  PORT,
  pouf,
  rod,
  teaTable,
  waterPipe,
} from './lounge-things';

const boxOf = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox as THREE.Box3;
};
const made = (build: (p: Pile) => void) => {
  const p = new Pile();
  build(p);
  return p.finish();
};

describe('a pile of things', () => {
  it('is one mesh, each thing where it was put', () => {
    const m = made((p) =>
      p.at(5, 0, 0, Math.PI / 2, () => {
        p.add(new THREE.BoxGeometry(1, 1, 1), '#ffffff', 'wood', [0, 0.5, 2]);
        p.add(new THREE.BoxGeometry(1, 1, 1), '#ff0000', 'brass', [0, 0.5, -2]);
      }),
    );
    const b = boxOf(m.geometry);
    expect(b.min.x).toBeCloseTo(2.5);
    expect(b.max.x).toBeCloseTo(7.5);
    expect(b.max.z).toBeCloseTo(0.5);
    // Two kinds of stuff in one drawing.
    const look = m.geometry.attributes.aLook;
    expect(new Set(Array.from({ length: look.count }, (_, i) => look.getX(i))).size).toBe(2);
  });
});

describe('soft things', () => {
  it('lie on the floor, as big as asked, full in the middle', () => {
    for (const hard of [false, true]) {
      const g = cushion(2, 0.5, 4, hard);
      const b = boxOf(g);
      expect(b.min.y).toBeGreaterThanOrEqual(-0.03);
      expect(b.max.y).toBeGreaterThan(0.45);
      expect(b.max.x - b.min.x).toBeCloseTo(2, 1);
      expect(b.max.z - b.min.z).toBeCloseTo(4, 1);
    }
  });

  it('a bolster lies along z and a pouf sits upright', () => {
    const lying = boxOf(made((p) => bolster(p, 0.25, 1.5, '#fff', [0, 0, 0])).geometry);
    expect(lying.max.z - lying.min.z).toBeGreaterThan(1.4);
    expect(lying.min.y).toBeCloseTo(0, 1);
    const seat = boxOf(made((p) => pouf(p, 0.6, 0.5, '#fff', [1, 0, 0])).geometry);
    expect(seat.max.y).toBeCloseTo(0.51, 1);
    expect((seat.max.x + seat.min.x) / 2).toBeCloseTo(1, 1);
  });
});

describe('hard things', () => {
  it('a horseshoe is wider above than at its feet', () => {
    const line = horseshoe(1.85, 2.75, 1.5);
    expect(line[0]).toEqual([1.5, 0]);
    expect(Math.max(...line.map(([z]) => z))).toBeCloseTo(1.85, 1);
    expect(Math.max(...line.map(([, y]) => y))).toBeCloseTo(4.6, 1);
  });

  it('an arch leaves its hole open, where the light’s plan has it', () => {
    const m = made((p) => arch(p, 5.6, '#fff', ['#aaa', '#555']));
    const at = m.geometry.attributes.position;
    for (let i = 0; i < at.count; i++)
      if (at.getY(i) > 0.1 && at.getY(i) < ARCH.mid - 1.2)
        expect(Math.abs(at.getZ(i))).toBeGreaterThan(ARCH.leg - 0.1);
    expect(boxOf(m.geometry).max.y).toBeCloseTo(ARCH.top);
  });

  it('columns, a table and a rod are as high as asked', () => {
    expect(boxOf(made((p) => column(p, 0.4, 5, '#fff', '#aaa', [0, 0, 0])).geometry).max.y).toBe(5);
    expect(boxOf(made((p) => teaTable(p, 1.1, 0.9, [0, 0, 0])).geometry).max.y).toBeGreaterThan(
      0.9,
    );
    const r = boxOf(rod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 3, 0), 0.1));
    expect(r.max.y).toBeCloseTo(3);
  });

  it('the water pipe’s hose goes in where its stem is', () => {
    const b = boxOf(made((p) => waterPipe(p, [0, 0, 0])).geometry);
    expect(b.max.y).toBeGreaterThan(PORT);
    expect(b.min.y).toBeGreaterThanOrEqual(0);
  });
});
