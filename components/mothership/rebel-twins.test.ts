import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildTwin, TWIN_MANNERS } from './rebel-twins';

const look = (who: 'dusk' | 'dawn') => {
  const v = buildTwin(who, null, false);
  v.update(1, 0);
  let shapes = 0;
  let copper = false;
  v.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    shapes++;
    for (const m of [o.material].flat())
      if (m instanceof THREE.MeshPhysicalMaterial && m.color.getHexString() === 'c4683a')
        copper = true;
  });
  const size = new THREE.Box3().setFromObject(v.group).getSize(new THREE.Vector3());
  v.dispose();
  return { shapes, copper, size };
};

describe('the Twins', () => {
  it('are the same in all but the glass of the eye: black on Dusk, copper on Dawn', () => {
    const [dusk, dawn] = [look('dusk'), look('dawn')];
    expect(dusk.shapes).toBe(dawn.shapes);
    expect(dusk.size.y).toBeCloseTo(dawn.size.y, 5);
    expect([dusk.copper, dawn.copper]).toEqual([false, true]);
  });

  it('never move in the same moment', () => {
    expect(TWIN_MANNERS.dusk.late).not.toBe(TWIN_MANNERS.dawn.late);
  });
});
