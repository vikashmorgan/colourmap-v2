import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { controlTower, coreGlow, lifeBar, setLife, turretGun } from './mission-props';

describe('the mission props', () => {
  it('builds a control tower with a bridge and a blinking lamp on its mast', () => {
    const t = controlTower(null);
    const box = new THREE.Box3().setFromObject(t);
    expect(box.max.y - box.min.y).toBeGreaterThan(20);
    let blink = 0;
    t.traverse((o) => {
      if (o.userData.blink) blink++;
    });
    expect(blink).toBe(1);
  });

  it('builds a turret with a head that can turn', () => {
    const t = turretGun(null);
    let head: THREE.Object3D | undefined;
    t.traverse((o) => {
      if (o.userData.head) head = o;
    });
    expect(head).toBeDefined();
    head?.lookAt(10, 0, 0);
  });

  it('builds the core with a halo', () => {
    const c = coreGlow();
    let halo = 0;
    c.traverse((o) => {
      if (o.userData.halo) halo++;
    });
    expect(halo).toBe(1);
  });

  it('empties a life bar from the right and reddens it', () => {
    const bar = lifeBar(20);
    const fill = bar.children.find((c) => c.userData.fill) as THREE.Mesh;
    setLife(bar, 1);
    expect(fill.scale.x).toBe(1);
    expect(fill.position.x).toBeCloseTo(0);
    const full = (fill.material as THREE.MeshBasicMaterial).color.r;
    setLife(bar, 0.25);
    expect(fill.scale.x).toBeCloseTo(0.25);
    expect(fill.position.x).toBeCloseTo(-7.5);
    expect((fill.material as THREE.MeshBasicMaterial).color.g).toBeLessThan(0.5);
    expect(full).toBeGreaterThan(0.9);
    setLife(bar, -1);
    expect(fill.scale.x).toBeGreaterThan(0);
  });
});
