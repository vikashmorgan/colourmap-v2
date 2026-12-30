import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BAR, SPOTS } from '@/lib/art/biker-bar';
import { ACTS, barFolk } from './folk';

describe('who is in the bikers’ bar', () => {
  const lamp = new THREE.Group();
  const few = barFolk(null, lamp, { fine: false, few: true });

  it('is fewer on a phone: the barman, the sleeper, one at the pool table, two at cards', () => {
    expect(few.seats).toHaveLength(5);
    expect(few.seats.filter((s) => s.position.z < BAR.z)).toHaveLength(1);
    const [x, , z] = SPOTS.poker;
    const cards = few.seats.filter((s) => Math.hypot(s.position.x - x, s.position.z - z) < 1.5);
    expect(cards).toHaveLength(2);
  });

  it('has the gang’s alien at the card table, on a phone too', () => {
    const flesh = (g: THREE.Object3D) => {
      let n = 0;
      g.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material.customProgramCacheKey?.() === 'alien-flesh') n++;
      });
      return n;
    };
    const aliens = few.seats.filter((s) => flesh(s) > 0);
    expect(aliens).toHaveLength(1);
    // His head, which turns, and the rest of him.
    expect(flesh(aliens[0])).toBe(2);
  });

  it('hangs the chopper over the pool table, and it throws no shadow', () => {
    expect(lamp.children.length).toBeGreaterThan(1);
    lamp.traverse((o) => expect(o.castShadow).toBe(false));
  });

  it('nods with the record', () => {
    const turns = () => {
      const all: number[] = [];
      few.group.traverse((o) => all.push(o.rotation.x));
      return all.join();
    };
    few.update(0, 0.5);
    const a = turns();
    few.update(0.25, 0.5);
    expect(turns()).not.toBe(a);
  });

  it('is ten and one who rode in on a computer', () => {
    expect(barFolk(null, new THREE.Group(), { fine: false }).seats).toHaveLength(11);
    // In the story some of them have a part to play: those are not here twice.
    const story = barFolk(null, new THREE.Group(), { fine: false, without: ACTS });
    expect(story.seats).toHaveLength(11 - ACTS.length);
  }, 60_000);
});
