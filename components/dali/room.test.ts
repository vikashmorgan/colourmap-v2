import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRoom } from './room';

describe('the throne room', () => {
  const room = buildRoom(null, false);

  it('has still water for a floor', () => {
    expect(room.floor.position.y).toBe(0);
    expect(room.floor.name).toBe('water');
    expect((room.floor.material as THREE.ShaderMaterial).uniforms.tDiffuse.value).toBeTruthy();
  });

  it('is lit in pink and amber: no blue neon', () => {
    const colours: THREE.Color[] = [];
    room.group.traverse((o) => {
      const m = o instanceof THREE.Mesh && o.material;
      if (m instanceof THREE.ShaderMaterial && m.uniforms.uColour)
        colours.push(m.uniforms.uColour.value);
    });
    expect(colours.length).toBeGreaterThan(5);
    for (const c of colours) expect(c.r).toBeGreaterThan(2 * c.b);
  });

  it('floats its eggs up and down, and lets time pass in the water', () => {
    const eggs = room.group.children.filter(
      (o) => o instanceof THREE.Mesh && o.geometry instanceof THREE.LatheGeometry,
    );
    expect(eggs).toHaveLength(6);
    room.update(0);
    const at = eggs.map((e) => e.position.y);
    room.update(2.5);
    expect(eggs.every((e, i) => e.position.y !== at[i])).toBe(true);
    for (const e of eggs) expect(e.position.y).toBeGreaterThan(1);
    expect((room.floor.material as THREE.ShaderMaterial).uniforms.uTime.value).toBe(2.5);
    room.dispose();
  });
});
