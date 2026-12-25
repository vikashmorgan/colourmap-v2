import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DESERT_DOOR } from '@/lib/art/jungle-land';
import { MARS_GROUND } from '@/lib/art/space';
import { MIST_GLSL, SHADE_GLSL } from './jungle-air';
import { desertDoor, JUNGLE_SOLIDS, overDesert } from './jungle-side';

describe('the other side of Mars, as the game loads it', () => {
  it('brings what there is to hit, on the ground of Mars', () => {
    expect(JUNGLE_SOLIDS.length).toBeGreaterThan(100);
    for (const s of JUNGLE_SOLIDS)
      if (s.kind === 'column') expect(s.y1).toBeGreaterThan(MARS_GROUND);
  });

  it('stands the door in the desert, in the desert air', () => {
    const d = desertDoor();
    expect(d.group.position.toArray()).toEqual([DESERT_DOOR.x, MARS_GROUND, DESERT_DOOR.z]);
    d.update(3);
    let glass = 0;
    d.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      if (m instanceof THREE.MeshStandardMaterial) expect(m.userData.air).toBe(true);
      if (m instanceof THREE.ShaderMaterial) {
        expect(m.fragmentShader).not.toContain(MIST_GLSL);
        if (m.fragmentShader.includes('marsAir(')) glass++;
      }
    });
    expect(glass).toBeGreaterThan(0);
  });

  it('answers the jungle glass with the desert air', () => {
    const m = new THREE.ShaderMaterial({
      fragmentShader: `${MIST_GLSL}${SHADE_GLSL}void main(){}`,
    });
    overDesert(m);
    expect(m.fragmentShader).toContain('vec3 jungleAir(vec3 c, vec3 p){ return marsAir(c, p); }');
    expect(m.fragmentShader).not.toContain(SHADE_GLSL);
    expect(m.uniforms.uStorm).toBeDefined();
  });
});
