import type * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { EGG_TIME, FINDS, newEggs } from '@/lib/art/dali-eggs';
import { buildFinds, riseOf, shownOf } from './finds';

const view = buildFinds(null);
afterAll(() => view.dispose());
const shown = () => view.group.children.filter((o) => o.visible);

describe('what comes out of an egg', () => {
  it('rises, stays a while, and is gone', () => {
    expect(riseOf(0)).toEqual({ up: 0, size: 0 });
    expect(riseOf(4)).toEqual({ up: 1, size: 1 });
    expect(riseOf(EGG_TIME.gone).size).toBe(0);
  });

  it('shows each find over its open shell, and nothing over a whole one', () => {
    for (const find of FINDS) {
      const eggs = newEggs();
      view.update(0, eggs, () => 0);
      expect(shown()).toHaveLength(0);
      Object.assign(eggs.sand[0], { state: 'open', since: 4, find });
      view.update(0, eggs, () => 0);
      // An egg or a moon that stays up is drawn with the sky's own.
      const id = shownOf(find);
      expect(shown()).toHaveLength(id ? 1 : 0);
      if (id && id !== 'butterflies') expect(shown()[0].position.y).toBeGreaterThan(3);
      Object.assign(eggs.sand[0], { since: EGG_TIME.gone + 1 });
      view.update(0, eggs, () => 0);
      expect(shown()).toHaveLength(id === 'butterflies' ? 1 : 0);
    }
  });

  it('sends the butterflies on their way as time passes', () => {
    const eggs = newEggs();
    Object.assign(eggs.sand[0], {
      state: 'open',
      since: 2.5,
      find: { kind: 'mystery', id: 'butterflies' },
    });
    view.update(0, eggs, () => 0);
    const swarm = shown()[0] as THREE.InstancedMesh;
    expect(swarm.count).toBeGreaterThan(20);
    expect((swarm.material as THREE.ShaderMaterial).uniforms.uAge.value).toBe(2.5);
  });
});
