/**
 * The little place at the start of the Canyon Race drawn (docs/specs/drive-canyon-race.md, "The
 * start"): shops in orange light, three crooked landmarks among them, the old racers' saloon and their
 * bikes outside. Asked 2026-12-28: "Small shop orange light
 * and cluster at start of race improve. Old racers Saloon". Who stands where:
 * lib/art/space-canyon-start.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import {
  besideCanyon,
  CANYON_START,
  canyonEdge,
  canyonProfile,
  type Side,
} from '@/lib/art/space-canyon-land';
import { LOOKOUT, PARKED, ROUNDS, SALOON, SHOPS, shopOff } from '@/lib/art/space-canyon-start';
import { CampForge, parked, settleCamp, shop, tent } from './canyon-camp';
import { lookout, roundHouse, waterTank } from './canyon-landmarks';
import { beside, V } from './canyon-mine';
import { rounds } from './canyon-rounds';
import { saloon } from './canyon-saloon';
import { wagon } from './canyon-vans';
import { type Forge, halos, type Tone } from './copper';
import { AIR } from './mars-air';
import { later } from './slices';

/** Old boards and rust, warmer than the works. */
const TIMBER: Record<Tone, string> = {
  sand: '#a07a52',
  copper: '#7d4a2c',
  burnt: '#4d2f20',
  iron: '#241a15',
};
const turnOf = (side: Side) => (side > 0 ? 0 : Math.PI);
/** Lamps on wires from house to house on one side, never over the way. */
function wires(f: CampForge) {
  const posts = (side: Side) =>
    [
      ...SHOPS.filter((p) => p.side === side).map((p) => ({ s: p.s, off: shopOff(p), up: 8.5 })),
    ].sort((a, b) => a.s - b.s);
  for (const side of [1, -1] as const) {
    const all = posts(side).map((p) => {
      const [x, z] = besideCanyon(p.s, p.off - side * 3);
      return { s: p.s, at: V(x, canyonProfile(p.s, 0) + p.up, z) };
    });
    all.forEach((a, i) => {
      const b = all[i + 1];
      if (!b || b.s - a.s > 45) return;
      f.cable(a.at.toArray(), b.at.toArray(), 1.7, 0.08);
      const n = Math.round((b.s - a.s) / 2.6);
      for (let k = 1; k < n; k++) {
        const u = k / n;
        const p = a.at.clone().lerp(b.at, u);
        p.y -= 6.8 * u * (1 - u);
        f.shaft([0.16, 0.24, 0.4], [p.x, p.y - 0.4, p.z], 'neon', { seg: 6 });
        if (k % 3 === 1) f.lamp(p.x, p.y - 0.5, p.z, 11, 0.7, 2.4);
      }
    });
  }
}

export function startView(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  const lot = (name: string, build: (f: CampForge) => void) =>
    later(() => {
      const f = new CampForge(TIMBER);
      build(f);
      spills.push(...settleCamp(group, f, name));
    });
  lot('saloon', (f) =>
    beside(
      f,
      SALOON.s,
      canyonEdge(SALOON.s) + SALOON.out,
      1 + SALOON.lift,
      0,
      () => saloon(f),
      true,
    ),
  );
  lot('rounds', (f) => beside(f, ROUNDS.s, shopOff(ROUNDS), 0.6, 0.06, () => rounds(f), true));
  for (const side of [1, -1] as const)
    lot('shops', (f) => {
      const dyes = ['faded', 'beige', 'madder', 'linen'] as const;
      SHOPS.filter((p) => p.side === side).forEach((p, i) =>
        beside(f, p.s, shopOff(p), 0.6, turnOf(side) + 0.12 * Math.sin(p.seed), () => {
          if (p.kind === 'tank') waterTank(f, p.sign);
          else if (p.kind === 'round') roundHouse(f, p.sign);
          else if (p.kind) wagon(f, p.kind, p.seed, p.sign);
          else shop(f, p.wide, p.sign, dyes[i % 4], p.seed);
        }),
      );
    });
  lot('lookout', (f) =>
    beside(f, LOOKOUT.s, shopOff(LOOKOUT), 0, turnOf(LOOKOUT.side), () => lookout(f)),
  );
  lot('outside', (f) => {
    PARKED.forEach((b, i) =>
      beside(f, b.s, shopOff(b), 0.4, b.side * -b.turn, () => parked(f, b.colour, 20 + i)),
    );
    for (const [d, side, out, seed] of [[132, 1, 13, 4]] as const)
      beside(
        f,
        CANYON_START + d,
        side * (canyonEdge(CANYON_START + d) + out),
        0,
        turnOf(side),
        () => tent(f, 4, 5.8, seed),
      );
    wires(f);
  });
  later(() => group.add(halos(spills, AIR.uAirT)));
  return group;
}
