import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FolkName } from './folk';
import {
  FOLK_FILE,
  FOLK_POSES,
  type FolkShape,
  folkShape,
  LEVELS,
  loadFolk,
  MOVE,
  packFolk,
  readFolk,
} from './folk-pack';

const raw = readFileSync(`public${FOLK_FILE}`);
const bytes = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer;
const shapes = readFolk(bytes);
const names = Object.keys(FOLK_POSES) as FolkName[];

afterEach(() => vi.unstubAllGlobals());

describe('the file of the canyon people', () => {
  it('stays small', () => {
    expect(raw.length).toBeLessThan(2.2e6);
  });

  it.each(names)('has %s whole in every pose, on both feet, lighter from afar', (name) => {
    for (const { mood } of FOLK_POSES[name]) {
      const [near, far] = LEVELS.map((level) => folkShape(shapes, name, mood, level));
      expect(far.index?.count).toBeLessThan((near.index?.count ?? 0) / 3);
      for (const g of [near, far]) {
        const box = new THREE.Box3().setFromBufferAttribute(
          g.attributes.position as THREE.BufferAttribute,
        );
        expect(Math.abs(box.min.y)).toBeLessThan(0.1);
        expect(box.max.y).toBeGreaterThan(2.2);
        expect(box.max.y).toBeLessThan(3.4);
        const { count } = g.attributes.position;
        for (const i of g.index?.array ?? []) if (i >= count) throw new Error(`no point ${i}`);
      }
    }
  });

  it('gives all of them a bar of light, a head that turns and two legs', () => {
    for (const name of names) {
      const how = folkShape(shapes, name, FOLK_POSES[name][0].mood, 'far').attributes.aHow;
      const moves = new Set<number>();
      let lit = 0;
      for (let i = 0; i < how.count; i++) {
        moves.add(how.getY(i));
        if (how.getX(i) > 1.9) lit++;
      }
      expect(lit).toBeGreaterThan(3);
      for (const m of [MOVE.head, MOVE.left, MOVE.right]) expect(moves).toContain(m);
    }
  });

  it('reads back what was written', () => {
    const one: FolkShape = {
      key: 'a b near',
      position: new Float32Array([0, 1, 2, -1, 0.5, 0, 3, 3, 3]),
      normal: new Float32Array([0, 1, 0, 1, 0, 0, 0, 0, -1]),
      colour: new Float32Array([0, 0.25, 1, 0.01, 0.02, 0.03, 0.5, 0.5, 0.5]),
      shine: new Float32Array([0, 1, 2]),
      move: new Uint8Array([0, 3, 5]),
      index: new Uint16Array([0, 1, 2]),
    };
    const back = readFolk(packFolk([one, { ...one, key: 'c d far' }])).get('c d far');
    expect([...(back?.move ?? [])]).toEqual([0, 3, 5]);
    expect([...(back?.index ?? [])]).toEqual([0, 1, 2]);
    for (const k of ['position', 'normal', 'colour', 'shine'] as const)
      one[k].forEach((x, i) => {
        expect(back?.[k][i]).toBeCloseTo(x, 1);
      });
  });

  it('says so when somebody is not in it', () => {
    expect(() => folkShape(new Map(), 'watch', 'guard', 'near')).toThrow('watch body near');
  });

  it('is asked for again after it failed to come', async () => {
    const get = vi.fn().mockResolvedValueOnce({ ok: false, status: 503 });
    get.mockResolvedValue({ ok: true, arrayBuffer: async () => bytes });
    vi.stubGlobal('fetch', get);
    await expect(loadFolk()).rejects.toThrow('503');
    expect((await loadFolk()).size).toBe(shapes.size);
    await loadFolk();
    expect(get).toHaveBeenCalledTimes(2);
  });
});
