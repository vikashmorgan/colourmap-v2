import { describe, expect, it, vi } from 'vitest';
import {
  arrowPath,
  type Beat,
  COATS,
  contrast,
  inkOn,
  partsOf,
  plateAt,
  TalkRun,
  upright,
  wordTimes,
  YOURS,
} from './talk';

const BEATS: Beat[] = [
  {
    id: 'road',
    who: 'Treads',
    lead: 1,
    says: 'This is my road. I found it lying here, so I picked it up. Nobody walks on it for nothing, not even the dead.',
    choices: [
      { id: 'toll', text: 'What’s the toll?', to: 'film' },
      { id: 'kick', text: 'There’s a fourth thing.', cut: true },
    ],
  },
  { id: 'film', hold: 2, to: 'last' },
  { id: 'last', who: 'Treads', says: 'Go.', to: 'nowhere' },
];
const run = (t: TalkRun, secs: number) => {
  for (let s = 0; s < secs; s += 0.05) t.step(0.05);
};

describe('a talk', () => {
  it('is cut into plates of whole sentences, and nothing is lost', () => {
    const parts = partsOf(BEATS[0].says ?? '');
    expect(parts).toHaveLength(2);
    expect(parts.join(' ')).toBe(BEATS[0].says);
    expect(partsOf('No end')).toEqual(['No end']);
    expect(partsOf('♪ ♪ ♪')).toEqual(['♪ ♪ ♪']);
  });

  it('begins with the gesture, goes on by itself, and waits for your answer', () => {
    const t = new TalkRun(BEATS, 'road');
    expect(t.line).toBeNull();
    expect(t.choices).toEqual([]);
    run(t, 1.1);
    expect(t.line).toEqual({
      text: 'This is my road. I found it lying here, so I picked it up.',
      who: 'Treads',
    });
    expect(t.choices).toEqual([]);
    expect(t.answer('toll')).toBeNull();
    t.goOn();
    expect(t.choices).toHaveLength(2);
    run(t, 60);
    t.goOn();
    expect(t.beat?.id).toBe('road');
  });

  it('follows the answer through a film to its end, and tells each beat', () => {
    const told = vi.fn();
    const t = new TalkRun(BEATS, 'road', told);
    t.goOn();
    t.goOn();
    expect(t.answer('nothing')).toBeNull();
    expect(t.answer('toll')?.id).toBe('toll');
    // A film is not skipped by Go on.
    t.goOn();
    expect(t.beat?.id).toBe('film');
    run(t, 2.1);
    expect(t.beat?.id).toBe('last');
    run(t, 6);
    expect(t.beat).toBeNull();
    expect(t.line).toBeNull();
    t.step(1);
    expect(told.mock.calls.map(([b]) => b?.id ?? null)).toEqual(['road', 'film', 'last', null]);
  });

  it('is over at once with an answer that leads nowhere', () => {
    const t = new TalkRun(BEATS, 'road');
    t.goOn();
    t.goOn();
    expect(t.answer('kick')?.cut).toBe(true);
    expect(t.beat).toBeNull();
  });

  it('says word after word, with a breath after a full stop', () => {
    const w = wordTimes('No. It is.');
    expect(w.map((x) => x.word)).toEqual(['No.', 'It', 'is.']);
    expect(w[1].at - w[0].at).toBeGreaterThan(w[2].at - w[1].at);
  });
});

describe('the paint', () => {
  it('can be read, whoever speaks', () => {
    for (const paint of [...Object.values(COATS), YOURS])
      expect(contrast(inkOn(paint), paint), paint).toBeGreaterThan(4.5);
  });
});

describe('where the plate hangs', () => {
  const phone = { w: 390, h: 844 };
  const desk = { w: 1280, h: 720 };
  const plate = { w: 340, h: 110 };

  it('is over his head on an upright phone', () => {
    expect(upright(phone)).toBe(true);
    const m = { x: 200, y: 330, r: 40 };
    const [x, y] = plateAt(m, plate, phone);
    expect(y + plate.h / 2).toBeLessThan(m.y - m.r);
    expect(x - plate.w / 2).toBeGreaterThanOrEqual(16);
    expect(x + plate.w / 2).toBeLessThanOrEqual(374);
  });

  it('goes under his chin where there is no room over it, and stays off the answers', () => {
    const m = { x: 200, y: 120, r: 40 };
    expect(plateAt(m, plate, phone)[1] - plate.h / 2).toBeGreaterThan(m.y + m.r);
    const low = plateAt({ ...m, y: 700 }, plate, phone, 500);
    expect(low[1] + plate.h / 2).toBeLessThan(500);
  });

  it('is beside him on a wide screen, on the side with room', () => {
    expect(upright(desk)).toBe(false);
    const left = plateAt({ x: 400, y: 300, r: 60 }, plate, desk);
    expect(left[0] - plate.w / 2).toBeGreaterThan(460);
    const right = plateAt({ x: 1000, y: 300, r: 60 }, plate, desk);
    expect(right[0] + plate.w / 2).toBeLessThan(940);
  });

  it('points at his face, and has no arrow where the plate is on it', () => {
    const m = { x: 200, y: 330, r: 40 };
    expect(arrowPath(m, plateAt(m, plate, phone), plate)).toMatch(/^M[\d.]+ [\d.]+L.*Z$/);
    const wide = { x: 400, y: 300, r: 60 };
    expect(arrowPath(wide, plateAt(wide, plate, desk), plate)).toMatch(/^M/);
    expect(arrowPath(m, [200, 330], plate)).toBe('');
  });
});
