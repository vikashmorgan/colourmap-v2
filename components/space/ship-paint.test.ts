import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HULL_MATERIAL } from '@/components/drive/vehicles';
import { EMBER_KINDS } from '@/lib/art/space';
import { SHIP_COLOURS, type ShipLook, shipColour } from '@/lib/art/space-paint';
import { buildFighter } from './fighters';
import { shipHull } from './ship-paint';

const panels = (look?: ShipLook, kind: (typeof EMBER_KINDS)[number] = 'manta') => {
  const out: { mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial }[] = [];
  buildFighter(kind, null, undefined, 0, look).group.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material.name === HULL_MATERIAL)
      out.push({ mesh: o, mat: o.material });
  });
  return out;
};

describe('your ship’s paint', () => {
  it('paints every hull panel and wing of every ship in the chosen colour', () => {
    const want = new THREE.Color(shipColour('sage').hex).getHex();
    for (const kind of EMBER_KINDS) {
      const all = panels({ colour: 'sage', wear: 'clean' }, kind);
      expect(all.length).toBeGreaterThan(0);
      for (const { mat } of all) expect(mat.color.getHex()).toBe(want);
    }
  });

  it('keeps chrome a mirror and makes the other colours satin paint', () => {
    expect(shipHull('chrome').roughness).toBeLessThan(0.1);
    for (const c of SHIP_COLOURS.slice(1)) {
      expect(shipHull(c.id).colour).toBe(c.hex);
      expect(shipHull(c.id).roughness).toBeGreaterThan(0.2);
    }
  });

  it('leaves a ship clean unless worn is chosen', () => {
    for (const look of [undefined, { colour: 'sand', wear: 'clean' } as const])
      for (const { mesh, mat } of panels(look)) {
        expect(mat.userData.worn).toBeUndefined();
        expect(mesh.geometry.getAttribute('wearAt')).toBeUndefined();
      }
  });

  it('wears down every hull panel of every ship, by where it sits on the ship', () => {
    for (const kind of EMBER_KINDS)
      for (const { mesh, mat } of panels({ colour: 'sand', wear: 'worn' }, kind)) {
        expect(mat.userData.worn).toBe(true);
        expect(mat.clearcoat).toBe(0);
        const at = mesh.geometry.getAttribute('wearAt');
        expect(at.count).toBe(mesh.geometry.getAttribute('position').count);
        expect(Number.isFinite(at.getX(0))).toBe(true);
      }
  });

  it('finds every place it writes into in the real material shader', () => {
    for (const colour of ['chrome', 'sand'] as const) {
      const { mat } = panels({ colour, wear: 'worn' })[0];
      const lib = THREE.ShaderLib.physical;
      const s = {
        uniforms: {} as Record<string, THREE.IUniform>,
        vertexShader: lib.vertexShader,
        fragmentShader: lib.fragmentShader,
      };
      mat.onBeforeCompile(s as never, null as never);
      expect(s.vertexShader).toContain('vWearAt = wearAt;');
      for (const part of [
        'float wearNoise(',
        'vec3 wearPaint',
        'roughnessFactor = mix(',
        'metalnessFactor = mix(',
      ])
        expect(s.fragmentShader).toContain(part);
      expect(s.uniforms.uWearSpan.value.y).toBeGreaterThan(s.uniforms.uWearSpan.value.x);
    }
  });
});
