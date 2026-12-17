import { describe, expect, it } from 'vitest';
import {
  CHINATOWN_SHORE,
  CORE_REACH,
  chinatownShore,
  lifeOf,
  NOVA_LAYOUT,
  NOVA_SPIRAL,
  novaCore,
  novaCoreThreads,
  novaPipesBetween,
  novaTowersBetween,
  novaTrack,
  novaWorksBetween,
  sectionAt,
} from '@/lib/art/nova-city';
import { frameAt, heightAt, NOVA_CHANNELS, NOVA_LAP, novaPipe } from '@/lib/art/track';

/** The road sampled every 5 m over two laps: where every block must stay clear of. */
const t = novaTrack();
const road = Array.from({ length: (NOVA_LAP * 2) / 5 }, (_, i) => frameAt(t, i * 5));
const nearestRoad = (x: number, y: number) =>
  Math.min(...road.map((f) => Math.hypot(x - f.x, y - f.y) - f.half));

describe('Nova City round its road (docs/specs/drive-nova-city.md, step 2)', () => {
  it('reads its story by section: ruin, works, waking, alive', () => {
    expect(sectionAt(500)).toBe('crossing');
    expect(sectionAt(1500)).toBe('ruins');
    expect(sectionAt(3000)).toBe('works');
    expect(sectionAt(5000)).toBe('waking');
    expect(sectionAt(7000)).toBe('alive');
    expect(sectionAt(NOVA_LAP + 1500)).toBe('ruins');
    expect(lifeOf('ruins')).toBe('ruin');
    expect(lifeOf('alive')).toBe('alive');
  });

  it('stands towers both sides, clear of every stretch of road, the same every time', () => {
    const towers = novaTowersBetween(0, NOVA_LAP);
    expect(towers).toEqual(novaTowersBetween(0, NOVA_LAP));
    expect(towers.length).toBeGreaterThan(120);
    for (const p of towers) {
      expect(nearestRoad(p.a, p.b) - Math.hypot(p.w, p.d)).toBeGreaterThan(NOVA_LAYOUT.CLEAR);
    }
  }, 60_000);

  it('builds the city ruin to life along the lap, and leaves the spiral open', () => {
    const towers = novaTowersBetween(0, NOVA_LAP);
    const lifeIn = (a: number, b: number) =>
      towers.filter((p) => {
        const q = road.findIndex((f) => Math.hypot(p.a - f.x, p.b - f.y) < 400);
        return q * 5 >= a && q * 5 < b;
      });
    const ruins = lifeIn(1100, 2400);
    expect(ruins.length).toBeGreaterThan(10);
    expect(ruins.filter((p) => p.life === 'ruin').length / ruins.length).toBeGreaterThan(0.6);
    expect(towers.some((p) => p.broken > 0)).toBe(true);
    expect(towers.some((p) => p.life === 'alive' && p.crown)).toBe(true);
    for (const p of towers.filter((q) => q.broken > 0)) expect(p.life).toBe('ruin');
    // Nothing stands inside the spiral's loops: that is the core's.
    const c = novaCore();
    for (const p of towers) expect(Math.hypot(p.a - c.x, p.b - c.y)).toBeGreaterThan(60);
    // The road goes on: the next lap's spiral, and its core, stand somewhere new.
    const c2 = novaCore(1);
    expect(Math.hypot(c2.x - c.x, c2.y - c.y)).toBeGreaterThan(500);
    for (const p of novaTowersBetween(NOVA_LAP, NOVA_LAP * 2)) {
      expect(Math.hypot(p.a - c2.x, p.b - c2.y)).toBeGreaterThan(60);
    }
  }, 60_000);

  it('lines the works with factories both sides, dead then working, kinds as on the lake', () => {
    const w = novaWorksBetween(0, NOVA_LAP);
    expect(w.length).toBeGreaterThan(8);
    expect(w).toEqual(novaWorksBetween(0, NOVA_LAP));
    for (const f of w) {
      expect(nearestRoad(f.a, f.b) - Math.hypot(f.w, f.d)).toBeGreaterThan(NOVA_LAYOUT.CLEAR);
    }
    expect(w.some((f) => f.working)).toBe(true);
    expect(w.some((f) => !f.working)).toBe(true);
    expect(w.filter((f) => f.kind === 'electric').length).toBe(1);
    expect(w.some((f) => f.kind === 'flare')).toBe(true);
    expect(w.some((f) => f.kind === 'wheel')).toBe(true);
    for (const f of w.filter((q) => q.kind === 'wheel')) expect(f.working).toBe(false);
  });

  it('crosses pipes over the road through the works, clear above it', () => {
    const pipes = novaPipesBetween(0, NOVA_LAP);
    expect(pipes.length).toBeGreaterThan(8);
    for (const p of pipes) {
      const mx = (p.x0 + p.x1) / 2;
      const my = (p.y0 + p.y1) / 2;
      // Its middle over the road, high enough to pass under on the bank.
      const i = road.findIndex((f) => Math.hypot(mx - f.x, my - f.y) < 2);
      expect(i).toBeGreaterThanOrEqual(0);
      const s = i * 5;
      expect(sectionAt(s)).toBe('works');
      expect(p.z - p.r - heightAt(t, s, 0)).toBeGreaterThan(NOVA_LAYOUT.PIPE_OVER - 6);
    }
  });

  it('hangs the Nova core at the heart of the closing spiral, high over its top', () => {
    const c = novaCore();
    let top = -1e9;
    let far = 0;
    for (let s = NOVA_SPIRAL.from; s <= NOVA_SPIRAL.to; s += 10) {
      const f = frameAt(t, s);
      top = Math.max(top, heightAt(t, s, 0));
      far = Math.max(far, Math.hypot(f.x - c.x, f.y - c.y));
    }
    expect(c.z).toBeGreaterThan(top + 40);
    // Inside the loops: every point of the spiral is within reach of its middle.
    expect(far).toBeLessThan(600);
    // Its threads reach living towers round it.
    const th = novaCoreThreads();
    expect(th.length).toBeGreaterThan(0);
    expect(th.length).toBeLessThanOrEqual(CORE_REACH.THREADS);
    for (const p of th) {
      expect(p.life).not.toBe('ruin');
      expect(Math.hypot(p.a - c.x, p.b - c.y)).toBeLessThan(CORE_REACH.REACH);
    }
  });
});

