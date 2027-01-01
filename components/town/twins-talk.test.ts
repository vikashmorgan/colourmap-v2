import { describe, expect, it, vi } from 'vitest';
import { TWINS } from '@/lib/art/twins';
import { TwinsTalk } from './twins-talk';

const begun = () => {
  const cut = vi.fn();
  const talk = new TwinsTalk(() => 0, cut);
  talk.begin();
  return { talk, cut };
};
const toChoices = (talk: TwinsTalk) => {
  for (let i = 0; i < 20 && !talk.choices.length; i++) talk.goOn();
};

describe('talking with the Twins', () => {
  it('leaves the camera alone until you talk', () => {
    const talk = new TwinsTalk(() => 0, vi.fn());
    expect(talk.on).toBe(false);
    expect(talk.film(true)).toBeNull();
    talk.step(1);
    expect(talk.line).toBeNull();
  });

  it('looks at whoever speaks, and at both while you choose', () => {
    const { talk, cut } = begun();
    expect(talk.speaker).toBe('dusk');
    expect(talk.film(false)?.look.z).toBe(TWINS.dusk.z);
    const close = talk.lamp().power;
    toChoices(talk);
    expect(talk.speaker).toBe('dawn');
    expect(talk.film(false)?.look.z).toBe(0);
    expect(talk.lamp().power).toBeLessThan(close);
    expect(cut.mock.calls.length).toBeGreaterThan(1);
  });

  it('shows both of them on an upright phone too', () => {
    const { talk } = begun();
    toChoices(talk);
    const v = talk.film(true);
    if (!v) throw new Error('no view');
    const half = Math.tan((v.fov * Math.PI) / 360) * (412 / 860);
    for (const { x, z } of Object.values(TWINS))
      expect(Math.abs(z - v.at.z) / (x - v.at.x)).toBeLessThan(half);
  });

  it('ends when you go in, and knows you the next time', () => {
    const { talk } = begun();
    toChoices(talk);
    talk.answer('bye');
    for (let i = 0; i < 9 && talk.on; i++) talk.goOn();
    expect(talk.on).toBe(false);
    talk.begin();
    talk.step(1);
    expect(talk.line?.text).toContain('You again');
  });
});
