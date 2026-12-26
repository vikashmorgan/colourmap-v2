import { expect, it } from 'vitest';
import { Plume, SMOKE, STEAM, THREAD } from './plume';

it('rises by itself, and is not drawn when there is none', () => {
  for (const look of [SMOKE, STEAM, THREAD]) {
    const p = new Plume(look);
    expect(p.mesh.geometry.instanceCount).toBe(look.puffs);
    p.update(3, 0.5);
    expect(p.mesh.visible).toBe(true);
    expect(p.mesh.material.uniforms.uOn.value).toBe(0.5);
    p.update(4, 0);
    expect(p.mesh.visible).toBe(false);
    p.dispose();
  }
});

it("names nothing the air already names, or the card's shader would not compile", () => {
  const p = new Plume(SMOKE);
  const code = p.mesh.material.fragmentShader;
  const names = [...code.matchAll(/uniform\s+\w+\s+(\w+)\s*;/g)].map((m) => m[1]);
  expect(names).toContain('uSun');
  expect(names).toEqual([...new Set(names)]);
  p.dispose();
});
