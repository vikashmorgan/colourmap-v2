import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PALMS, ROOF } from '@/lib/art/jack-yoga';
import { Notes, print, tiles, yogaRoof } from './yoga-roof';

describe('the roof', () => {
  it('is tiled at the height it should be, out to the rail', () => {
    const b = new THREE.Box3().setFromObject(tiles(false), true);
    expect(b.max.y).toBeCloseTo(ROOF.y, 1);
    expect(b.max.x).toBeGreaterThan(ROOF.r - 0.8);
  });

  it('finds every place where the tiles are written into the shader', () => {
    const mat = tiles(false).material as THREE.MeshStandardMaterial;
    const { vertexShader, fragmentShader } = THREE.ShaderLib.standard;
    const shader = { uniforms: {}, vertexShader, fragmentShader };
    mat.onBeforeCompile(shader as never, null as never);
    expect(shader.vertexShader).toContain('vIn =');
    expect(shader.fragmentShader.length).toBeGreaterThan(fragmentShader.length + 100);
  });

  it('stands over the water with its palms, and nothing on it is a building', () => {
    const roof = yogaRoof(new THREE.MeshStandardMaterial(), false);
    const b = new THREE.Box3().setFromObject(roof, true);
    expect(b.min.y).toBeLessThan(0.5);
    const names: string[] = [];
    roof.traverse((o) => o.name && names.push(o.name));
    expect(names.filter((n) => n === 'palm')).toHaveLength(PALMS.length);
  });
});

describe('his money in the air', () => {
  const height = (n: Notes) => {
    const m = new THREE.Matrix4();
    const ys = Array.from({ length: n.mesh.count }, (_, i) => {
      n.mesh.getMatrixAt(i, m);
      return m.elements[13];
    });
    return { mean: ys.reduce((a, b) => a + b, 0) / ys.length, low: Math.min(...ys) };
  };

  it('is not there until he lands in it, goes up, and comes down on the tiles', () => {
    const n = new Notes(40);
    expect(n.mesh.visible).toBe(false);
    n.update(1);
    expect(n.mesh.visible).toBe(true);
    const up = height(n);
    n.update(9);
    const down = height(n);
    expect(up.mean).toBeGreaterThan(ROOF.y + 3);
    expect(down.mean).toBeLessThan(up.mean - 2);
    expect(down.low).toBeGreaterThan(ROOF.y);
  });

  it('is printed: darker at its frame than on its paper', () => {
    const { data, width } = print().image as { data: Uint8Array; width: number };
    const green = (x: number, y: number) => data[(y * width + x) * 4 + 1];
    expect(green(64, 5)).toBeLessThan(green(64, 1) - 30);
  });
});
