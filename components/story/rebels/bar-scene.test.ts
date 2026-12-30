import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('three', async (original) => (await import('./three.fake')).fakeThree(original as never));
vi.mock('@/components/jazz/skins', async (original) => ({
  ...(await original<typeof import('@/components/jazz/skins')>()),
  roomLight: () => null,
}));
// It builds a whole room: many seconds on a busy CI machine.
vi.setConfig({ testTimeout: 60_000 });

import * as THREE from 'three';
import { SIZE } from '@/lib/art/biker-bar';
import { FIRE } from '@/lib/art/stance';
import { AT, RebelBarScene, type RebelBarStatus } from './bar-scene';
import type { StageStatus } from './stage';
import { phoneCanvas } from './three.fake';

let s: RebelBarScene;
const told: (RebelBarStatus & StageStatus)[] = [];
const events: string[] = [];
const DT = 1 / 30;
const beat = () => s.talk?.beat?.id;
/** Plays on until something is true: goes on in the talk, takes the first answer, wins at the drum. */
const until = (there: () => boolean, how = { wins: true }) => {
  for (let i = 0; i < 9000 && !there(); i++) {
    if (s.talk?.choices.length) s.answer(s.talk.choices[0].id);
    const { game } = s.run;
    s.holds = how.wins && !!game && (game.mood === 'tires' || game.at < -0.4);
    s.step(DT);
  }
  expect(there()).toBe(true);
};

describe('the bikers’ bar in the story', () => {
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    s = new RebelBarScene(phoneCanvas(), { autoplay: false, phone: true });
    s.onStatus = (x) => told.push(x);
    s.onTale = (e) => events.push(e.type === 'part' ? e.part : e.type === 'step' ? e.step : e.type);
    s.finish();
    s.frame(DT);
    await s.ready;
  }, 120_000);
  afterAll(() => {
    s.dispose();
    vi.unstubAllGlobals();
  });

  it('begins with a film: you and the old bird come in through the wall', () => {
    expect(told.at(-1)).toMatchObject({ part: 'hello', film: true, talk: null, game: null });
    const from = s.who('you').group.position.clone();
    for (let i = 0; i < 90; i++) s.step(DT);
    expect(s.who('you').group.position.distanceTo(from)).toBeGreaterThan(1.5);
    s.skip();
    expect(beat()).toBe('grave');
  });

  it('puts the camera on whoever speaks, and nobody before him', () => {
    // A breath, then his words.
    for (let i = 0; i < 20; i++) s.step(DT);
    expect(s.now().talk).toMatchObject({ who: 'leader', says: expect.any(String) });
    const at = s.speaks();
    expect(at).not.toBeNull();
    s.resize(844, 390);
    s.step(DT);
    expect(s.camera.aspect).toBeCloseTo(844 / 390);
    expect(s.who('leader').group.visible).toBe(true);
  });

  it('never fills an upright picture with your own shoulder', () => {
    s.resize(390, 780);
    until(() => beat() === 'arms');
    let seen = false;
    for (let i = 0; i < 400 && beat() === 'arms'; i++) {
      s.step(DT);
      const you = s.who('you');
      if (!you.group.visible || !s.now().talk?.choices.length) continue;
      seen = true;
      const far = you.face().sub(s.camera.position).setY(0).length();
      expect(far).toBeGreaterThan(0.9 * SIZE);
    }
    expect(seen).toBe(true);
  });

  it('lets you lose at the drum, and put your arm up again', () => {
    until(() => s.run.part === 'wrestle');
    until(() => s.now().again, { wins: false });
    expect(s.now().game?.at).toBe(-1);
    s.retry();
    expect(s.now().again).toBe(false);
  });

  it('holds hands over the middle of the drum, and tips over with who wins', () => {
    const fist = () => s.who('you').fist.getWorldPosition(new THREE.Vector3()).divideScalar(SIZE);
    for (let i = 0; i < 20; i++) s.step(DT);
    expect(Math.hypot(fist().x - AT[0], fist().z - AT[1])).toBeLessThan(0.45);
    expect(fist().y).toBeGreaterThan(1);
    until(() => s.run.part === 'beaten');
    expect(events).toContain('wrestle');
  });

  it('drinks: the glass is full, then empty, then he burns the roof', () => {
    until(() => beat() === 'first');
    const glasses = () => {
      let n = 0;
      s.who('bulldog').fist.traverse((o) => {
        if (o instanceof THREE.Mesh && o.visible && o.parent === s.who('bulldog').fist) n++;
      });
      return n;
    };
    const with1 = glasses();
    until(() => beat() === 'burp');
    while ((s.talk?.s ?? 0) < FIRE[0] + 0.3) s.step(DT);
    expect(events.filter((e) => e === 'burp')).toHaveLength(1);
    expect(s.who('bulldog').now.look[0]).toBeLessThan(-0.5);
    expect(glasses()).toBeLessThan(with1);
  });

  it('claps for you, and it is over once', () => {
    until(() => beat() === 'applause');
    const was = JSON.stringify(s.who('leader').now.hands);
    for (let i = 0; i < 4; i++) s.step(DT);
    expect(JSON.stringify(s.who('leader').now.hands)).not.toBe(was);
    until(() => s.run.part === 'done');
    expect(events).toContain('drinks');
    expect(events.filter((e) => e === 'over')).toHaveLength(1);
  });

  it('goes on at the shots', () => {
    const later = new RebelBarScene(phoneCanvas(), {
      autoplay: false,
      phone: true,
      step: 'drinks',
    });
    expect(later.run.part).toBe('drinks');
    later.dispose();
  });
});
