import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Fighter, newDuel, press, REST, stepDuel } from '@/lib/art/blade-duel';
import {
  BACKWARD,
  COWBOY,
  EASY,
  FLIPS,
  guardPose,
  LAND,
  LAUNCH,
  MOVES,
  type MoveId,
  OPEN,
  POWER,
  PROWL,
  RISE,
  RUN,
  SPREAD,
} from '@/lib/art/blade-moves';
import { DuelBody, movement, SIZE } from './body';

const DT = 1 / 60;
const pad = { ...REST, view: Math.PI };

describe('the fighters’ bodies', () => {
  it('puts Lantern in the suit he wears everywhere, and nobody else', () => {
    const parts = (b: DuelBody) => {
      const found: string[] = [];
      b.group.traverse((o) => {
        if (o.userData.part) found.push(o.userData.part);
      });
      return found;
    };
    const lantern = parts(new DuelBody('you'));
    for (const part of ['greave', 'gauntlet'])
      expect(lantern.filter((p) => p === part)).toHaveLength(2);
    expect(parts(new DuelBody('guard'))).not.toContain('greave');
  });

  it('is in the movement each act asks for', () => {
    const { you } = newDuel();
    const still = {
      tail: null,
      since: 0,
      swing: null,
      clock: 0,
      ahead: 0,
      knee: false,
      running: false,
      power: null,
      next: 0,
      idle: 0,
      done: false,
      manner: null,
      rounds: 0,
      rate: 0,
      gesture: null,
      flourish: 0,
      rest: 0,
    };
    const now = (o: Partial<Fighter>, near = true, m = still) =>
      movement({ ...you, ...o }, near, m);
    const pose = (...a: Parameters<typeof now>) => now(...a)[1](0);
    expect(pose({}, false)).toBe(EASY);
    expect(now({})[0]).toBe('ready');
    expect(now({}, true, { ...still, swing: 1 } as never)[0]).toBe('swing');
    // The rest of a cut plays on, by the same name, once you are free.
    const cut = now({ act: 'strike', move: 'cut2' })[0];
    expect(now({}, true, { ...still, tail: 'cut2' } as never)[0]).toBe(cut);
    expect(now({ act: 'strike', move: 'cut2', stopped: true })[0]).not.toBe(cut);
    expect(pose({ act: 'guard', against: 'cut1' })).toBe(guardPose('cut1'));
    expect(pose({ act: 'open' })).toBe(OPEN);
    expect(now({ act: 'open', drunk: 1 })[0]).toBe('drunk');
    expect(now({ act: 'free', blind: 2, drunk: 1 })[0]).toBe('drunk blind');
    expect(pose({ act: 'air', t: 0.05 })).toBe(LAUNCH);
    expect(pose({ act: 'air', t: 0.3 })).toBe(RISE);
    // One flip, two, three: each its own way.
    for (const turns of [1, 2, 3])
      expect(pose({ act: 'air', turns, spinTo: 6 * turns })).toBe(FLIPS[turns - 1]);
    expect(new Set(FLIPS).size).toBe(3);
    expect(pose({ act: 'air', turns: 1, spinTo: -6 })).toBe(BACKWARD);
    // It opens out before the turn is quite over, and may come down on one knee.
    expect(pose({ act: 'air', turns: 1, spin: 5.8, spinTo: 6 })).toBe(SPREAD);
    expect(pose({}, true, { ...still, knee: true })).toBe(LAND);
    expect(pose({}, false, { ...still, running: true })).toBe(RUN);
    expect(pose({}, false, { ...still, manner: 'cowboy' } as never)).toBe(COWBOY);
    expect(pose({}, true, { ...still, manner: 'prowl' } as never)).toBe(PROWL);
    // Locked, the one winning leans over the other.
    expect(pose({ act: 'lock', press: 0.8 }).lean).toBeGreaterThan(
      pose({ act: 'lock', press: -0.8 }).lean,
    );
  });

  it('takes up one held pose after another while there is room, and none close to a foe', () => {
    for (const [skin, kind] of [
      ['you', 'you'],
      ['rival', 'rival'],
    ] as const) {
      const b = new DuelBody(skin);
      const f = { ...newDuel().you, kind };
      const seen = new Set<string>();
      const m = (b as unknown as { middle: Parameters<typeof movement>[2] }).middle;
      for (let i = 0; i < 60 * 24; i++) {
        f.t += DT;
        b.update(f, DT, 6);
        if (m.power) seen.add(movement(f, true, m)[0]);
      }
      expect(seen.size).toBe(POWER[kind].length);
      b.update(f, DT, 2.5);
      expect(m.power).toBeNull();
      b.dispose();
    }
  });

  it('makes a gesture as it steps back, another the next time, and drops it at once to cut', () => {
    const b = new DuelBody('you');
    const f = { ...newDuel().you, yaw: 0, vel: [0, -3] as [number, number] };
    const m = (b as unknown as { middle: Parameters<typeof movement>[2] }).middle;
    const back = (secs: number) => {
      const seen = new Set<string>();
      for (let t = 0; t < secs; t += DT) {
        f.t += DT;
        f.pos = [0, f.pos[1] - 3 * DT];
        b.update(f, DT, 4);
        if (m.gesture) seen.add(movement(f, true, m)[0]);
      }
      return seen;
    };
    expect(back(9).size).toBeGreaterThan(1);
    // Until one is on again.
    for (let i = 0; i < 300 && !m.gesture; i++) back(DT);
    expect(m.gesture).not.toBeNull();
    f.act = 'strike';
    f.t = 0;
    b.update(f, DT, 4);
    expect(m.gesture).toBeNull();
    // Too close there is no time for it.
    f.act = 'free';
    for (let i = 0; i < 240; i++) b.update(f, DT, 1.6);
    expect(m.gesture).toBeNull();
    b.dispose();
  });

  it('bends back when blades meet in the air, folds going over, and lands low', () => {
    const { you } = newDuel();
    const at = (o: Partial<Fighter>) =>
      movement({ ...you, act: 'blown', hold: 1, spin1: -6.28, ...o }, true, {
        tail: null,
      } as never)[1](0);
    expect(at({ t: -0.05 }).lean).toBeGreaterThan(0.2);
    expect(at({ t: 0.1 }).lean).toBeLessThan(-0.5);
    expect(at({ t: 0.5 }).tuck).toBeGreaterThan(0.8);
    expect(at({ t: 0.5, spin1: 0 }).tuck).toBeLessThan(0.5);
    expect(at({ act: 'free', skid: 0.4 }).drop).toBeGreaterThan(0.5);
  });

  it.each([
    ['drifter', 'cowboy'],
    ['sneak', 'prowl'],
    ['hunter', 'cowboy'],
    ['stalker', 'prowl'],
    ['you', null],
    ['rival', null],
    ['guard', null],
  ] as const)('%s walks its own way with room for it, and not next to somebody', (skin, manner) => {
    const b = new DuelBody(skin);
    const f = newDuel().you;
    const go = (gap: number) => {
      f.vel = [0, 2];
      f.yaw = 0;
      for (let t = 0; t < 1; t += DT) {
        f.pos = [f.pos[0], f.pos[1] + 2 * DT];
        b.update(f, DT, gap);
      }
      return b.manner;
    };
    expect(go(8)).toBe(manner);
    expect(go(2)).toBeNull();
  });

  it.each([
    'you',
    'guard',
    'rival',
    'drifter',
    'sneak',
    'hunter',
    'stalker',
  ] as const)('keeps both fists of %s on the hilt', (skin) => {
    const d = newDuel();
    const b = new DuelBody(skin);
    const f = d.you;
    let worst = 0;
    let where = '';
    const run = (secs: number, gap: number, name: string) => {
      for (let t = 0; t < secs; t += DT) {
        f.t += DT;
        b.update(f, DT, gap);
        const slip = Math.max(...b.slip());
        if (slip > worst) {
          worst = slip;
          where = name;
        }
      }
    };
    run(0.5, 2, 'ready');
    for (const id of Object.keys(MOVES) as MoveId[]) {
      Object.assign(f, { act: 'strike', move: id, t: 0, from: [0, f.from[1] + 1] });
      run(MOVES[id].time, 2, id);
      Object.assign(f, { act: 'free', t: 0 });
      run(0.5, 2, `after ${id}`);
      Object.assign(f, { act: 'guard', t: 0, against: id });
      run(0.3, 2, `guard ${id}`);
    }
    Object.assign(f, { act: 'free', t: 0 });
    run(3, 6, 'swinging');
    for (const act of ['reel', 'lock', 'air'] as const) {
      Object.assign(f, { act, t: 0 });
      run(0.4, 2, act);
    }
    expect(worst, where).toBeLessThan(0.02);
    b.dispose();
  });

  it('comes down from a double flip on one knee, a hand on the floor, and gets up', () => {
    const d = newDuel(0, () => 0.99);
    d.foes.length = 0;
    const b = new DuelBody('you');
    let low = 9;
    let head = 0;
    const step = () => b.update(d.you, stepDuel(d, pad, DT), 99);
    for (let i = 0; i < 260; i++) {
      if (i === 60 || i === 72 || i === 84) press(d, 'jump');
      step();
      if (d.you.act === 'free' && i > 100 && d.you.landed < 0.45) low = Math.min(low, b.palm().y);
      head = b.edges[0].base.y;
    }
    expect(low).toBeLessThan(0.3);
    expect(b.palm().y).toBeGreaterThan(0.6);
    expect(head).toBeGreaterThan(0.6);
    b.dispose();
  });

  it('carries the marks of blows until it is made new', () => {
    const b = new DuelBody('guard');
    b.update(newDuel().you, DT, 2);
    const [up, out] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
    b.mark(up, out, new THREE.Color(1, 0.6, 0.2), 0, false);
    b.mark(up, out, new THREE.Color(1, 0.6, 0.2), 0.5, true);
    expect(b.marked).toHaveLength(2);
    b.fresh();
    expect(b.marked).toHaveLength(0);
    b.dispose();
  });

  it('raises a foot to kick, and stands on it again', () => {
    const b = new DuelBody('guard');
    const { you } = newDuel();
    const foot = () => {
      const { parts } = (b as unknown as { legs: { parts: THREE.Object3D[] }[] }).legs[1];
      return parts[3].position.y;
    };
    for (let i = 0; i < 40; i++) b.update(you, DT, 2);
    const floor = foot();
    expect(b.leg()).toBeNull();
    Object.assign(you, { act: 'strike', move: 'kick', t: 0 });
    for (; you.t < MOVES.kick.hit; you.t += DT) b.update(you, DT, 2);
    expect(foot()).toBeGreaterThan(floor + 0.7);
    // The streak behind it runs from the knee to the foot.
    const leg = b.leg();
    expect(leg?.tip.y).toBeGreaterThan(0.7);
    expect(leg?.tip.distanceTo(leg.base)).toBeGreaterThan(0.3);
    // Broken off in the middle, it comes down in a moment, but not at once.
    Object.assign(you, { act: 'free', t: 0, stopped: true });
    b.update(you, DT, 2);
    for (let i = 0; i < 90; i++) b.update(you, DT, 2);
    expect(foot()).toBeLessThan(floor + 0.15);
    expect(b.leg()).toBeNull();
    b.dispose();
  });

  it('starts the light right above the fist', () => {
    const b = new DuelBody('you');
    const { you } = newDuel();
    for (let i = 0; i < 40; i++) b.update(you, DT, 2);
    const fist = b.group.getObjectByName('upper hand')?.getWorldPosition(new THREE.Vector3());
    expect(fist && b.edges[0].base.distanceTo(fist)).toBeLessThan(0.17);
    b.dispose();
  });

  it('lights its blade and sweeps it fast through a cut', () => {
    const d = newDuel(0, () => 0.99);
    const b = new DuelBody('you');
    for (let i = 0; i < 40; i++) {
      stepDuel(d, pad, DT);
      b.update(d.you, DT, 5);
    }
    expect(b.lit[0]).toBeGreaterThan(0.9);
    const [{ base, tip }] = b.edges;
    expect(tip.distanceTo(base)).toBeGreaterThan(1);
    const still = tip.clone();
    press(d, 'strike');
    let far = 0;
    for (let i = 0; i < 20; i++) {
      b.update(d.you, stepDuel(d, pad, DT), 5);
      far = Math.max(far, b.edges[0].tip.distanceTo(still));
    }
    expect(far).toBeGreaterThan(1.5);
    expect(b.palm().y).toBeGreaterThan(0.3);
    b.dispose();
  });

  it('gives Eclipse a second blade and a cape, and more height than you', () => {
    const d = newDuel(5, () => 0.99);
    const b = new DuelBody('rival');
    b.want = [1, 1];
    for (let i = 0; i < 60; i++) {
      stepDuel(d, pad, DT);
      b.update(d.you, DT, 5);
    }
    expect(b.lit[1]).toBeGreaterThan(0.9);
    expect(b.loose.children).toHaveLength(1);
    expect(SIZE.rival).toBeGreaterThan(SIZE.you);
    // A blow lights up its head with the rest of it.
    b.flash(1);
    let lit = 0;
    b.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
      if (m?.vertexColors && m.emissiveIntensity > 0.3 && m.emissive.r > 0.5) lit++;
    });
    expect(lit).toBeGreaterThan(0);
    b.dispose();
  });

  it('staggers like a drunk out of balance: it goes over both ways, on its feet, head and all', () => {
    const b = new DuelBody('rival');
    const f = { ...newDuel().you, kind: 'rival' as const, act: 'open' as const, hold: 9 };
    const tips: number[] = [];
    for (let t = 0; t < 4; t += DT) {
      f.drunk = t + 0.01;
      b.update(f, DT, 3);
      const head = b.skull().at;
      tips.push(head.x - f.pos[0]);
    }
    expect(Math.max(...tips)).toBeGreaterThan(0.15);
    expect(Math.min(...tips)).toBeLessThan(-0.15);
    b.dispose();
  });
});

