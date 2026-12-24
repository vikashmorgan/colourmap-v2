import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { carrier, cruiser, dreadnought } from './capital-ships';
import { HULL, hullSkin } from './hull-skin';
import { controlTower, turretGun } from './mission-props';
import { FINISHES, mothership, portal } from './props';

const warm = (c: THREE.Color) => c.r > c.g && c.g > c.b && c.r > c.b * 1.35;

describe('the copper hulls', () => {
  it('come in warm metals only, from pale sand to deep umber', () => {
    for (const hex of Object.values(HULL)) expect(warm(new THREE.Color(hex))).toBe(true);
    for (const f of Object.values(FINISHES)) {
      expect(warm(new THREE.Color(f.ember))).toBe(true);
      // The pirates' copper is always the darker one.
      const light = (hex: number) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).l;
      expect(light(f.raider)).toBeLessThan(light(f.ember));
    }
  });

  it('lay plates of the asked size, one program for each size', () => {
    const [a, b, c] = [
      hullSkin(HULL.sand, { plate: 20 }),
      hullSkin(HULL.rust, { plate: 20 }),
      hullSkin(HULL.rust, { plate: 5 }),
    ];
    expect(a.customProgramCacheKey()).toBe(b.customProgramCacheKey());
    expect(a.customProgramCacheKey()).not.toBe(c.customProgramCacheKey());
    const shader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>',
    };
    c.onBeforeCompile(shader as never, undefined as never);
    expect(shader.fragmentShader).toContain('vec2(5.00, 5.00 * 1.9)');
    expect(shader.vertexShader).toContain('hOwn = position');
  });

  it('polish into a warm sand chrome, never a grey mirror', () => {
    const plain = hullSkin(HULL.sand);
    const chrome = hullSkin(HULL.sand, { chrome: 1 });
    expect(chrome.customProgramCacheKey()).not.toBe(plain.customProgramCacheKey());
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <color_fragment>' };
    chrome.onBeforeCompile(shader as never, undefined as never);
    const [r, g, b] = (
      shader.fragmentShader.match(/vec3\(1\.0\), vec3\(([^)]+)\), 1\.00/)?.[1] ?? ''
    )
      .split(',')
      .map(Number);
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
  });

  it('dress every big ship, so no grey metal is left on any of them', () => {
    const ships = [
      ...(['ring', 'orbit', 'wing', 'ark', 'halo'] as const).map((id) => carrier(id, null).group),
      dreadnought(null).group,
      cruiser(null).group,
      mothership('ember', null),
      mothership('raider', null),
      controlTower(null),
      turretGun(null),
      portal('hex'),
    ];
    for (const g of ships) {
      let hulls = 0;
      g.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshStandardMaterial))
          return;
        if (o.material.userData.hull) hulls++;
        const c = o.material.color;
        const grey = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 0.02;
        // (Near-black gaps and the cream of skull and emblem are not metal plates.)
        if (c.r > 0.03 && c.r < 0.7) expect(grey, c.getHexString()).toBe(false);
      });
      expect(hulls).toBeGreaterThan(0);
    }
  });
});
