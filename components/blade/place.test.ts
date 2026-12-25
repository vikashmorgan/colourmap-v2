import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ballPlace } from './place';

describe('the pirates’ ball room as a place to fight', () => {
  it('keeps everything standing round the floor low enough to look over', () => {
    const p = ballPlace();
    const top = p.rim?.top ?? 0;
    let low = 0;
    p.group.updateMatrixWorld(true);
    p.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !(o.geometry instanceof THREE.TorusGeometry)) return;
      if (o.geometry.parameters.radius !== 16) return;
      const box = new THREE.Box3().setFromObject(o);
      expect(box.max.y).toBeLessThanOrEqual(top + 0.05);
      low++;
    });
    expect(low).toBe(6);
  });

  it('wakes its sphere and lifts the dust when it is called, then rests', () => {
    const p = ballPlace();
    const motes = () => {
      let most = 0;
      p.group.traverse((o) => {
        if (o instanceof THREE.Points)
          most = Math.max(most, (o.material as THREE.PointsMaterial).opacity);
      });
      return most;
    };
    p.force([0, 0], -1, [0, 0]);
    p.step(0, 1 / 60, []);
    const rest = motes();
    for (let t = 0; t < 1; t += 1 / 60) {
      p.force([0, 0], t, [0, 0]);
      p.step(t, 1 / 60, []);
    }
    expect(motes()).toBeGreaterThan(rest);
    expect(p.power.name).toBe('Weightless');
  });
});
