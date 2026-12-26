import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BLAST } from '@/lib/art/far-blast';
import { FarBlast } from './far-blast';

const EYE = new THREE.Vector3(0, 10, 0);
const AT = new THREE.Vector3(0, 0, 3000);
const part = (b: FarBlast, name: string) => b.group.getObjectByName(name);

describe('the far explosion as drawn', () => {
  it('shows nothing and throws no light until it goes off', () => {
    const b = new FarBlast();
    b.update(1, EYE);
    expect(b.age).toBeNull();
    expect(part(b, 'head')?.parent?.visible).toBe(false);
    expect(b.light.intensity).toBe(0);
    // Its light is there from the start, so nothing is built anew when it goes off.
    expect(b.light.parent).toBe(b.group);
    b.dispose();
  });

  it('stands where it went off, lights you from there, and goes', () => {
    const b = new FarBlast();
    b.go(AT, 1200);
    b.update(0.4, EYE);
    const cloud = part(b, 'head')?.parent as THREE.Object3D;
    expect(cloud.visible).toBe(true);
    expect(cloud.position.toArray()).toEqual([0, 0, 3000]);
    expect(cloud.scale.y).toBe(1200);
    const flash = b.light.intensity;
    expect(flash).toBeGreaterThan(3);
    expect(b.light.position.z).toBeGreaterThan(90);
    expect(b.light.target.position.toArray()).toEqual(EYE.toArray());
    b.update(10, EYE);
    expect(b.light.intensity).toBeLessThan(flash / 4);
    b.update(BLAST.over, EYE);
    expect(cloud.visible).toBe(false);
    expect(b.light.intensity).toBe(0);
    b.dispose();
  });

  it('is a stemmed cloud over ground, and a ball in space', () => {
    const [mars, space] = [new FarBlast(), new FarBlast(false)];
    for (const name of ['head', 'stem', 'skirt']) {
      expect(part(mars, name)).toBeDefined();
      expect(part(space, name)).toBeUndefined();
    }
    expect(part(space, 'ball')).toBeDefined();
    space.go(AT, 1000);
    space.update(5, EYE);
    expect(part(space, 'ring')?.scale.x).toBeGreaterThan(0.5);
    mars.dispose();
    space.dispose();
  });
});
