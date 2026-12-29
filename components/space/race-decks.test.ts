import * as THREE from 'three';
import { expect, it } from 'vitest';
import { CANYON_DECKS, deckOff, RALLY_DECKS } from '@/lib/art/race-decks';
import { CANYON_TRACK, RALLY_TRACK } from '@/lib/art/race-track';
import { HULL } from '@/lib/art/space-canyon-ship';
import { Forge } from './copper';
import { buildDeck } from './race-decks';

it.each([
  ['canyon', CANYON_TRACK, CANYON_DECKS],
  ['rally', RALLY_TRACK, RALLY_DECKS],
] as const)('builds each line of the %s where it is ridden, with lamps at its start', (_, land, decks) => {
  decks.forEach((d, i) => {
    const f = new Forge();
    buildDeck(f, land, d, i);
    expect(f.spills.length).toBeGreaterThan(1);
    const made = f.finish(new THREE.Vector3(0, 1, 0), [], [], new THREE.MeshBasicMaterial());
    const box = new THREE.Box3().setFromObject(made);
    // Of the way through the ship only the ramp is drawn here.
    const mid = d.kind === 'ship' ? d.from + HULL.ramp / 2 : (d.from + d.to) / 2;
    const p = land.at(mid);
    const off = deckOff(d, mid);
    expect(box.min.x).toBeLessThan(p.x + Math.cos(p.yaw) * off + 1);
    expect(box.max.x).toBeGreaterThan(p.x + Math.cos(p.yaw) * off - 1);
    expect(Number.isFinite(box.max.y)).toBe(true);
  });
});
