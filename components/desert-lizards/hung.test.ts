import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import type { DesertLizard } from '@/lib/art/desert-lizards';
import { buildDesertLizard, type DesertLizardView } from './crew';

const all: DesertLizardView[] = [];
const lizard = (who: DesertLizard) => {
  const v = buildDesertLizard(who, null, false);
  all.push(v);
  return v;
};
afterAll(() => {
  for (const v of all) v.dispose();
});
const woven = (v: DesertLizardView) => {
  let m: THREE.SkinnedMesh | null = null;
  v.group.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh && o.geometry.attributes.aNet) m = o;
  });
  return m as unknown as THREE.SkinnedMesh;
};
/** The picture its shader reads. */
const picture = (v: DesertLizardView) => {
  const s = {
    uniforms: {} as Record<string, { value: THREE.DataTexture }>,
    vertexShader: '#include <common>\n#include <skinning_vertex>',
    fragmentShader: '',
  };
  const shade = woven(v).customDepthMaterial as THREE.Material;
  shade.onBeforeCompile(s as never, null as never);
  expect(s.vertexShader).toContain('netAt(0)');
  return s.uniforms.uNet.value;
};
/** How far the cloth hangs back from its bones, all in all (m). */
const back = (v: DesertLizardView) => {
  const d = picture(v).image.data as Float32Array;
  let far = 0;
  for (let i = 0; i < d.length; i += 8) far += d[i + 2];
  return far / (d.length / 8);
};
const go = (v: DesertLizardView, seconds: number, speed: number, walk = 0) => {
  for (let t = 0; t < seconds; t += 1 / 30) {
    v.group.position.z += speed / 30;
    v.update(t, walk);
  }
};

describe('what hangs on a desert lizard', () => {
  it('has a place on its net for every loose corner, and none for what is wound tight', () => {
    const v = lizard('shawl');
    const { image } = picture(v);
    const on = woven(v).geometry.attributes.aNet;
    let tight = 0;
    for (let i = 0; i < on.count; i++) {
      if (on.getZ(i) < 0) {
        tight++;
        continue;
      }
      expect(on.getX(i) * 2 + 1).toBeLessThan(image.width);
      expect(on.getY(i) + on.getZ(i)).toBeLessThan(image.height);
    }
    expect(tight).toBeGreaterThan(100);
  });

  it('streams back when he really runs, and not when he runs on the spot', () => {
    const [spot, road] = [0, 4.5].map((speed) => {
      const v = lizard('cape');
      go(v, 1.5, speed, 1);
      return back(v);
    });
    expect(road).toBeLessThan(spot - 0.02);
  });

  it('is laid on him anew when he is suddenly somewhere else', () => {
    const v = lizard('scarf');
    go(v, 1, 0);
    v.group.position.x += 40;
    v.update(1.05);
    const d = picture(v).image.data as Float32Array;
    expect(d.every((n) => Math.abs(n) <= 1.0001)).toBe(true);
  });

  it('is not there on the bare one', () => {
    expect(woven(lizard('bare'))).toBeNull();
  });
});
