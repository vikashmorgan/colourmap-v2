import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { ARC, Bubble, shotMesh, showRing, Tunnels, warningRing } from './delta-fx';

describe('Bubble', () => {
  it('shows a line over the head, then goes after 1.8 s', () => {
    const b = new Bubble();
    expect(b.sprite.visible).toBe(false);
    b.say('Je suis le craaaaabe !!');
    expect(b.text).toBe('Je suis le craaaaabe !!');
    expect(b.sprite.visible).toBe(true);
    b.update(0.5, new THREE.Vector3(1, 2, 3));
    expect(b.sprite.position.y).toBeCloseTo(2.55);
    b.update(1.5, new THREE.Vector3());
    expect(b.sprite.visible).toBe(false);
    b.dispose();
  });
});

describe('warning ring', () => {
  it('sits hidden on the sand, then fills in where it is shown', () => {
    const r = warningRing();
    expect(r.visible).toBe(false);
    showRing(r, 2, -3, 4, 0.5);
    expect(r.visible).toBe(true);
    expect(r.position.x).toBe(2);
    expect(r.position.z).toBe(-3);
    expect(r.scale.x).toBe(4);
    expect(r.getObjectByName('fill')?.scale.x).toBe(0.5);
  });
});

describe('Tunnels', () => {
  it('runs rings out to the target and clears them after', () => {
    const t = new Tunnels();
    t.shoot(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 7));
    expect(t.count).toBe(1);
    expect(t.group.children.length).toBeGreaterThan(4);
    t.update(0.5);
    expect(t.count).toBe(1);
    t.update(1);
    expect(t.count).toBe(0);
    expect(t.group.children).toHaveLength(0);
  });
});

describe('shotMesh', () => {
  it.each(['ink', 'gold', 'beer', 'potion', 'dart'] as const)('draws a %s shot', (kind) => {
    const m = shotMesh(kind);
    const box = new THREE.Box3().setFromObject(m);
    expect(box.isEmpty()).toBe(false);
  });

  it('lobs beer and potions in an arc', () => {
    expect(ARC.beer).toBeGreaterThan(0);
    expect(ARC.potion).toBeGreaterThan(0);
    expect(ARC.dart).toBeUndefined();
  });
});