describe('a body with a lance', () => {
  const made = () => {
    const b = new DuelBody('hunter', null, undefined, false);
    const f = { ...newDuel().you, kind: 'hunter' as const };
    const go = (secs: number, gap = 3) => {
      for (let t = 0; t < secs; t += DT) {
        f.t += DT;
        b.update(f, DT, gap);
      }
    };
    go(0.6);
    return { b, f, go };
  };
  const long = (b: DuelBody) => {
    const { base, tip } = b.bar();
    return base.distanceTo(tip);
  };

  it('can be met along the whole of it, until it is cut', () => {
    const { b, f, go } = made();
    expect(long(b)).toBeGreaterThan(3);
    f.broken = true;
    go(0.6);
    expect(long(b)).toBeLessThan(1.6);
    f.broken = false;
    go(0.6);
    expect(long(b)).toBeGreaterThan(3);
  });

  it('puts the point well out before it in a thrust', () => {
    const { b, f, go } = made();
    const out = () => b.bar().tip.z - f.pos[1];
    const ready = out() * Math.cos(f.yaw);
    Object.assign(f, { act: 'strike', move: 'jab', t: 0, yaw: 0 });
    f.yaw = 0;
    go(MOVES.jab.hit + 0.02);
    expect(out()).toBeGreaterThan(Math.max(ready, 0) + 0.3);
  });

  it('lets go of the foot of it, and only a lance does', () => {
    const { b } = made();
    expect(b.shard(new THREE.Vector3(0, 3, 0))?.group.children.length).toBeGreaterThan(2);
    expect(new DuelBody('guard').shard(new THREE.Vector3())).toBeNull();
  });
});
