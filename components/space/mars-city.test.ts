import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  MARS_BUBBLES,
  MARS_COOLERS,
  MARS_DOMES,
  MARS_HALLS,
  MARS_TOWERS,
} from '@/lib/art/mars-city';
import { marsCity } from './mars-city';

describe('the Mars city view', () => {
  it('draws every hall, cooler, tower, dome and bubble of the plan on the floor', () => {
    const v = marsCity(-320);
    expect(v.group.position.y).toBe(-320);
    const count = (key: string) => {
      let n = 0;
      v.group.traverse((o) => {
        if (o.userData[key]) n++;
      });
      return n;
    };
    expect(count('hall')).toBe(MARS_HALLS.length);
    expect(count('cooler')).toBe(MARS_COOLERS.length);
    expect(count('tower')).toBe(MARS_TOWERS.length);
    expect(count('dome')).toBe(MARS_DOMES.length);
    expect(count('bubble')).toBe(MARS_BUBBLES.length);
    expect(count('tube')).toBeGreaterThan(MARS_DOMES.length);
    expect(count('arch')).toBe(1);
    expect(count('bridge')).toBeGreaterThan(2);
  });

  it('lights the domes and bubbles from inside with glowing glass', () => {
    const v = marsCity(0);
    let glass = 0;
    v.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.userData.litGlass) {
        glass++;
        const m = o.material as THREE.MeshStandardMaterial;
        expect(m.transparent).toBe(true);
        expect(m.emissiveIntensity).toBeGreaterThan(0);
      }
    });
    expect(glass).toBe(MARS_DOMES.length + MARS_BUBBLES.length);
  });

  it('breathes steam up from the stacks and bobs the bubbles', () => {
    const v = marsCity(0);
    const steam: THREE.Sprite[] = [];
    const bubbles: THREE.Object3D[] = [];
    v.group.traverse((o) => {
      if (o.userData.steam) steam.push(o as THREE.Sprite);
      if (o.userData.bubble) bubbles.push(o);
    });
    expect(steam.length).toBeGreaterThan(MARS_COOLERS.length * 4);
    v.update(1);
    const y1 = steam[0].position.y;
    const b1 = bubbles[0].position.y;
    v.update(4);
    expect(steam[0].position.y).not.toBe(y1);
    expect(bubbles[0].position.y).not.toBe(b1);
  });
});
