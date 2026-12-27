import { describe, expect, it } from 'vitest';
import {
  BUTTE_SHAPES,
  BUTTES,
  beside,
  CAMPS,
  COURSE,
  COURSE_CLEAR,
  COURSE_LENGTH,
  COURSE_STEP,
  campSolids,
  courseAt,
  GATES,
  gateFeet,
  HOT,
  HOT_OFF,
  HOT_WELLS,
  hotAt,
  JUMPS,
  LAKE,
  lakeAt,
  leanAt,
  MINES,
  mineSolids,
  nearCourse,
  onCourse,
  PLAIN,
  PLAIN_H,
  PLAIN_W,
  plainHeights,
  RALLY_GATES,
  rallyFloor,
  rallySolids,
  WAY_HALF,
} from './space-rally-land';

/** How far before a jump's crest its face begins (m). */
const JUMP_UP = 125;

describe('the loop', () => {
  it('is closed, with evenly spaced points', () => {
    expect(COURSE_LENGTH).toBeGreaterThan(5000);
    COURSE.forEach(([x, z], i) => {
      const [nx, nz] = COURSE[(i + 1) % COURSE.length];
      const d = Math.hypot(nx - x, nz - z);
      expect(d).toBeGreaterThan(COURSE_STEP * 0.5);
      expect(d).toBeLessThan(COURSE_STEP * 1.6);
    });
  });

  it('gives a place and a heading along it, and wraps round', () => {
    const a = courseAt(500);
    const b = courseAt(510);
    expect(Math.sin(a.yaw) * (b.x - a.x) + Math.cos(a.yaw) * (b.z - a.z)).toBeGreaterThan(8);
    const round = courseAt(500 + COURSE_LENGTH);
    expect(round.x).toBeCloseTo(a.x);
    expect(round.z).toBeCloseTo(a.z);
  });

  it('finds how far along and how far off you are', () => {
    const c = courseAt(1200);
    const at = nearCourse(c.x + Math.cos(c.yaw) * 40, c.z - Math.sin(c.yaw) * 40);
    expect(Math.abs(at.s - 1200)).toBeLessThan(20);
    expect(at.off).toBeGreaterThan(30);
    expect(at.off).toBeLessThan(45);
  });
});

describe('what stands on the plain', () => {
  it('keeps the way clear of rock and of domes', () => {
    expect(BUTTES.length).toBeGreaterThan(50);
    for (const b of BUTTES) {
      expect(nearCourse(b.x, b.z).off - b.r).toBeGreaterThan(COURSE_CLEAR * 0.6);
      expect(b.shape).toBeLessThan(BUTTE_SHAPES);
    }
    expect(CAMPS).toHaveLength(5);
    for (const c of CAMPS) {
      expect(nearCourse(c.x, c.z).off).toBeGreaterThan(100);
      expect(lakeAt(c.x, c.z)).toBe(0);
    }
  });

  it('spreads its gates round the loop', () => {
    expect(GATES).toHaveLength(RALLY_GATES);
    for (const g of GATES) expect(nearCourse(g.x, g.z).off).toBeLessThan(6);
    // The start is the widest.
    expect(GATES[0].half).toBeGreaterThan(GATES[1].half);
  });

  it('makes every butte, camp and tower solid', () => {
    expect(rallySolids(-320).length).toBeGreaterThanOrEqual(BUTTES.length);
    const camps = campSolids(-320);
    expect(camps.filter((s) => s.tag === 'rally-camp')).toHaveLength(CAMPS.length);
    expect(camps.filter((s) => s.tag === 'rally-start')).toHaveLength(2);
    expect(camps.filter((s) => s.tag === 'rally-gate')).toHaveLength((RALLY_GATES - 1) * 2);
    expect(camps.filter((s) => s.tag === 'rally-well')).toHaveLength(HOT_WELLS.length);
  });

  it('stands the feet of its gates outside the way through, clear of rock and camps', () => {
    for (const g of GATES.slice(1))
      for (const [x, , z] of gateFeet(g)) {
        expect(Math.hypot(x - g.x, z - g.z)).toBeGreaterThan(g.half + 8);
        for (const b of BUTTES) expect(Math.hypot(x - b.x, z - b.z)).toBeGreaterThan(b.r + 6);
        for (const c of CAMPS) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.size + 8);
      }
  });
});

describe('the mines', () => {
  it('stand on level ground, clear of the way, the rock, the lake and each other', () => {
    expect(new Set(MINES.map((m) => m.kind)).size).toBe(6);
    for (const m of MINES) {
      expect(nearCourse(m.x, m.z).off - m.r).toBeGreaterThan(WAY_HALF + 20);
      expect(lakeAt(m.x, m.z)).toBe(0);
      for (const b of BUTTES) expect(Math.hypot(b.x - m.x, b.z - m.z)).toBeGreaterThan(b.r);
      for (const o of [...MINES, ...CAMPS])
        if (o !== m) expect(Math.hypot(o.x - m.x, o.z - m.z)).toBeGreaterThan(m.r + 30);
      const y = rallyFloor(m.x, m.z);
      for (let a = 0; a < 6; a++) {
        const [x, z] = [m.x + Math.cos(a) * m.r * 0.6, m.z + Math.sin(a) * m.r * 0.6];
        expect(Math.abs(rallyFloor(x, z) - y)).toBeLessThan(6);
      }
    }
  });

  it('are solid, and nothing of them reaches the way', () => {
    const solids = mineSolids(-320);
    expect(solids.length).toBeGreaterThan(MINES.length);
    for (const s of solids) {
      if (s.kind !== 'column') throw new Error('a column');
      expect(nearCourse(s.x, s.z).off - s.r).toBeGreaterThan(WAY_HALF + 10);
      expect(s.y1).toBeGreaterThan(-320 + rallyFloor(s.x, s.z));
    }
  });
});