describe('Nova City channels (2026-12-13: "the rivers … half pipes … sewer")', () => {
  it('runs a river canal over the crossing and a sewer under the city, curved both sides', () => {
    for (const [a, b, r] of NOVA_CHANNELS) {
      const mid = (a + b) / 2;
      expect(novaPipe(mid)).toBe(r);
      expect(novaPipe(NOVA_LAP + mid)).toBe(r);
      const f = frameAt(t, mid);
      // The ground past the edge rises up the pipe, both sides.
      for (const side of [1, -1]) {
        expect(heightAt(t, mid, side * (f.half + r * 0.8))).toBeGreaterThan(
          heightAt(t, mid, side * f.half) + 4,
        );
      }
    }
    expect(novaPipe(3000)).toBe(0);
    expect(sectionAt(NOVA_CHANNELS[1][0] + 100)).toBe('waking');
  });
});

describe('Chinatown behind you (docs/specs/drive-nova-city.md, step 6)', () => {
  const shore = chinatownShore();
  const f0 = frameAt(t, 0);
  /** How far behind the start, and across its line, a point lies. */
  const behind = (x: number, y: number) =>
    -((x - f0.x) * Math.cos(f0.h) + (y - f0.y) * Math.sin(f0.h));
  const across = (x: number, y: number) =>
    -(x - f0.x) * Math.sin(f0.h) + (y - f0.y) * Math.cos(f0.h);

  it('stands across the water behind the start, along the shore either side', () => {
    expect(shore.towers.length).toBeGreaterThan(60);
    for (const p of shore.towers) {
      expect(behind(p.a, p.b)).toBeGreaterThan(CHINATOWN_SHORE.FRONT - 1);
      expect(behind(p.a, p.b)).toBeLessThan(
        CHINATOWN_SHORE.FRONT + CHINATOWN_SHORE.ROW + CHINATOWN_SHORE.DEPTH + 30,
      );
      expect(Math.abs(across(p.a, p.b))).toBeLessThan(CHINATOWN_SHORE.ALONG + 30);
    }
    const left = shore.towers.filter((p) => across(p.a, p.b) > 200).length;
    const right = shore.towers.filter((p) => across(p.a, p.b) < -200).length;
    expect(left).toBeGreaterThan(10);
    expect(right).toBeGreaterThan(10);
  });

  it("is low shophouses on the water's edge and taller towers behind, all alive", () => {
    const front = shore.towers.filter(
      (p) => behind(p.a, p.b) < CHINATOWN_SHORE.FRONT + CHINATOWN_SHORE.ROW,
    );
    const back = shore.towers.filter(
      (p) => behind(p.a, p.b) >= CHINATOWN_SHORE.FRONT + CHINATOWN_SHORE.ROW,
    );
    expect(front.length).toBeGreaterThan(30);
    expect(back.length).toBeGreaterThan(20);
    expect(Math.max(...front.map((p) => p.h))).toBeLessThanOrEqual(CHINATOWN_SHORE.LOW[1]);
    expect(Math.min(...back.map((p) => p.h))).toBeGreaterThanOrEqual(CHINATOWN_SHORE.HIGH[0]);
    expect(shore.towers.every((p) => p.life === 'alive' && p.broken === 0)).toBe(true);
  });

  it('strings red lanterns along the front, in front of the shophouses', () => {
    expect(shore.lanterns.length).toBeGreaterThan(100);
    for (const l of shore.lanterns) {
      expect(behind(l.x, l.y)).toBeLessThan(CHINATOWN_SHORE.FRONT);
      expect(l.z).toBeGreaterThan(5);
      expect(l.z).toBeLessThanOrEqual(CHINATOWN_SHORE.LANTERN_Z);
    }
  });

  it('keeps clear of the road on every lap that may come back past it', () => {
    for (const p of shore.towers)
      expect(nearestRoad(p.a, p.b) - Math.hypot(p.w, p.d)).toBeGreaterThan(NOVA_LAYOUT.CLEAR);
  });
});
