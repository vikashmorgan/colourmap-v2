import * as THREE from 'three';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAIR, FORTUNES, inTellerTent, READING_LONG, TELLER } from '@/lib/art/fortune';
import { TownMap } from '@/lib/art/town-walk';
import { TellerOut } from './teller-out';

vi.setConfig({ testTimeout: 60_000 });

describe('the fortune teller out in the Rebel town', () => {
  const to = new THREE.Group();
  const out = new TellerOut(true);
  let t = 0;
  const run = (secs: number, you: readonly [number, number] = CHAIR) => {
    for (let s = 0; s < secs; s += 0.1) {
      t += 0.1;
      out.draw(t, 0.1, you);
    }
  };
  beforeAll(() => out.build(null, () => 0.4, to), 60_000);
  afterAll(() => out.dispose());
  beforeEach(() => {
    if (out.reads) out.sit();
    run(0.1);
  });

  it('stands on the sand of her place', () => {
    expect(to.children[0].position.toArray()).toEqual([TELLER.x, 0.4, TELLER.z]);
  });

  it('reads only for somebody before her table', () => {
    run(0.1, inTellerTent(0, 12));
    expect(out.asks).toBe(false);
    expect(out.sit(0)).toBe(false);
    expect(out.reads).toBe(false);
    run(0.1);
    expect(out.asks).toBe(true);
    expect(out.sit(0)).toBe(true);
    expect(out.reads).toBe(true);
  });

  it('says three lines one after the other, then lets you go by herself', () => {
    out.sit(0.99);
    expect(out.says).toBe('');
    const heard: string[] = [];
    for (let s = 0; s < READING_LONG + 0.5; s += 0.1) {
      run(0.05);
      if (out.says && out.says !== heard.at(-1)) heard.push(out.says);
    }
    expect(FORTUNES.map((f) => [...f.says])).toContainEqual(heard);
    expect(out.reads).toBe(false);
    expect(out.film(false)).toBeNull();
  });

  it('lets you get up in the middle of it', () => {
    out.sit(0);
    run(5);
    expect(out.sit()).toBe(true);
    expect(out.reads).toBe(false);
  });

  it('takes the camera to your cushion, wider on a tall screen', () => {
    expect(out.film(false)).toBeNull();
    out.sit(0);
    expect(out.film(false)?.part).toBe(0);
    run(4);
    const shot = out.film(false);
    expect(shot?.part).toBe(1);
    expect(shot?.at.y).toBeGreaterThan(2);
    expect(shot?.at.distanceTo(shot.look)).toBeLessThan(4);
    expect(out.film(true)?.fov).toBeGreaterThan(shot?.fov ?? 0);
  });

  it('is not drawn from the other end of town, but her tent is', () => {
    const her = to.getObjectByName('her') as THREE.Object3D;
    run(0.1, inTellerTent(0, 90));
    expect(her.visible).toBe(false);
    expect(to.children[0].visible).toBe(true);
    run(0.1);
    expect(her.visible).toBe(true);
  });

  it('is walked round', () => {
    const map = new TownMap(200, () => 0);
    TellerOut.stand(map);
    expect(map.free(...CHAIR)).toBe(true);
    expect(map.free(...inTellerTent(0, -2))).toBe(false);
  });
});
