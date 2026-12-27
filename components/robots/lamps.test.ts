import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { robotHead } from './head';
import { LAMP_KINDS } from './lamps';
import { LAMP_HEADS } from './recipes';

const count = (g: THREE.Object3D) => {
  let [triangles, lit] = [0, 0];
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3;
    if (o.material instanceof THREE.MeshBasicMaterial || o.material instanceof THREE.ShaderMaterial)
      lit++;
  });
  return { triangles, lit };
};

describe('the lamp heads', () => {
  it.each(LAMP_KINDS)('%s is a whole head: it stands on the neck, taller than wide', (lamp) => {
    const made = robotHead({ lamp, neck: 'bellows', tone: 'yellow' }, null, false);
    const box = new THREE.Box3().setFromObject(made.group, true);
    const size = box.getSize(new THREE.Vector3());
    expect(box.min.y).toBeCloseTo(-0.206, 1);
    expect(box.max.y).toBeGreaterThan(0.1);
    expect(size.y).toBeGreaterThan(size.x * 1.5);
    expect(count(made.group).lit).toBeGreaterThan(0);
    made.dispose();
  });

  it('is out, with no light at all, for a robot without one', () => {
    for (const lamp of LAMP_KINDS) {
      const made = robotHead({ lamp, tone: 'pirate' }, null, false);
      expect(count(made.group).lit).toBe(0);
      made.dispose();
    }
  });

  it('are numbered on from the other heads, and light enough for a phone', () => {
    expect(LAMP_HEADS.map((h) => h.id)).toEqual([60, 61]);
    for (const h of LAMP_HEADS) {
      const made = robotHead(h, null, false);
      expect(count(made.group).triangles).toBeLessThan(28000);
      made.dispose();
    }
  });
});
