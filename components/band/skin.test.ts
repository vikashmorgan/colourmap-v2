import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { M } from '@/components/mafia/skin';
import { B } from './skin';

describe("the band's cloth", () => {
  it('gives each new cloth a paint of its own, beyond those of the mafia', () => {
    const own = [B.ivory, B.velvet, B.satin, B.flowers].map((c) => c.paint);
    expect(new Set(own).size).toBe(4);
    const old = Math.max(...Object.values(M).map((c) => c.paint));
    for (const paint of own) expect(paint).toBeGreaterThan(old);
  });

  it('has colours that can be read', () => {
    for (const c of Object.values(B)) expect(new THREE.Color(c.colour).getStyle()).toMatch(/^rgb/);
  });
});
