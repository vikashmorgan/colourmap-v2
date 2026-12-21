import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BOOST, CRUISE, newBattle, playerOf } from '@/lib/art/space';
import {
  Blasts,
  DEBRIS_LIFE,
  Debris,
  fireColour,
  GLOW_MAX,
  SMOKE_LIFE,
  SMOKE_MAX,
  Smoke,
  STREAKS,
  Streaks,
  smoking,
  streakStrength,
  TRAIL_JUMP,
  TRAIL_POINTS,
  TRAIL_STEP,
  Trails,
  trailFade,
} from './effects';

const cam = new THREE.Vector3(0, 10, -40);

describe('engine trails', () => {
  it('lays a fading trail behind every living fighter, capped in length', () => {
    const b = newBattle();
    const trails = new Trails();
    for (let i = 0; i < TRAIL_POINTS + 20; i++) {
      for (const c of b.crafts) c.pos = [c.pos[0], c.pos[1], c.pos[2] + 0.4];
      trails.update(b.crafts, cam, TRAIL_STEP);
    }
    const you = playerOf(b);
    expect(trails.length(you.id)).toBe(TRAIL_POINTS);
    expect(trails.group.children).toHaveLength(b.crafts.length);
    expect(trailFade(0)).toBe(1);
    expect(trailFade(1)).toBe(0);
    expect(trailFade(0.5)).toBeLessThan(0.5);
    // Long (about five seconds) and still faintly there near its far end.
    expect(TRAIL_POINTS * TRAIL_STEP).toBeGreaterThan(4.5);
    expect(trailFade(0.9)).toBeGreaterThan(0.04);
    const mesh = trails.group.children[0] as THREE.Mesh;
    const col = mesh.geometry.getAttribute('color');
    // Brightest at the ship, dark at the far end.
    expect(col.getX(0)).toBeGreaterThan(col.getX((TRAIL_POINTS - 1) * 2));
  });

  it('starts over after a jump (a warp or a relaunch) and hides for the fallen', () => {
    const b = newBattle();
    const trails = new Trails();
    const you = playerOf(b);
    for (let i = 0; i < 10; i++) trails.update(b.crafts, cam, TRAIL_STEP);
    expect(trails.length(you.id)).toBeGreaterThan(5);
    you.pos = [you.pos[0] + TRAIL_JUMP * 3, you.pos[1], you.pos[2]];
    trails.update(b.crafts, cam, TRAIL_STEP);
    expect(trails.length(you.id)).toBe(1);
    you.alive = false;
    trails.update(b.crafts, cam, TRAIL_STEP);
    expect(trails.length(you.id)).toBe(0);
    trails.clear();
    trails.dispose();
  });

  it('fades a trail out right in front of the camera so it never fills the screen', () => {
    const b = newBattle();
    const trails = new Trails();
    const you = playerOf(b);
    for (let i = 0; i < 5; i++) trails.update(b.crafts, cam, TRAIL_STEP);
    const near = new THREE.Vector3(you.pos[0], you.pos[1], you.pos[2] - 3);
    trails.update(b.crafts, near, TRAIL_STEP);
    const mesh = trails.group.children[0] as THREE.Mesh;
    expect(mesh.geometry.getAttribute('color').getX(0)).toBe(0);
  });
});

describe('smoke and debris', () => {
  it('smokes only from badly hurt fighters, and missiles leave puffs too', () => {
    const b = newBattle();
    const smoke = new Smoke();
    smoke.update(b.crafts, 0.1);
    expect(smoke.live).toBe(0);
    const you = playerOf(b);
    you.hp = you.maxHp * 0.2;
    expect(smoking(you)).toBe(true);
    smoke.update(b.crafts, 0.1);
    expect(smoke.live).toBe(1);
    smoke.update([], 0.1, [
      [0, 0, 0],
      [5, 0, 0],
    ]);
    expect(smoke.live).toBe(3);
    smoke.update([], SMOKE_LIFE + 0.1);
    expect(smoke.live).toBe(0);
    smoke.clear();
    smoke.dispose();
  });

  it('throws pieces out of a downed ship that tumble away and vanish', () => {
    const debris = new Debris(null);
    debris.burst([0, 0, 0], 9);
    expect(debris.live).toBe(9);
    debris.update(0.5);
    expect(debris.mesh.count).toBe(9);
    const m = new THREE.Matrix4();
    debris.mesh.getMatrixAt(0, m);
    expect(new THREE.Vector3().setFromMatrixPosition(m).length()).toBeGreaterThan(3);
    debris.update(DEBRIS_LIFE);
    expect(debris.live).toBe(0);
    expect(debris.mesh.count).toBe(0);
    debris.burst([0, 0, 0], 4, 7);
    debris.clear();
    expect(debris.live).toBe(0);
    debris.dispose();
  });
});

describe('boost streaks', () => {
  it('show only above cruise speed, full at boost', () => {
    expect(streakStrength(CRUISE)).toBe(0);
    expect(streakStrength(BOOST)).toBe(1);
    const b = newBattle();
    const you = playerOf(b);
    const streaks = new Streaks();
    expect(streaks.mesh.count).toBe(STREAKS);
    you.speed = CRUISE;
    streaks.update(you, 1 / 30);
    expect(streaks.mesh.visible).toBe(false);
    you.speed = BOOST;
    streaks.update(you, 1 / 30);
    expect(streaks.mesh.visible).toBe(true);
    expect((streaks.mesh.material as THREE.MeshBasicMaterial).opacity).toBeGreaterThan(0.3);
    streaks.dispose();
  });
});

describe('the explosions', () => {
  it('lights a flash, fireballs, a ring, sparks and smoke for a big one', () => {
    const b = new Blasts();
    b.burst([0, 0, 0], 60, 1.5);
    const { glow, smoke } = b.counts;
    expect(glow).toBeGreaterThan(20);
    expect(smoke).toBeGreaterThan(3);
    b.update(0.016);
    b.dispose();
  });

  it('keeps a small hit light: a flash and a few fireballs, no ring or smoke', () => {
    const b = new Blasts();
    b.burst([0, 0, 0], 5, 0.25);
    expect(b.counts.smoke).toBe(0);
    expect(b.counts.glow).toBeLessThan(10);
  });

  it('burns out: the fire is gone after its life, the smoke lingers longer', () => {
    const b = new Blasts();
    b.burst([0, 0, 0], 40, 1);
    for (let i = 0; i < 70; i++) b.update(1 / 60);
    expect(b.counts.glow).toBe(0);
    expect(b.counts.smoke).toBeGreaterThan(0);
    for (let i = 0; i < 300; i++) b.update(1 / 60);
    expect(b.counts.smoke).toBe(0);
  });

  it('never holds more puffs than its pools', () => {
    const b = new Blasts();
    for (let i = 0; i < 100; i++) b.burst([i, 0, 0], 200, 3);
    expect(b.counts.glow).toBeLessThanOrEqual(GLOW_MAX);
    expect(b.counts.smoke).toBeLessThanOrEqual(SMOKE_MAX);
  });

  it('cools a fireball from white-hot through orange to deep red', () => {
    const hot = fireColour(0);
    const mid = fireColour(0.3);
    const late = fireColour(1);
    expect(hot.b).toBeGreaterThan(mid.b);
    expect(mid.g).toBeGreaterThan(late.g);
    expect(late.r).toBeGreaterThan(late.g * 3);
  });
});
