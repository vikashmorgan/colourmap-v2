import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BAR, nextBar, PARTS, Score, UNDER_VOICE } from './score';

/** A sound graph that only remembers what it was told. */
class Param {
  value = 1;
  calls: [string, ...number[]][] = [];
  private note(name: string) {
    return (...a: number[]) => {
      this.calls.push([name, ...a]);
    };
  }
  setValueAtTime = this.note('set');
  linearRampToValueAtTime = this.note('line');
  exponentialRampToValueAtTime = this.note('exp');
  setTargetAtTime = this.note('target');
  cancelScheduledValues = this.note('cancel');
}
const node = () => ({
  gain: new Param(),
  frequency: new Param(),
  buffer: null as unknown,
  loop: false,
  loopStart: 0,
  loopEnd: 0,
  type: '',
  connect: vi.fn(),
  disconnect: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
});
type Node = ReturnType<typeof node>;
class Ctx {
  currentTime = 0;
  sampleRate = 100;
  destination = {};
  sources: Node[] = [];
  gains: Node[] = [];
  drums: Node[] = [];
  resume = vi.fn(async () => {});
  close = vi.fn(async () => {});
  createGain = () => {
    this.gains.push(node());
    return this.gains[this.gains.length - 1];
  };
  createBufferSource = () => {
    this.sources.push(node());
    return this.sources[this.sources.length - 1];
  };
  createBiquadFilter = node;
  createOscillator = () => {
    this.drums.push(node());
    return this.drums[this.drums.length - 1];
  };
  createBuffer = () => ({ getChannelData: () => new Float32Array(200) });
  decodeAudioData = async (url: unknown) => url;
}

let ctx: Ctx;
const make = (get = async (url: string) => url as unknown as ArrayBuffer) => {
  ctx = new Ctx();
  return new Score(() => ctx as unknown as AudioContext, get);
};
const loaded = () => new Promise((r) => setTimeout(r, 0));
const of = (url: string) => ctx.sources.filter((s) => s.buffer === url);
beforeEach(() => localStorage.clear());

describe('the score', () => {
  it('finds the next bar line', () => {
    expect(nextBar(1, 1)).toBe(1);
    expect(nextBar(1, 1.1)).toBe(1 + BAR);
    expect(nextBar(1, 1 + BAR)).toBe(1 + BAR);
  });

  it('plays the part asked for once it has loaded, and the walk after it', async () => {
    const s = make();
    s.play('waking');
    s.start();
    s.start();
    expect(ctx.sources).toHaveLength(0);
    await loaded();
    expect(s.playing).toBe('waking');
    const from = of(PARTS.waking)[0].start.mock.calls[0][0];
    const walk = of(PARTS.walk)[0];
    expect(walk.start.mock.calls[0][0]).toBeCloseTo(from + 4 * BAR);
    expect(walk).toMatchObject({ loop: true, loopStart: 0.3, loopEnd: 50.3 });
    // The danger runs with it, unheard.
    expect(of(PARTS.danger)[0].start.mock.calls[0][0]).toBeCloseTo(from + 4 * BAR);
  });

  it('comes in on a bar line and lets the walk fade under it', async () => {
    const s = make();
    s.start();
    s.play('walk');
    await loaded();
    ctx.currentTime = 10;
    s.play('wide');
    const at = of(PARTS.wide)[0].start.mock.calls[0][0];
    expect((at - 0.05) / BAR).toBeCloseTo(2);
    expect(of(PARTS.walk)[0].stop.mock.calls[0][0]).toBeGreaterThan(at + 1.9);
    expect(of(PARTS.walk)).toHaveLength(2);
  });

  it('drops a walk that has not begun when something else comes first', async () => {
    const s = make();
    s.start();
    s.play('waking');
    await loaded();
    ctx.currentTime = 5;
    s.play('wide');
    expect(of(PARTS.walk)[0].stop).toHaveBeenCalledWith();
    expect(of(PARTS.waking)[0].stop).not.toHaveBeenCalled();
  });

  it('brings the danger up at once and lets it go slowly', async () => {
    const s = make();
    s.danger(true);
    s.danger(false);
    s.start();
    s.play('walk');
    await loaded();
    ctx.currentTime = 20;
    const { gain } = ctx.gains[ctx.sources.indexOf(of(PARTS.danger)[0]) + 1];
    s.danger(true);
    s.danger(true);
    expect(gain.calls.at(-1)).toEqual(['line', 1, 21]);
    s.danger(false);
    expect(gain.calls.at(-1)).toEqual(['line', 0, 26]);
  });

  it('makes room for the narrator, and comes back slowly', () => {
    const s = make();
    s.duck(true);
    s.start();
    const { gain } = ctx.gains[0];
    const full = gain.value;
    s.duck(true);
    expect(gain.calls.at(-1)?.[1]).toBeCloseTo(full * UNDER_VOICE);
    s.duck(false);
    expect(gain.calls.at(-1)?.[1]).toBe(full);
    expect(gain.calls.at(-1)?.[3]).toBeGreaterThan(Number(gain.calls[0][3]) * 2);
  });

  it('roars on the way down and strikes once', () => {
    const s = make();
    s.roar(1);
    s.hit();
    s.start();
    s.roar(0);
    expect(ctx.sources).toHaveLength(0);
    s.roar(0.5);
    s.roar(1);
    expect(ctx.sources).toHaveLength(1);
    s.hit();
    expect(ctx.drums[0].start).toHaveBeenCalled();
    s.dispose();
    expect(ctx.close).toHaveBeenCalled();
    s.play('walk');
  });

  it('plays the broken radio once, also when it loads late, and lets go of it', async () => {
    const s = make();
    s.radio(true);
    s.start();
    s.radio(false);
    await loaded();
    expect(of(PARTS.radio)).toHaveLength(0);
    s.radio(true);
    s.radio(true);
    expect(of(PARTS.radio)).toHaveLength(1);
    s.radio(false);
    expect(of(PARTS.radio)[0].stop).toHaveBeenCalled();
    const late = make();
    late.start();
    late.radio(true);
    expect(of(PARTS.radio)).toHaveLength(0);
    await loaded();
    expect(of(PARTS.radio)).toHaveLength(1);
  });

  it('has a recording for the radio', () => {
    expect(existsSync(join(process.cwd(), 'public', PARTS.radio))).toBe(true);
  });

  it('is silent when you turned the sound off, and plays on when nothing can be heard', async () => {
    localStorage.setItem('drive.space.sound', 'off');
    const off = make();
    off.start();
    const none = new Score(() => {
      throw new Error('no sound');
    });
    expect(() => none.start()).not.toThrow();
    const lost = make(async () => {
      throw new Error('offline');
    });
    lost.start();
    lost.play('walk');
    await loaded();
    expect(ctx.sources).toHaveLength(0);
  });
});
