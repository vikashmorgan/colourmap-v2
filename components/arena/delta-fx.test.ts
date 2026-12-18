import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { MOVES, type Move } from '@/lib/art/melee';
import {
  ARC,
  Bubble,
  COMIC,
  ComicPops,
  comicFor,
  shotMesh,
  showRing,
  Tunnels,
  warningRing,
} from './delta-fx';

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
  it.each([
    'ink',
    'gold',
    'beer',
    'potion',
    'dart',
    'spark',
  ] as const)('draws a %s shot', (kind) => {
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

describe("Ahmed's gold", () => {
  it('throws coins, then diamonds, rubies and emeralds in turn', () => {
    const colours = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const piece = shotMesh('gold').getObjectByName('spin') as THREE.Mesh;
      colours.add((piece.material as THREE.MeshStandardMaterial).color.getHexString());
    }
    expect(colours.size).toBeGreaterThanOrEqual(4);
  });
});

describe('comic pops', () => {
  it('has a word for the big specials, in capitals', () => {
    expect(comicFor('slam')).toBe('BOUM !');
    expect(comicFor('uppercut')).toBe('POW !');
    expect(comicFor('swoop')).toBe('BANG !');
    expect(comicFor(null)).toBeNull();
    for (const [move, word] of Object.entries(COMIC)) {
      expect(MOVES[move as Move]).toBeDefined();
      expect(word).toBe(word?.toUpperCase());
    }
  });

  it('pops in, floats up and goes after a second', () => {
    const c = new ComicPops();
    c.pop(0, 2, 0, 'POW !');
    expect(c.count).toBe(1);
    const sprite = c.group.children[0];
    c.update(0.12);
    const big = sprite.scale.x;
    c.update(0.3);
    expect(sprite.scale.x).toBeLessThan(big);
    expect(sprite.position.y).toBeGreaterThan(2);
    c.update(1);
    expect(c.count).toBe(0);
    expect(c.group.children).toHaveLength(0);
  });
});
