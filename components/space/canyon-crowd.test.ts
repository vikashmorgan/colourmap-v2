import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Mood, WATCHERS } from '@/lib/art/space-canyon-land';
import { CAMPERS } from '@/lib/art/space-canyon-sights';
import { REGULARS } from '@/lib/art/space-canyon-start';
import { TOWNSFOLK } from '@/lib/art/space-canyon-town';
import { crowd, figure, TALL } from './canyon-crowd';

const MOODS: Mood[] = ['guard', 'cheer', 'lean', 'wave', 'walk'];

describe('the canyon pirates', () => {
  it.each(MOODS)('%s stands on its feet, about as tall as it should be', (mood) => {
    const box = new THREE.Box3().setFromBufferAttribute(
      figure(mood).attributes.position as THREE.BufferAttribute,
    );
    expect(box.min.y).toBeGreaterThan(-0.05);
    expect(box.min.y).toBeLessThan(0.1);
    expect(box.max.y).toBeGreaterThan(TALL * 0.9);
  });

  it('carry rifles, except those who wave with both hands or walk with a staff', () => {
    const armed = (mood: Mood) => {
      const is = figure(mood).attributes.aIs;
      for (let i = 0; i < is.count; i++) if (is.getY(i) === 4) return true;
      return false;
    };
    expect(MOODS.map(armed)).toEqual([true, true, true, false, false]);
  });

  it('has legs that swing only on those who walk', () => {
    const steps = (mood: Mood) => {
      const is = figure(mood).attributes.aIs;
      const legs = new Set<number>();
      for (let i = 0; i < is.count; i++) if (is.getZ(i) > 3.5) legs.add(is.getZ(i));
      return legs.size;
    };
    expect(MOODS.map(steps)).toEqual([0, 0, 0, 0, 2]);
  });

  it('are all there, each with their light, coat and head', () => {
    const g = crowd();
    let n = 0;
    for (const m of g.children as THREE.InstancedMesh[]) {
      n += m.count;
      for (const key of ['aLit', 'aWho', 'aCoat'])
        expect(m.geometry.attributes[key].count).toBe(m.count);
      const who = m.geometry.attributes.aWho;
      for (let i = 0; i < who.count; i++) expect([1, 2, 3]).toContain(who.getX(i));
    }
    expect(n).toBe(WATCHERS.length + TOWNSFOLK.length + REGULARS.length + CAMPERS.length);
    // Few drawings, so few are drawn at once.
    expect(g.children.length).toBeLessThan(33);
  });
});
