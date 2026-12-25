import { describe, expect, it } from 'vitest';
import {
  DOME_FLOOR,
  GATE_FOOT,
  gateCentre,
  gateSolids,
  insideSolid,
  MARS_ARCH,
  MARS_BLOCKS,
  MARS_BRIDGES,
  MARS_BUBBLES,
  MARS_COOLERS,
  MARS_DOMES,
  MARS_GATES,
  MARS_OUTCROP,
  MARS_PIPES,
  MARS_SKYWAYS,
  MARS_TOWERS,
  marsCitySolids,
  pipeLegs,
  pushOut,
  skywayEnds,
  solidAhead,
} from './mars-city';
import type { Vec3 } from './space';

const G = -320;

describe('the Mars city plan', () => {
  const solids = marsCitySolids(G);

  it('builds all five City tower designs, super tall, and smoking cooling towers', () => {
    expect(new Set(MARS_TOWERS.map((t) => t.kind)).size).toBe(5);
    for (const t of MARS_TOWERS) expect(t.h).toBeGreaterThan(400);
    expect(MARS_COOLERS.length).toBeGreaterThanOrEqual(3);
    expect(solids.filter((s) => s.tag === 'cooler')).toHaveLength(MARS_COOLERS.length);
  });

  it('leaves the arch gap open to fly through, under a solid deck', () => {
    const a = MARS_ARCH;
    // Through the gap, along x, at half its height.
    for (let x = a.x - a.depth; x <= a.x + a.depth; x += 10) {
      const p: Vec3 = [x, G + a.high / 2, a.z];
      expect(solids.some((s) => insideSolid(s, p, 4))).toBe(false);
    }
    // The deck above it is solid.
    expect(solids.some((s) => insideSolid(s, [a.x, G + a.high + a.deck / 2, a.z]))).toBe(true);
  });

  it('lets you fly under the viaduct between its pillars, and over it', () => {
    const v = MARS_BRIDGES[0];
    const x = (v.from[0] + v.to[0]) / 2 + v.every / 2;
    const z = v.from[1];
    expect(solids.some((s) => insideSolid(s, [x, G + v.y / 2, z], 4))).toBe(false);
    expect(solids.some((s) => insideSolid(s, [x, G + v.y, z]))).toBe(true);
    expect(solids.some((s) => insideSolid(s, [x, G + v.y + 40, z], 4))).toBe(false);
    expect(solids.filter((s) => s.tag === 'pillar').length).toBeGreaterThan(2);
  });

  it('runs every bridge from inside one building to inside another', () => {
    const inside = (p: Vec3) =>
      solids.some((s) => s.tag !== 'bridge' && s.tag !== 'pillar' && insideSolid(s, p));
    for (const b of MARS_BRIDGES)
      for (const [x, z] of [b.from, b.to]) expect(inside([x, G + b.y, z])).toBe(true);
  });

  it('hangs the sky bridges between towers, high up', () => {
    for (const b of MARS_BRIDGES.slice(1)) {
      expect(b.every).toBe(0);
      expect(b.y).toBeGreaterThan(300);
    }
  });

  it('fills the streets with blocks that stand clear of the towers, bridges and pipes', () => {
    expect(MARS_BLOCKS.length).toBeGreaterThan(60);
    const rest = solids.filter((s) => s.tag !== 'block');
    for (const b of MARS_BLOCKS) {
      for (const x of [-b.hx, 0, b.hx])
        for (const z of [-b.hz, 0, b.hz])
          for (const y of [2, b.h])
            expect(rest.some((s) => insideSolid(s, [b.x + x, G + y, b.z + z], 4))).toBe(false);
    }
    // A street to fly down between any two.
    for (const a of MARS_BLOCKS)
      for (const b of MARS_BLOCKS) {
        if (a === b) continue;
        const gap = Math.max(Math.abs(a.x - b.x) - a.hx - b.hx, Math.abs(a.z - b.z) - a.hz - b.hz);
        expect(gap).toBeGreaterThan(30);
      }
  });

  it('runs pipes on trestle legs', () => {
    for (const p of MARS_PIPES) expect(pipeLegs(p).length).toBeGreaterThan(0);
    expect(solids.filter((s) => s.tag === 'pipe').length).toBeGreaterThan(MARS_PIPES.length);
  });

  it('makes the factory solid: legs, reactor, tanks, chimneys, pump stations and pipelines', () => {
    const tags = new Set(solids.map((s) => s.tag));
    for (const t of ['vault', 'pumps', 'pier', 'reactor', 'tank', 'chimney', 'intake', 'pipeline'])
      expect(tags, t).toContain(t);
  });

  it('sets domes on the floor and bubbles floating above them', () => {
    const domes = solids.filter((s) => s.tag === 'dome');
    const bubbles = solids.filter((s) => s.tag === 'bubble');
    expect(domes).toHaveLength(MARS_DOMES.length);
    expect(bubbles).toHaveLength(MARS_BUBBLES.length);
    // Each dome's wall of windows is solid too, right round its foot.
    const floors = solids.filter((s) => s.tag === 'dome-floor');
    expect(floors).toHaveLength(MARS_DOMES.length);
    for (const [i, s] of floors.entries()) {
      if (s.kind !== 'column') throw new Error('a floor is a column');
      expect(s.r).toBeGreaterThan(MARS_DOMES[i].r);
      expect(s.y1 - s.y0).toBeCloseTo(MARS_DOMES[i].r * DOME_FLOOR);
    }
    for (const b of MARS_BUBBLES) {
      const under = MARS_DOMES.some(
        (d) => Math.hypot(d.x - b.pos[0], d.z - b.pos[2]) < d.r && b.pos[1] - b.r > d.r,
      );
      expect(under).toBe(true);
    }
  });

  it('pushes a point out of a box, a column and a ball by the nearest way', () => {
    const box = {
      kind: 'box' as const,
      min: [0, 0, 0] as Vec3,
      max: [10, 10, 10] as Vec3,
      tag: 't',
    };
    expect(pushOut(box, [20, 5, 5], 1)).toBeNull();
    const out = pushOut(box, [9.5, 5, 5], 1);
    expect(out?.[0]).toBeGreaterThan(11);
    const col = { kind: 'column' as const, x: 0, z: 0, r: 5, y0: 0, y1: 100, tag: 'c' };
    const side = pushOut(col, [3, 50, 0], 1) as Vec3;
    expect(Math.hypot(side[0], side[2])).toBeGreaterThan(6);
    const top = pushOut(col, [0, 99.5, 0], 1) as Vec3;
    expect(top[1]).toBeGreaterThan(101);
    const ball = { kind: 'ball' as const, pos: [0, 0, 0] as Vec3, r: 10, tag: 'b' };
    const b = pushOut(ball, [0, 5, 0], 2) as Vec3;
    expect(b[1]).toBeGreaterThan(12);
  });

  it('sees a tower on the line ahead, and nothing on a clear line', () => {
    const t = MARS_TOWERS[0];
    const hit = solidAhead(solids, [t.x - 120, G + 100, t.z], [1, 0, 0], 140, 10);
    expect(hit?.tag).toBe(t.kind);
    expect(solidAhead(solids, [0, 2000, 0], [1, 0, 0], 140, 10)).toBeNull();
  });

  it('stands one great gate of each make, open in the middle, solid round the ring, on a foot', () => {
    expect(MARS_GATES.map((g) => g.kind)).toEqual(['stone', 'forged', 'metal']);
    for (const g of MARS_GATES) {
      const own = gateSolids(g, G);
      const c = gateCentre(g, G);
      expect(c[1]).toBe(G + GATE_FOOT + g.thick + g.r);
      // The opening is clear right out to near its edge.
      const side: Vec3 = [Math.cos(g.yaw), 0, -Math.sin(g.yaw)];
      for (const k of [0, 0.5, 0.85]) {
        const p: Vec3 = [c[0] + side[0] * g.r * k, c[1], c[2] + side[2] * g.r * k];
        expect(own.some((s) => insideSolid(s, p))).toBe(false);
        expect(own.some((s) => insideSolid(s, [c[0], c[1] + g.r * k, c[2]]))).toBe(false);
      }
      // The ring itself is solid all the way round, and the foot under it.
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const R = g.r + g.thick / 2;
        const p: Vec3 = [
          c[0] + side[0] * Math.cos(a) * R,
          c[1] + Math.sin(a) * R,
          c[2] + side[2] * Math.cos(a) * R,
        ];
        expect(own.some((s) => insideSolid(s, p))).toBe(true);
      }
      expect(own.some((s) => insideSolid(s, [g.x, G + 4, g.z]))).toBe(true);
      // All of it is part of the city's solids, and clear of every other building.
      expect(solids.filter((s) => s.tag === `gate-${g.kind}`)).toHaveLength(own.length);
      const others = solids.filter((s) => !s.tag.startsWith('gate-'));
      expect(others.some((s) => insideSolid(s, c, g.r + g.thick))).toBe(false);
    }
  });

  it('joins towers with glass skyways you bump into, and stands an outcrop clear of the rest', () => {
    for (const w of MARS_SKYWAYS) {
      const [p, q] = skywayEnds(w);
      expect(w.y).toBeLessThan(Math.min(MARS_TOWERS[w.a].h, MARS_TOWERS[w.b].h));
      const mid: Vec3 = [(p[0] + q[0]) / 2, G + w.y, (p[2] + q[2]) / 2];
      expect(solids.some((s) => s.tag === 'skyway' && insideSolid(s, mid))).toBe(true);
      // Above and below the skyway it is open.
      for (const dy of [-30, 30])
        expect(
          solids.some((s) => s.tag === 'skyway' && insideSolid(s, [mid[0], mid[1] + dy, mid[2]])),
        ).toBe(false);
    }
    const o = MARS_OUTCROP;
    expect(solids.some((s) => s.tag === 'outcrop' && insideSolid(s, [o.x, G + o.h / 2, o.z]))).toBe(
      true,
    );
    const others = solids.filter((s) => !s.tag.startsWith('outcrop'));
    expect(others.some((s) => insideSolid(s, [o.x, G + o.h / 2, o.z], o.hx + 40))).toBe(false);
  });
});
