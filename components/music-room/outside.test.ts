import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Jam } from '@/lib/art/alien-jam';
import { DOOR, SHELL } from '@/lib/art/music-room';
import { Shine } from './light';
import { Outside } from './outside';

describe('the way into the music room', () => {
  it('has the sand, the dome and the sky only while you are out there, and always the curtain', () => {
    const o = new Outside(new Shine(), true);
    const seen = () => o.group.children.filter((c) => c.visible).length;
    const all = o.group.children.length;
    o.update(new Jam(1), [0, 25], 30, 0.1);
    expect(seen()).toBe(all);
    o.update(new Jam(1), [0, 5], 8, 0.1);
    expect(seen()).toBe(2);
  });
  it('hangs the curtain in the door of the dome', () => {
    const o = new Outside(new Shine(), true);
    const curtain = o.group.children.at(-1) as THREE.Mesh;
    const { min, max } = new THREE.Box3().setFromObject(curtain);
    expect(max.y).toBeGreaterThanOrEqual(DOOR.high);
    expect(max.x).toBeGreaterThanOrEqual(DOOR.half);
    expect(min.z).toBeLessThan(SHELL.r);
  });
});
