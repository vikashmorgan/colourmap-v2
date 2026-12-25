import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FORCE, INNER_TURN, RINGS, RINGS_UP } from '@/lib/art/duel-arenas';
import { templeArena } from './arena-temple';

describe('the Ring Temple', () => {
  const view = templeArena();
  const hung = () => {
    const out: THREE.Object3D[] = [];
    view.stage.traverse((o) => {
      if (o.parent?.position.y === RINGS_UP && o.parent.children.length === 1) out.push(o);
    });
    return out;
  };

  it('hangs seven rings overhead that turn by the world’s clock and lie flat on the hour', () => {
    view.step(0, [], 7200);
    const flat = hung().map((o) => Math.abs(Math.sin(o.rotation.x)));
    expect(flat.filter((s) => s < 1e-6).length).toBeGreaterThanOrEqual(RINGS.length);
    view.step(0, [], 7200 + INNER_TURN / 4);
    const turned = hung().filter((o) => Math.abs(Math.sin(o.rotation.x)) > 0.01);
    expect(turned.length).toBe(RINGS.length);
  });

  it('drops a ring round the spot, low enough to catch, and draws it back up', () => {
    const at = (age: number) => {
      view.force([2, -3], age);
      const found: THREE.Vector3[] = [];
      view.stage.traverse((o) => {
        if (o.rotation.order === 'XYZ' && o.position.x === 2 && o.position.z === -3)
          found.push(o.position.clone());
      });
      return found;
    };
    const landed = at(FORCE.temple.wind + 0.1);
    expect(landed.some((p) => Math.abs(p.y - 0.95) < 0.01)).toBe(true);
    at(-1);
    let resting = false;
    view.stage.traverse((o) => {
      if (o.position.x === 0 && o.position.y === RINGS_UP) resting = true;
    });
    expect(resting).toBe(true);
  });
});
