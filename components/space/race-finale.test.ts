import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { castFor, lengthFor, startOf } from '@/lib/art/race-finale';
import { castingFor, nameFor } from '@/lib/art/race-finale-cast';
import { TRACKS } from '@/lib/art/race-track';
import type { RacerId } from '@/lib/art/space-rally';
import { PARTY_CAST } from './party-cast';
import { type PartyShape, shapeOf } from './party-shape';
import { finaleView } from './race-finale';

const track = TRACKS.canyon;
/** One light body plays everybody: who it is does not matter here. */
const one: PartyShape = shapeOf(PARTY_CAST.hound(), 'far');

const played = (order: RacerId[]) => {
  const view = finaleView(track, true);
  const place = order.indexOf('you') + 1;
  const c = castingFor(order, '');
  const who = (role: Parameters<typeof nameFor>[1]) => nameFor(c, role, place);
  for (const a of castFor(place, true)) view.add(who(a.role) as string, one);
  const at = (t: number) => {
    view.update({ place, t, who });
    view.group.updateMatrixWorld(true);
  };
  const here = () => {
    const names: string[] = [];
    view.group.traverse((o) => {
      if (o.getObjectByName('party figure')?.parent === o && o.visible) names.push(o.name);
    });
    return names.sort();
  };
  return { view, at, here };
};

describe('the end of a race, drawn', () => {
  it('is put away until it is time', () => {
    const { view, at } = played(['you', 'comrade', 'nine']);
    expect(view.group.visible).toBe(false);
    at(0);
    expect(view.group.visible).toBe(true);
    view.update(null);
    expect(view.group.visible).toBe(false);
    expect(view.has('own')).toBe(true);
    expect(view.has('nobody')).toBe(false);
  });

  it('shows your team and you, then the podium with the cup, then gold', () => {
    const { view, at, here } = played(['you', 'comrade', 'nine']);
    const cup = () => view.group.getObjectByName('cup') as THREE.Object3D;
    const gold = () => view.group.getObjectByName('gold rain') as THREE.Object3D;
    at(3);
    expect(here()).toEqual(['green crate', 'hammer', 'own', 'two lines', 'white anvil']);
    expect(cup().visible).toBe(false);
    at(startOf(1, 'podium') + 1);
    expect(here()).toHaveLength(11);
    expect(cup().visible).toBe(true);
    expect(gold().visible).toBe(false);
    const low = cup().position.y;
    at(lengthFor(1));
    expect(cup().position.y).toBeGreaterThan(low + 0.8);
    expect(gold().visible).toBe(true);
  });

  it('has no shadow hanging in the air beyond the steps', () => {
    const { view, at } = played(['comrade', 'you', 'nine']);
    at(1);
    const shadow = (name: string) =>
      view.group.getObjectByName(name)?.getObjectByName('party shadow')?.visible;
    expect(shadow('own')).toBe(false);
    expect(shadow('hammer')).toBe(true);
  });

  it('stands before the line, facing those who ride in', () => {
    const { view, at } = played(['comrade', 'you', 'nine']);
    at(1);
    const p = new THREE.Vector3();
    view.group.getObjectByName('own')?.getWorldPosition(p);
    const { s, off } = track.on(p.x, p.z);
    const back = (track.gates[0].s - s + track.length) % track.length;
    expect(back).toBeGreaterThan(38);
    expect(back).toBeLessThan(43);
    expect(Math.abs(off)).toBeCloseTo(5.2, 0);
  });

  it('goes on without somebody who did not come', () => {
    const view = finaleView(track, true);
    expect(() => view.update({ place: 2, t: 6, who: () => 'nobody' })).not.toThrow();
    view.dispose();
  });
});
