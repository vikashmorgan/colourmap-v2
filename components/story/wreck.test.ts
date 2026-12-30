import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { WRECK } from '@/lib/art/story';
import { CRASH, HITS, shipAt, wreckAt } from '@/lib/art/story-film';
import { FURROW, furrow, scraps, Wreck } from './wreck';

const floor = () => 4;
/** What of the furrow and the fire shows. */
const shown = (w: Wreck) => {
  const [track, bits, flame] = w.rest.children as [THREE.Mesh, THREE.InstancedMesh, THREE.Mesh];
  return { track: track.geometry.drawRange.count, bits: bits.count, fire: flame.visible };
};

describe('the wreck', () => {
  it('ploughs a furrow as long as its slide, its banks over the sand', () => {
    const { geometry } = furrow(floor);
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox as THREE.Box3;
    expect(Math.hypot(max.x - min.x, max.z - min.z)).toBeGreaterThan(FURROW.long * 0.9);
    expect(max.y).toBeGreaterThan(5);
    expect(scraps(floor, 5).count).toBe(5);
  });

  it('flies burning, ploughs only behind itself, and burns on the sand once it lies there', () => {
    const w = new Wreck(null, floor);
    const at = (t: number) => {
      w.update(t, 0.1, shipAt(t, floor), true);
      return shown(w);
    };
    at(2);
    expect(w.rest.visible).toBe(false);
    const early = at(10);
    const late = at(12);
    expect(w.rest.visible).toBe(true);
    expect(early.track).toBeLessThan(late.track);
    expect(early.bits).toBeLessThan(late.bits);
    expect(late.fire).toBe(false);
    const still = at(CRASH.still + 1);
    expect(still.fire).toBe(true);
    expect(still.track).toBeGreaterThan(late.track);
    w.update(50, 0.1, wreckAt(floor), false);
    expect(shown(w)).toEqual({ ...still, bits: 26 });
    expect(w.ship.group.position.toArray()).toEqual(wreckAt(floor).pos);
    w.dispose();
  });

  it('says every blow once, with smoke, sand and pieces that stay lying', () => {
    const w = new Wreck(null, floor);
    let blows = 0;
    for (let t = 0; t < CRASH.still + 1.5; t += 0.05)
      if (w.update(t, 0.05, shipAt(t, floor), true)) blows++;
    expect(blows).toBe(HITS.length);
    expect(w.pieces.list.length).toBeGreaterThan(50);
    expect(w.pieces.list.filter((p) => p.lies).length).toBeGreaterThan(30);
    expect(w.clouds.alive).toBeGreaterThan(0);
    // Lying there, it takes no more blows, and the air clears.
    for (let t = 0; t < 6; t += 0.05)
      expect(w.update(20 + t, 0.05, wreckAt(floor), false)).toBe(false);
    expect(w.clouds.alive).toBe(0);
    w.dispose();
  });

  it('shows no cut edge where the furrow is being ploughed', () => {
    const w = new Wreck(null, floor);
    w.update(CRASH.along + 1, 0.05, shipAt(CRASH.along + 1, floor), true);
    const [track] = w.rest.children as THREE.Mesh[];
    const { position } = track.geometry.attributes;
    const row = track.geometry.drawRange.count / 84;
    for (let j = 0; j < 15; j++) expect(position.getY(row * 15 + j)).toBeLessThan(4);
    w.dispose();
  });

  it('is in your way where it lies', () => {
    const post = Wreck.post(floor);
    expect(Math.hypot(post.x - WRECK.at[0], post.z - WRECK.at[1])).toBeLessThan(1);
  });
});
