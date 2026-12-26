import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { box, cut, join, mesh, paints } from './paint';

describe("the pirates' paints", () => {
  it('gives the same metal when asked twice, and bigger cells on a phone', () => {
    const p = paints(null, true);
    expect(p.metal('#aa8866', 1, 0.3)).toBe(p.metal('#aa8866', 1, 0.3));
    expect(p.metal('#aa8866', 1, 0.3)).not.toBe(p.metal('#aa8866', 1, 0.4));
    expect(p.glow('#ff8a2a', 2)).toBe(p.glow('#ff8a2a', 2));
    expect(p.plates()).toBe(p.plates());
    expect(p.cell(0.01)).toBe(0.01);
    const phone = paints(null, false);
    expect(phone.cell(0.01)).toBeGreaterThan(phone.cell(0.01, 1.5));
    expect(phone.cell(0.01, 1.5)).toBeCloseTo(0.015);
  });

  it('measures a round-edged box, and cuts a line no deeper than asked', () => {
    const b = box([0, 0, 0], [1, 1, 1], 0.2);
    expect(b(0, 0, 0)).toBeCloseTo(-1);
    expect(b(2, 0, 0)).toBeCloseTo(1);
    expect(cut(-0.01, -1, 0.05)).toBeGreaterThan(0);
    expect(cut(-0.1, -1, 0.05)).toBeLessThan(0);
    expect(cut(-0.01, 1, 0.05)).toBe(-0.01);
  });
});

describe('joining a body', () => {
  it('makes one piece of all that share a paint, each where it was', () => {
    const p = paints(null, true);
    const g = new THREE.Group();
    const arm = new THREE.Group();
    arm.position.x = 2;
    g.add(arm);
    const iron = p.metal('#444444', 1, 0.3);
    mesh(new THREE.BoxGeometry(1, 1, 1), iron, g);
    mesh(new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), iron, arm);
    mesh(new THREE.BoxGeometry(1, 1, 1), p.glow('#ff0000', 1), arm);
    join(g);
    expect(g.children).toHaveLength(2);
    const one = g.children[0] as THREE.Mesh;
    one.geometry.computeBoundingBox();
    expect(one.geometry.boundingBox?.max.x).toBeCloseTo(2.5);
    expect(one.geometry.boundingBox?.min.x).toBeCloseTo(-0.5);
    expect(one.geometry.attributes.uv).toBeUndefined();
  });

  it('leaves what moves alone and drops what is hidden', () => {
    const p = paints(null, true);
    const g = new THREE.Group();
    const head = new THREE.Group();
    head.userData.moving = true;
    const off = new THREE.Group();
    off.visible = false;
    g.add(head, off);
    const iron = p.metal('#444444', 1, 0.3);
    const face = mesh(new THREE.BoxGeometry(), iron, head);
    mesh(new THREE.BoxGeometry(), iron, off);
    join(g);
    expect(g.children).toEqual([head]);
    expect(head.children).toEqual([face]);
  });
});
