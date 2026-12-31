import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { readFolk } from '@/components/canyon/folk-pack';
import { HALF_WAY } from '@/lib/art/neon-street';
import { FOOD_NAMES, houseOf, inStreet } from '@/lib/art/street-food';
import { DINERS, DINERS_FILE, Diners } from './diners';

const raw = readFileSync(`public${DINERS_FILE}`);
const file = readFolk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
const near = (d: Diners) => d.people.filter((p) => p.near.visible);

describe('the aliens who cook and eat', () => {
  it('are eleven, no two alike, with somebody behind every counter', () => {
    expect(DINERS).toHaveLength(11);
    expect(new Set(DINERS.map((d) => d.who)).size).toBe(DINERS.length);
    for (const kind of Object.keys(FOOD_NAMES)) {
      const here = DINERS.filter((d) => d.at === kind);
      expect(here.some((d) => d.does === 'cook' || d.does === 'serve')).toBe(true);
      expect(here.some((d) => d.does === 'eat' || d.does === 'buy')).toBe(true);
    }
  });

  it('are drawn finely near you, a few at a time, and not at all far away', () => {
    for (const [phone, most] of [
      [true, 3],
      [false, 6],
    ] as const) {
      const all = new Diners(file, phone);
      all.update(0, [0, 3]);
      expect(near(all).length).toBeGreaterThan(0);
      expect(near(all).length).toBeLessThanOrEqual(most);
      for (const p of all.people) expect(p.near.visible && p.far.visible).toBe(false);
      all.update(0, [0, 400]);
      expect(all.people.some((p) => p.near.visible || p.far.visible)).toBe(false);
    }
  });

  it('turn their heads to you from behind the counter, and not over their shoulder', () => {
    const all = new Diners(file, false);
    const cook = all.people[DINERS.findIndex((d) => d.who === 'ladle')];
    const guest = all.people[DINERS.findIndex((d) => d.who === 'pine')];
    const look = (x: number, z: number) => {
      for (let i = 0; i < 200; i++) all.update(i / 30, [x, z]);
      const face = new THREE.Vector3(0, 0, 1).applyEuler(cook.head.rotation);
      return cook.yaw + Math.atan2(face.x, face.z);
    };
    for (const side of [-3, 3]) {
      const you = [cook.at[0] + 5, cook.at[1] + side] as const;
      const to = Math.atan2(you[0] - cook.at[0], you[1] - cook.at[1]);
      expect(Math.abs(look(...you) - to)).toBeLessThan(0.1);
    }
    expect(Math.abs(guest.head.rotation.y)).toBeLessThan(0.35);
  });

  it('leave the road free', () => {
    for (const d of DINERS)
      expect(Math.abs(inStreet(houseOf(d.at), d.x, d.z)[0])).toBeGreaterThan(HALF_WAY - 2);
  });

  it('says so when somebody is missing from the file', () => {
    expect(() => new Diners(new Map(), false)).toThrow('has no');
  });
});
