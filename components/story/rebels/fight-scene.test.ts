import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('three', async (original) => (await import('./three.fake')).fakeThree(original as never));
vi.mock('@/components/jazz/skins', async (original) => ({
  ...(await original<typeof import('@/components/jazz/skins')>()),
  roomLight: () => null,
}));
// It builds a whole room: many seconds on a busy CI machine.
vi.setConfig({ testTimeout: 60_000 });

import { SWINGS, slower } from '@/lib/art/fist-fight';
import { FightScene } from './fight-scene';
import { PIT } from './pit';
import { phoneCanvas } from './three.fake';

let s: FightScene;
const events: string[] = [];
const DT = 1 / 30;
const beat = () => s.talk?.beat?.id;
const go = (there: () => boolean, fights: boolean) => {
  for (let i = 0; i < 9000 && !there(); i++) {
    if (s.talk?.choices.length) s.answer(s.talk.choices[0].id);
    const { him } = s.run.fight;
    if (fights) {
      const late = him.s > SWINGS[him.swing].shows * slower(s.run.fight) - 0.1;
      if (s.now().fight?.big) s.big();
      else if (him.act === 'shows') late && s.duck();
      else s.punch();
    }
    s.step(DT);
  }
  expect(there()).toBe(true);
};
const at = (who: string) => s.who(who).group;

describe('the pit', () => {
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    s = new FightScene(phoneCanvas(), { autoplay: false, phone: true, won: true });
    s.onTale = (e) => events.push(e.type === 'part' ? e.part : e.type);
    s.finish();
    s.frame(DT);
    await s.ready;
  }, 120_000);
  afterAll(() => {
    s.dispose();
    vi.unstubAllGlobals();
  });

  it('has the gang on the planks, and you walk in to him', () => {
    expect(at('leader').position.y).toBeGreaterThanOrEqual(PIT.plank);
    expect(Math.hypot(at('leader').position.x, at('leader').position.z)).toBeGreaterThan(PIT.r);
    expect(at('you').position.z).toBeGreaterThan(2);
    expect(s.punch()).toBe(false);
    go(() => beat() === 'hey', false);
    expect(s.now().talk).toMatchObject({ who: 'hammer' });
    expect(at('you').position.z).toBeCloseTo(0);
  });
  it('knocks you over if you only stand there, and lets you get up', () => {
    go(() => s.run.part === 'fight', false);
    expect(s.now()).toMatchObject({ fight: { you: 100, him: 100, big: false }, film: false });
    go(() => s.now().again, false);
    expect(events).toContain('hurt');
    s.retry();
    expect(s.now()).toMatchObject({ again: false, fight: { you: 100 } });
  });
  it('they face each other, and he gives way where you hit him', () => {
    s.step(DT);
    expect(at('you').position.x).toBeLessThan(0);
    expect(at('hammer').position.x).toBeGreaterThan(0);
    s.punch();
    const n = events.filter((e) => e === 'hit').length;
    go(() => events.filter((e) => e === 'hit').length > n, false);
  });
  it('goes slow and near for the big one, and he falls on his back in the sand', () => {
    go(() => s.run.fight.you.act === 'haymaker', true);
    const { t } = s.run.fight;
    s.step(DT);
    expect(s.run.fight.t - t).toBeLessThan(DT * 0.5);
    go(() => s.run.part === 'down', true);
    go(() => events.includes('thud'), false);
    expect(at('hammer').rotation.x).toBeLessThan(-1.4);
    // All of him lies inside the ring.
    expect(at('hammer').position.x + 1.8).toBeLessThan(PIT.r);
  });
  it('ends with all of them round you, once', () => {
    go(() => beat() === 'floor', false);
    go(() => s.run.part === 'done', false);
    for (let i = 0; i < 30; i++) s.step(DT);
    expect(events.filter((e) => e === 'leave')).toHaveLength(1);
    expect(s.now().fight).toBeNull();
  });
});
