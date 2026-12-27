import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { NEON_FOLK } from '@/components/town/neon-folk';
import { type Fighter, newDuel } from '@/lib/art/blade-duel';
import { MOVES, type MoveId } from '@/lib/art/blade-moves';
import { DEFAULT_BUILD, STARTS, toBuild } from '@/lib/art/robot-build';
import { DuelBody, type Skin } from './body';
import { hask, neonPirate, regent, yourFencer } from './fencers';
import type { Fencer } from './rig';

vi.setConfig({ testTimeout: 60_000 });

const DT = 1 / 60;
const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

/** Plays a whole move, and says how far its hands ever were from its wrists, and its lowest foot. */
function fence(skin: Skin, who: Fencer, moves: MoveId[]) {
  const b = new DuelBody(skin, null, who);
  const f: Fighter = { ...newDuel().you, kind: skin as Fighter['kind'], pos: [0, 0], yaw: 0 };
  let off = 0;
  let low = 9;
  for (const move of moves) {
    Object.assign(f, { act: 'strike', move, t: 0 });
    for (; f.t < MOVES[move].time; f.t += DT) {
      b.update(f, DT, 2.4);
      b.group.updateMatrixWorld(true);
      // The wrist ends a hand's length from the hilt it holds.
      const hilt = at(b.group.getObjectByName('upper hand') as THREE.Object3D);
      off = Math.max(off, Math.min(...who.body.arms.map((a) => at(a.tip).distanceTo(hilt))));
      for (const l of who.body.legs) low = Math.min(low, at(l.tip).y);
      expect(Number.isFinite(at(who.body.chest).length())).toBe(true);
    }
  }
  return { b, off, low };
}

describe('robots of the game that fence', () => {
  it('fences as any robot of the builder', () => {
    for (const { name, build } of STARTS) {
      const f = yourFencer(toBuild({ ...DEFAULT_BUILD, ...build }), null, false);
      expect(f.body.legs, name).toHaveLength(2);
      expect(f.paint.plate, name).toBe(build.main);
    }
  });

  it.each([
    ['guard', () => neonPirate(1, null, false)],
    ['hask', () => hask(null, false)],
    ['regent', () => regent(null, false)],
    ['you', () => yourFencer(DEFAULT_BUILD, null, false)],
  ] as const)('%s keeps hold of the blade and stays on the floor', (skin, make) => {
    const { b, off, low } = fence(skin, make(), ['cut1', 'cut2', 'lunge', 'reap']);
    expect(off).toBeLessThan(0.2);
    expect(low).toBeGreaterThan(-0.05);
    b.dispose();
  });

  it('has a different pirate for each guard that comes together', () => {
    const looks = NEON_FOLK.pirate.map((p) => p.choice.head);
    expect(new Set(looks).size).toBe(looks.length);
    const plates = [0, 1, 2].map((n) => neonPirate(n, null, false).paint.plate);
    expect(new Set(plates).size).toBeGreaterThan(1);
  });

  it('puts Hask in his fur, a skirt each side that lets the thighs through', () => {
    const f = hask(null, false);
    const { b } = fence('hask', f, ['hammer']);
    const hides: THREE.Object3D[] = [];
    b.group.traverse((o) => {
      if (o.name === 'hide') hides.push(o);
    });
    expect(hides.length).toBeGreaterThan(3);
    b.dispose();
  });

  it('glows from a blow and goes back to its own metal', () => {
    const { b } = fence('regent', regent(null, false), ['cut1']);
    const metal: THREE.MeshStandardMaterial[] = [];
    b.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial)
        metal.push(o.material);
    });
    const glow = () => metal.map((m) => m.emissive.getHex() * m.emissiveIntensity).join();
    b.flash(0);
    const before = glow();
    b.flash(1);
    expect(glow()).not.toBe(before);
    b.flash(0);
    expect(glow()).toBe(before);
    b.dispose();
  });
});