describe('the magma beside the track', () => {
  const place = (s: number, off: number) => {
    const c = courseAt(s);
    return [c.x + Math.cos(c.yaw) * off, c.z - Math.sin(c.yaw) * off] as const;
  };

  it('knows which side of the track you are on', () => {
    for (const off of [-60, 60]) {
      const at = onCourse(...place(3000, off));
      expect(Math.sign(at.off)).toBe(Math.sign(off));
      expect(Math.abs(at.off)).toBeCloseTo(60, -1);
    }
  });

  it('is molten in its middle, dry on the track and gone past its ends', () => {
    for (const h of HOT) {
      const mid = (h.from + h.to) / 2;
      expect(hotAt(mid, h.side * HOT_OFF)).toBeLessThan(-5);
      expect(hotAt(h.from - 40, h.side * HOT_OFF)).toBeGreaterThan(0);
      for (let s = h.from; s <= h.to; s += 10)
        for (const off of [-WAY_HALF, 0, WAY_HALF]) expect(hotAt(s, off)).toBeGreaterThan(5);
    }
  });

  it('lies clear of rock, camps, gates and the lake', () => {
    const hot = (x: number, z: number) => {
      const c = onCourse(x, z);
      return hotAt(c.s, c.off);
    };
    for (const h of HOT)
      for (let s = h.from + 20; s < h.to; s += 20) {
        const [x, z] = place(s, h.side * HOT_OFF);
        expect(lakeAt(x, z)).toBe(0);
        for (const b of BUTTES) expect(Math.hypot(x - b.x, z - b.z)).toBeGreaterThan(b.r);
      }
    for (const c of CAMPS) expect(hot(c.x, c.z)).toBeGreaterThan(c.size * 0.8);
    for (const g of GATES.slice(1))
      for (const [x, , z] of gateFeet(g)) expect(hot(x, z)).toBeGreaterThan(8);
    for (const w of HOT_WELLS) expect(hot(w.x, w.z)).toBeLessThan(0);
  });
});

describe('the sand', () => {
  it('is worked out once, a height for every corner', () => {
    expect(plainHeights()).toHaveLength(PLAIN_W * PLAIN_H);
    expect(plainHeights()).toBe(plainHeights());
  });

  it('is never under the old desert, and is flat 0 off the plain', () => {
    expect(rallyFloor(PLAIN.x1 + 100, 0)).toBe(0);
    expect(rallyFloor(0, 0)).toBe(0);
    for (let s = 0; s < COURSE_LENGTH; s += 250) {
      const c = courseAt(s);
      expect(rallyFloor(c.x, c.z)).toBeGreaterThan(0);
    }
  });

  it('meets itself at the corners of its cells: no steps', () => {
    const c = courseAt(700);
    for (let i = 0; i < 60; i++) {
      const step = Math.abs(rallyFloor(c.x + i, c.z) - rallyFloor(c.x + i + 1, c.z));
      expect(step).toBeLessThan(1.5);
    }
  });

  it('rises to a dune and drops off behind it', () => {
    for (const j of JUMPS) {
      const at = (d: number) => rallyFloor(j.x + Math.sin(j.yaw) * d, j.z + Math.cos(j.yaw) * d);
      // Over the lie of the hill it stands on, face and back.
      expect(at(0)).toBeGreaterThan((at(-JUMP_UP) * 45 + at(45) * JUMP_UP) / (JUMP_UP + 45) + 4);
      expect(at(0)).toBeGreaterThan(at(45) + 3);
    }
  });

  it('climbs and drops along the way, by tens of metres', () => {
    const ys = Array.from({ length: COURSE_LENGTH / 10 }, (_, i) => {
      const c = courseAt(i * 10);
      return rallyFloor(c.x, c.z);
    });
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(50);
    // Steep enough to feel, never a wall.
    const steep = ys.map((y, i) => Math.abs(ys[(i + 1) % ys.length] - y) / 10);
    expect(steep.filter((v) => v > 0.08).length).toBeGreaterThan(ys.length / 4);
    expect(Math.max(...steep)).toBeLessThan(0.55);
  });

  it('banks its bends: the outside is the high side', () => {
    let banked = 0;
    for (let s = 0; s < COURSE_LENGTH; s += 20) {
      if (Math.abs(leanAt(s)) < 0.2 || lakeAt(courseAt(s).x, courseAt(s).z) > 0) continue;
      const [a, b] = [courseAt(s - 60).yaw, courseAt(s + 60).yaw];
      const turn = Math.atan2(Math.sin(b - a), Math.cos(b - a));
      expect(Math.sign(leanAt(s))).toBe(-Math.sign(turn));
      banked++;
    }
    expect(banked).toBeGreaterThan(30);
    expect(leanAt(COURSE_LENGTH + 40)).toBeCloseTo(leanAt(40), 6);
    // At the bend after the straight you ride well tilted.
    const [low, high] = [-30, 30].map((off) => {
      const p = beside(2620, off);
      return rallyFloor(p.x, p.z);
    });
    expect(high - low).toBeGreaterThan(12);
  });

  it('holds a lake shallow enough to drive through', () => {
    expect(lakeAt(LAKE.x, LAKE.z)).toBe(1);
    expect(lakeAt(LAKE.x + LAKE.rx + 1, LAKE.z)).toBe(0);
    const depth = LAKE.level - rallyFloor(LAKE.x, LAKE.z);
    expect(depth).toBeGreaterThan(0.5);
    expect(depth).toBeLessThan(2);
  });
});
