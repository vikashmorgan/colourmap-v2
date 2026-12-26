import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EMBER, Marks, MOST } from './marks';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const gold = new THREE.Color(1, 0.7, 0.3);
function make() {
  const metal = new THREE.MeshStandardMaterial({ color: 0x222222 });
  const glow = new THREE.MeshBasicMaterial();
  const body = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(), metal);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(), glow);
  body.add(plate, lamp);
  body.updateMatrixWorld(true);
  return { metal, glow, body, plate, lamp, marks: new Marks(body, [body]) };
}

describe('marks of light', () => {
  it('are left on the metal of one body only, never on its lamps', () => {
    const { metal, glow, plate, lamp, marks } = make();
    expect(plate.material).not.toBe(metal);
    expect(lamp.material).toBe(glow);
    expect(marks.heat).toEqual([]);
    marks.dispose();
  });

  it('leave metal that draws itself its own way as it is, underneath', () => {
    const metal = new THREE.MeshStandardMaterial();
    let drawn = 0;
    metal.onBeforeCompile = () => {
      drawn++;
    };
    metal.customProgramCacheKey = () => 'worn';
    const body = new THREE.Mesh(new THREE.BoxGeometry(), metal);
    new Marks(body, [body]);
    const m = body.material;
    expect(m).not.toBe(metal);
    m.onBeforeCompile(
      { uniforms: {}, vertexShader: '', fragmentShader: '' } as never,
      undefined as never,
    );
    expect(drawn).toBe(1);
    expect(m.customProgramCacheKey()).toContain('worn');
  });

  it('start white hot and cool to an ember that stays', () => {
    const { marks } = make();
    marks.add(v(), v(0, 1, 0), v(0, 0, 1), 0.3, gold);
    expect(marks.heat).toEqual([1]);
    marks.step(0.5);
    expect(marks.heat[0]).toBeLessThan(0.9);
    for (let i = 0; i < 200; i++) marks.step(0.1);
    expect(marks.heat[0]).toBeCloseTo(EMBER, 2);
  });

  it('go out altogether where they are meant to, and at once when it is made new', () => {
    const { marks } = make();
    marks.add(v(), v(0, 1, 0), v(0, 0, 1), 0.3, gold);
    for (let i = 0; i < 100; i++) marks.step(0.1, 0);
    expect(marks.heat).toEqual([]);
    marks.add(v(), v(0, 1, 0), v(0, 0, 1), 0.3, gold);
    marks.clear();
    expect(marks.heat).toEqual([]);
  });

  it('make room for the newest', () => {
    const { marks } = make();
    for (let i = 0; i < MOST + 3; i++) marks.add(v(), v(0, 1, 0), v(0, 1, 0), 0.3, gold);
    expect(marks.heat).toHaveLength(MOST);
  });

  it('flash with the metal they are on', () => {
    const { metal, plate, marks } = make();
    metal.emissive.set('#ff7a30');
    metal.emissiveIntensity = 0.5;
    marks.follow();
    expect((plate.material as THREE.MeshStandardMaterial).emissiveIntensity).toBe(0.5);
  });
});
