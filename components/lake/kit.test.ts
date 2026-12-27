import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bend, hoop, Kit, place, ringOf, STUFF, skin, tube, V } from './kit';

describe('the kit of the lake house', () => {
  it('makes one shape of many pieces, each with its own colour and shine', () => {
    const g = new Kit()
      .add(tube(1, 1, 2), STUFF.brass)
      .many(hoop(1, 0.1), STUFF.lamp, ringOf(3, 5, 1))
      .done();
    const look = g.getAttribute('aLook');
    expect([look.getX(0), look.getY(0)]).toEqual([expect.closeTo(STUFF.brass.rough), 1]);
    expect(look.getZ(look.count - 1)).toBeCloseTo(STUFF.lamp.glow);
    g.computeBoundingBox();
    expect(g.boundingBox?.max.z).toBeCloseTo(6.1, 1);
  });

  it('keeps the colours a piece brings, if asked, and takes one without an index', () => {
    const own = new THREE.BoxGeometry().toNonIndexed();
    const red = Array.from({ length: own.attributes.position.count }, () => [1, 0, 0]).flat();
    own.setAttribute('color', new THREE.Float32BufferAttribute(red, 3));
    const c = new Kit()
      .add(own, STUFF.wood, place(1, 2, 3), true)
      .done()
      .getAttribute('color');
    expect([c.getX(0), c.getY(0)]).toEqual([1, 0]);
  });

  it('sets things in a ring, looking outward', () => {
    const [a, b] = ringOf(4, 2, 1).map((m) => V().setFromMatrixPosition(m));
    expect(a.length()).toBeCloseTo(Math.hypot(2, 1));
    expect(a.distanceTo(b)).toBeCloseTo(2 * Math.SQRT2);
  });

  it('bends a pipe along its points', () => {
    const g = bend([V(0, 0, 0), V(0, 3, 0), V(3, 3, 0)], 0.1);
    g.computeBoundingBox();
    expect(g.boundingBox?.max.x).toBeGreaterThan(2.9);
  });

  it('draws them all with one skin that reads each piece', () => {
    for (const fine of [true, false]) {
      const m = skin(null, fine);
      const shader = {
        uniforms: {},
        vertexShader: THREE.ShaderLib.standard.vertexShader,
        fragmentShader: THREE.ShaderLib.standard.fragmentShader,
      };
      m.onBeforeCompile(shader as never, null as never);
      expect(shader.vertexShader).toContain('aLook');
      expect(shader.fragmentShader).toContain('vLook');
    }
  });
});
