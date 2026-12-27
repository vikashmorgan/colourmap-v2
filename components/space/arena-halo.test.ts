import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAMERA_ROOM, FORCE } from '@/lib/art/duel-arenas';
import { dune, haloArena } from './arena-halo';

/** The uniforms a material hands its shader. */
function given(m: THREE.Mesh) {
  const shader = {
    uniforms: {} as Record<string, THREE.IUniform>,
    vertexShader: '',
    fragmentShader: '',
  };
  (m.material as THREE.Material).onBeforeCompile(shader as never, null as never);
  return shader.uniforms;
}
const floorOf = (v: ReturnType<typeof haloArena>) => v.group.getObjectByName('floor') as THREE.Mesh;

describe('the red halo', () => {
  it('lies flat under the fight and the camera, and in dunes farther out', () => {
    for (let a = 0; a < 6; a++)
      expect(dune(Math.sin(a) * CAMERA_ROOM.r, Math.cos(a) * CAMERA_ROOM.r)).toBeCloseTo(0);
    const out = Array.from({ length: 80 }, (_, i) => dune(150, 100 + i * 4));
    expect(Math.max(...out) - Math.min(...out)).toBeGreaterThan(2);
  });

  it('is the only lamp, and Nightfall puts it out and lights it again', () => {
    const v = haloArena(true);
    let lamp: THREE.DirectionalLight | undefined;
    v.stage.traverse((o) => {
      if (o instanceof THREE.DirectionalLight) lamp = o;
    });
    const { uDark } = given(floorOf(v));
    const bright = lamp?.intensity ?? 0;
    // It stands low, over there where the halo is: shadows fall long, toward you.
    expect(lamp?.position.z).toBeLessThan(-(lamp?.position.y ?? 0) * 3);
    v.force([0, 0], FORCE.halo.wind + 1);
    expect(lamp?.intensity).toBeLessThan(bright / 10);
    expect(uDark.value).toBe(1);
    v.force([0, 0], -1);
    expect(lamp?.intensity).toBe(bright);
    expect(uDark.value).toBe(0);
    v.dispose();
  });

  it('gives everyone who stands a shadow, and takes it away when they go', () => {
    const v = haloArena(true);
    const who = given(floorOf(v)).uWho.value as THREE.Vector4[];
    const vel: [number, number] = [0, 0];
    v.feel?.(
      [
        { at: [1, 2], vel, up: 0.5, tall: 1.9 },
        { at: [3, 4], vel },
      ],
      [],
      1 / 60,
    );
    expect(who[0].toArray()).toEqual([1, 2, 0.5, 1.9]);
    expect(who[1].w).toBe(0);
    v.feel?.([], [], 1 / 60);
    expect(who.every((w) => w.w === 0)).toBe(true);
    v.dispose();
  });
});
