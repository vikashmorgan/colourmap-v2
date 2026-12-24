import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HULL_MATERIAL } from '@/components/drive/vehicles';
import { EMBER_KINDS } from '@/lib/art/space';
import { SHIP_COLOURS, type ShipLook, shipColour } from '@/lib/art/space-paint';
import { buildFighter } from './fighters';
import { HULL, hullSkin } from './hull-skin';
import { shipHull, weather } from './ship-paint';

const wearOf = (m: THREE.Material) => m.userData.wear.value as THREE.Vector2;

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
      const all = panels({ colour: 'sage', wear: 'clean', glass: 'black' }, kind);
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

  it('starts every ship whole, and worn only when chosen', () => {
    for (const { mat } of panels()) expect(wearOf(mat).toArray()).toEqual([0, 0]);
    for (const { mat } of panels({ colour: 'sand', wear: 'worn', glass: 'black' }))
      expect(wearOf(mat).toArray()).toEqual([1, 0]);
  });

  it('weathers any fighter as it is hurt, and heals it with its hull', () => {
    for (const kind of [...EMBER_KINDS, 'gunship', 'reaver', 'sputnik', 'bigsputnik'] as const) {
      const f = buildFighter(kind, null);
      const hull: THREE.Mesh[] = [];
      f.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material.name === HULL_MATERIAL) hull.push(o);
      });
      expect(hull.length).toBeGreaterThan(0);
      f.damage(0.6);
      for (const m of hull) {
        expect(wearOf(m.material as THREE.Material).y).toBe(0.6);
        // By where each point sits on the ship.
        const at = m.geometry.getAttribute('wearAt');
        expect(at.count).toBe(m.geometry.getAttribute('position').count);
      }
      f.damage(3);
      expect(wearOf(hull[0].material as THREE.Material).y).toBe(1);
      f.damage(0);
      expect(wearOf(hull[0].material as THREE.Material).y).toBe(0);
    }
  });

  it('puts the windows of every ship in black glass or in its own metal', () => {
    for (const kind of EMBER_KINDS)
      for (const glass of ['black', 'metal'] as const) {
        const f = buildFighter(kind, null, undefined, 0, { colour: 'sand', wear: 'clean', glass });
        let seen = 0;
        f.group.traverse((o) => {
          if (!(o instanceof THREE.Mesh) || !o.userData.canopy) return;
          seen++;
          expect(o.material.name === HULL_MATERIAL).toBe(glass === 'metal');
          if (glass === 'black') {
            const c = o.material.color as THREE.Color;
            expect(c.r + c.g + c.b).toBeLessThan(0.3);
          }
        });
        expect(seen).toBeGreaterThan(0);
      }
  });

  it('finds every place it writes into in the real material shader', () => {
    const { mat } = panels()[0];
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
      'material.clearcoat *=',
    ])
      expect(s.fragmentShader).toContain(part);
    expect(s.uniforms.uWearSpan.value.y).toBeGreaterThan(s.uniforms.uWearSpan.value.x);
  });

  it('weathers a big ship over its own copper plates, rubbed bright and never grey', () => {
    const mat = hullSkin(HULL.copper, { name: HULL_MATERIAL });
    const plain = mat.customProgramCacheKey();
    const ship = new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(9, 4, 30), mat));
    weather(ship)(0.7);
    expect(wearOf(mat).y).toBe(0.7);
    expect(mat.customProgramCacheKey()).toContain(plain);
    const lib = THREE.ShaderLib.standard;
    const s = {
      uniforms: {} as Record<string, THREE.IUniform>,
      vertexShader: lib.vertexShader,
      fragmentShader: lib.fragmentShader,
    };
    mat.onBeforeCompile(s as never, null as never);
    expect(s.vertexShader).toContain('hOwn = position');
    expect(s.vertexShader).toContain('vWearAt = wearAt;');
    // The plates are laid first, then what the fight has done to them.
    for (const [first, then] of [
      ['float seam', 'vec3 wearPaint'],
      ['roughnessFactor = hRough', 'roughnessFactor = mix('],
      ['metalnessFactor = hMetal', 'metalnessFactor = mix('],
    ]) {
      expect(s.fragmentShader.indexOf(first)).toBeGreaterThan(0);
      expect(s.fragmentShader.indexOf(then)).toBeGreaterThan(s.fragmentShader.indexOf(first));
    }
    const under = s.uniforms.uWearUnder.value as THREE.Color;
    expect(under.r).toBeGreaterThan(under.b * 1.8);
  });
});
