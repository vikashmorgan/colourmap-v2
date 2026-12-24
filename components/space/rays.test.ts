import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Battle, type Bolt, IDLE_PAD, newBattle, playerOf, step } from '@/lib/art/space';
import { bloomSize, ECHO_HOLD, LANCE_LIFE, Rays, WAVE_LIFE } from './rays';

const cam = new THREE.PerspectiveCamera();

/** You at the middle with one pirate ahead and everyone else far away. */
function duel() {
  const b = newBattle();
  b.motherships.forEach((m) => {
    m.pos = [90000, 0, 0];
  });
  b.rocks = [];
  for (const c of b.crafts) {
    c.pos = [0, 40000 + c.id * 900, 0];
    c.cool = 1e6;
  }
  const you = playerOf(b);
  you.pos = [0, 0, 0];
  you.yaw = 0;
  you.pitch = 0;
  const p = b.crafts.find((c) => c.kind === 'gunship');
  if (!p) throw new Error('no gunship');
  p.pos = [0, 0, 300];
  p.speed = 0;
  p.hp = p.maxHp = 1e6;
  b.weapon = 'rays';
  you.cool = 0;
  return { b, you, p };
}

function play(b: Battle, r: Rays, secs: number, fire: boolean) {
  for (let t = 0; t < secs; t += 1 / 60) {
    step(b, { ...IDLE_PAD, fire }, 1 / 60);
    r.update(1 / 60, b.time, cam, playerOf(b), b.bolts, b.crafts);
  }
}
const amount = (r: Rays, k: 'echo' | 'lance') => r[k].u.uAmount.value as number;

describe('your rays', () => {
  it('flows the Echo without a gap while you fire, onto the pirate, and lets it go after', () => {
    const { b, p } = duel();
    const r = new Rays();
    play(b, r, 0.8, true);
    for (let i = 0; i < 30; i++) {
      play(b, r, 1 / 61, true);
      expect(amount(r, 'echo')).toBeGreaterThan(0.95);
    }
    const end = r.echo.u.uTo.value as THREE.Vector3;
    expect(end.distanceTo(new THREE.Vector3(...p.pos))).toBeLessThan(1);
    play(b, r, ECHO_HOLD + 1.2, false);
    expect(r.echo.mesh.visible).toBe(false);
  });

  it('strikes once with the Lance, then fades', () => {
    const { b } = duel();
    b.mods.rays = 'lance';
    const r = new Rays();
    play(b, r, 0.05, true);
    expect(amount(r, 'lance')).toBeGreaterThan(0.5);
    play(b, r, LANCE_LIFE, false);
    expect(r.lance.mesh.visible).toBe(false);
  });

  it('draws the Nova as a ball of light that blooms where it lands', () => {
    const { b } = duel();
    b.mods.rays = 'nova';
    const r = new Rays();
    const shown = () => r.group.children.filter((o) => o.visible).length;
    play(b, r, 0.1, true);
    // The ball and its tail.
    expect(shown()).toBe(2);
    let most = 0;
    for (let i = 0; i < 90; i++) {
      play(b, r, 1 / 61, false);
      const big = r.group.children.filter((o) => o.visible).map((o) => o.scale.x);
      most = Math.max(most, ...big);
    }
    expect(most).toBeGreaterThan(25);
  });

  it('leaves no bloom for a ray that ran out in the dark', () => {
    const r = new Rays();
    const { you, b } = duel();
    const bolt = { pos: [0, 0, 5], vel: [0, 0, 9], life: 1, mine: true, look: 'nova' } as Bolt;
    r.update(1 / 60, 0, cam, you, [bolt], b.crafts);
    bolt.life = 0;
    r.update(1 / 60, 0, cam, you, [], b.crafts);
    expect(r.group.children.filter((o) => o.visible)).toHaveLength(0);
  });

  it('races the Shockwave out from you and is gone; clear puts every light out', () => {
    const { b } = duel();
    const r = new Rays();
    r.wave([0, 0, 0]);
    play(b, r, 0.2, false);
    expect(r.group.children.some((o) => o.visible)).toBe(true);
    play(b, r, WAVE_LIFE, false);
    expect(r.group.children.some((o) => o.visible)).toBe(false);
    r.wave([0, 0, 0]);
    r.clear();
    play(b, r, 0.05, false);
    expect(r.group.children.some((o) => o.visible)).toBe(false);
  });

  it('keeps a bloom large enough to see from far off', () => {
    expect(bloomSize(13, 100)).toBe(13);
    expect(bloomSize(13, 900)).toBeGreaterThan(30);
  });
});
