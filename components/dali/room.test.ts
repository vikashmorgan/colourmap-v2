import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GLOW_ROUND } from './neon';
import { buildRoom } from './room';

describe('the throne room', () => {
  const room = buildRoom(null, false);

  it('has still water for a floor', () => {
    expect(room.floor.position.y).toBe(0);
    expect(room.floor.name).toBe('water');
    expect((room.floor.material as THREE.ShaderMaterial).uniforms.tDiffuse.value).toBeTruthy();
  });

  it('is lit in one colour at a time, pink to yellow: no blue neon', () => {
    const lights = new Set<{ value: THREE.Color }>();
    room.group.traverse((o) => {
      const m = o instanceof THREE.Mesh && o.material;
      if (m instanceof THREE.ShaderMaterial && m.uniforms.uGlow) lights.add(m.uniforms.uGlow);
    });
    expect(lights.size).toBe(1);
    const [light] = lights;
    const seen = new Set<string>();
    for (let t = 0; t < GLOW_ROUND; t += 4) {
      room.update(t);
      expect(light.value.r).toBeGreaterThan(2 * light.value.b);
      seen.add(light.value.getHexString());
    }
    expect(seen.size).toBeGreaterThan(4);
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
