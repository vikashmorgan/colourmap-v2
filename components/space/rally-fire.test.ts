import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { newRally, yourRacer } from '@/lib/art/space-rally';
import { AVENUES, MOUTHS } from '@/lib/art/space-rally-fire';
import { courseAt, GATES } from '@/lib/art/space-rally-land';
import { RALLY_PACE } from '@/lib/art/space-rally-ship';
import { blasts, type FireView, fireView, MOUTH, mouthsCopper, PEEL } from './rally-fire';

const meshes = (g: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) out.push(o);
  });
  return out;
};
const cards = (v: FireView) =>
  meshes(v.group).reduce((n, m) => {
    const g = m.geometry as THREE.InstancedBufferGeometry;
    return n + (g.isInstancedBufferGeometry ? g.instanceCount : 1);
  }, 0);

function racing(s: number, speed: number) {
  const r = newRally();
  r.phase = 'race';
  const you = yourRacer(r);
  const c = courseAt(s);
  you.pos = [c.x, you.pos[1], c.z];
  you.speed = speed;
  you.next = GATES.findIndex((g) => g.s > s);
  r.racers = [you];
  return r;
}

describe('the fire of the rally, drawn', () => {
  it('is four drawings, with fewer cards on a phone', () => {
    const desk = fireView(false);
    const phone = fireView(true);
    expect(meshes(desk.group)).toHaveLength(4);
    expect(cards(phone)).toBeLessThan(cards(desk) * 0.75);
    expect(meshes(desk.group).find((m) => m.userData.mouths)?.userData.mouths).toBe(MOUTHS.length);
  });

  it('shoots each blast as many balls of gas, one after another, never as one sheet', () => {
    const jets = blasts({ value: 0 }, false, MOUTHS.slice(0, 3));
    const look = jets.mesh.geometry.getAttribute('aLook');
    const shot = Array.from({ length: look.count / 3 }, (_, i) => i).filter(
      (i) => look.getX(i) === 3,
    );
    expect(shot.length).toBeGreaterThanOrEqual(30);
    // Their places in the stream are spread evenly over the blast.
    const places = shot.map((i) => look.getY(i));
    expect(new Set(places).size).toBe(shot.length);
    expect(Math.max(...places)).toBeGreaterThan(0.9);
  });

  it('sets off one mouth and leaves the others alone', () => {
    const jets = blasts({ value: 0 }, true, MOUTHS.slice(0, 3));
    jets.set(1, 5, 0.8);
    const lit = jets.mesh.geometry.getAttribute('aLit');
    const each = lit.count / 3;
    const when = Array.from({ length: lit.count }, (_, i) => lit.getX(i));
    expect(when.slice(each, 2 * each).every((t) => t === 5)).toBe(true);
    expect(when.filter((t) => t === 5)).toHaveLength(each);
    expect(MOUTH.life).toBeLessThan(2.6);
  });

  it('adds its light to what is behind it, and hides a little of it', () => {
    for (const m of meshes(fireView().group).slice(0, 3)) {
      const mat = m.material as THREE.ShaderMaterial;
      expect(mat.blending).toBe(THREE.CustomBlending);
      expect(mat.blendDst).toBe(THREE.OneMinusSrcAlphaFactor);
      expect(mat.depthWrite).toBe(false);
    }
  });

  it('stands the mouths in copper, a drawing or two for each run', () => {
    const n = meshes(mouthsCopper()).length;
    expect(n).toBeGreaterThanOrEqual(AVENUES.length);
    expect(n).toBeLessThanOrEqual(AVENUES.length * 3);
  });

  it('shows only the pilot flames while nobody races', () => {
    const v = fireView();
    expect(v.update(null, 0, 1 / 30)).toEqual([]);
    expect(meshes(v.group).filter((m) => m.visible)).toHaveLength(1);
  });

  it('burns round your ship only when it is fast', () => {
    const lit = (speed: number) => {
      const v = fireView();
      for (let i = 0; i < 60; i++) v.update(racing(1200, speed), i / 30, 1 / 30);
      return meshes(v.group).filter((m) => m.visible).length;
    };
    expect(lit((PEEL.from - 10) * RALLY_PACE)).toBe(1);
    expect(lit(PEEL.full * RALLY_PACE)).toBe(3);
  });

  it('sets the next arch on fire at top speed, and puts it out after the race', () => {
    const v = fireView();
    const g = GATES[2];
    expect(v.update(racing(g.s - 100, 160), 0, 1 / 30)).toContain('wall');
    const wall = meshes(v.group).find(
      (m) => (m.material as THREE.ShaderMaterial).uniforms.uThrough,
    );
    expect(wall?.visible).toBe(true);
    expect(Math.hypot((wall?.position.x ?? 0) - g.x, (wall?.position.z ?? 0) - g.z)).toBeLessThan(
      0.1,
    );
    v.update(null, 0.1, 1 / 30);
    expect(wall?.visible).toBe(false);
  });
});
