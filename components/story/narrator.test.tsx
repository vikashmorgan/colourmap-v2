import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveMuted } from '@/components/space/sound';
import { NARRATED, takeOf } from '@/lib/art/narrator';
import { Said } from './hud';
import { BREATH, LATE, loadNarrator, Narrator, NarratorHere, saveNarrator } from './narrator';

const [ONE, TWO, THREE] = NARRATED;

function stage(state: 'running' | 'suspended' = 'running') {
  const spoken: string[] = [];
  const sources: { text: string; stop: ReturnType<typeof vi.fn>; onended: () => void }[] = [];
  const ctx = {
    state,
    currentTime: 0,
    destination: {},
    createGain: () => ({ gain: { setTargetAtTime: vi.fn() }, connect: vi.fn() }),
    createBufferSource: () => {
      const s = {
        buffer: null as unknown,
        text: '',
        connect: vi.fn(),
        start: () => {
          s.text = String(s.buffer);
          spoken.push(s.text);
        },
        stop: vi.fn(),
        onended: () => {},
      };
      sources.push(s);
      return s;
    },
    decodeAudioData: async (url: unknown) => ({ duration: 4, toString: () => url }),
    resume: vi.fn(async () => {
      ctx.state = 'running';
    }),
    close: vi.fn(async () => {}),
  };
  const get = vi.fn(async (url: string) => url as unknown as ArrayBuffer);
  const n = new Narrator(() => ctx as unknown as AudioContext, get);
  return { n, ctx, get, spoken, sources };
}
const settle = () => vi.advanceTimersByTimeAsync(1);

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('the narrator’s voice', () => {
  it('says a line while it is shown, and the next one takes over', async () => {
    const { n, spoken, sources } = stage();
    n.start();
    n.say(ONE);
    await settle();
    n.say(ONE);
    await settle();
    expect(spoken).toEqual([takeOf(ONE)]);
    n.gone(ONE);
    expect(sources[0].stop).not.toHaveBeenCalled();
    n.say(TWO);
    await settle();
    expect(sources[0].stop).toHaveBeenCalled();
    expect(spoken).toEqual([takeOf(ONE), takeOf(TWO)]);
  });

  it('lets the last word of a line be said before the next one begins', async () => {
    const { n, ctx, spoken, sources } = stage();
    n.start();
    n.say(ONE);
    await settle();
    ctx.currentTime = 4 - LATE / 2;
    n.gone(ONE);
    n.say(TWO);
    await settle();
    expect(sources[0].stop).not.toHaveBeenCalled();
    expect(spoken).toHaveLength(1);
    sources[0].onended();
    await settle();
    expect(spoken).toEqual([takeOf(ONE), takeOf(TWO)]);
  });

  it('tells the music when he speaks and when he is done', async () => {
    const { n, sources } = stage();
    const room = vi.fn();
    const stop = n.whileSpeaking(room);
    n.start();
    n.say(ONE);
    await settle();
    expect(room.mock.calls).toEqual([[true]]);
    n.say(TWO);
    await settle();
    // The end of a line that was cut off is not the end of his speaking.
    sources[0].onended();
    expect(room.mock.calls).toEqual([[true]]);
    sources[1].onended();
    expect(room.mock.calls).toEqual([[true], [false]]);
    n.say(ONE);
    await settle();
    const late = vi.fn();
    n.whileSpeaking(late);
    expect(late).toHaveBeenCalledWith(true);
    stop();
    n.hush();
    expect(room).toHaveBeenCalledTimes(3);
    expect(late).toHaveBeenLastCalledWith(false);
  });

  it('waits for the first tap, and does not say what is long gone', async () => {
    const { n, ctx, spoken } = stage('suspended');
    ctx.resume.mockRejectedValueOnce(new Error('no tap yet'));
    n.start();
    n.say(ONE);
    await settle();
    expect(spoken).toEqual([]);
    n.start();
    await settle();
    expect(spoken).toEqual([takeOf(ONE)]);
    ctx.state = 'suspended';
    n.say(TWO);
    await vi.advanceTimersByTimeAsync(LATE * 1000 + 100);
    n.start();
    await settle();
    n.say(THREE);
    n.gone(THREE);
    await settle();
    expect(spoken).toHaveLength(1);
  });

  it('reads a page from the top, with a breath between the lines', async () => {
    const { n, spoken, sources } = stage();
    n.start();
    n.read([ONE, 'Not recorded.', TWO, THREE]);
    await settle();
    expect(spoken).toEqual([takeOf(ONE)]);
    sources[0].onended();
    await vi.advanceTimersByTimeAsync(BREATH * 1000 - 50);
    expect(spoken).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(100);
    expect(spoken).toEqual([takeOf(ONE), takeOf(TWO)]);
    sources[1].onended();
    n.hush();
    await vi.advanceTimersByTimeAsync(2000);
    expect(spoken).toHaveLength(2);
  });

  it('leaves out a line that does not load', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { n, get, spoken } = stage();
    get.mockRejectedValueOnce(new Error('HTTP 404'));
    n.start();
    n.say(ONE);
    await settle();
    expect(spoken).toEqual([]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('is silent when you turned him or the sound off, or the browser has none', async () => {
    expect(loadNarrator()).toBe(true);
    const off = stage();
    saveNarrator(false);
    off.n.start();
    off.n.say(ONE);
    saveNarrator(true);
    saveMuted(true);
    off.n.start();
    await settle();
    expect(off.get).not.toHaveBeenCalled();
    saveMuted(false);
    const none = new Narrator(() => {
      throw new Error('no audio');
    });
    none.start();
    none.say(ONE);
    none.dispose();
  });

  it('stops for good when the story is left, and can begin again', async () => {
    const { n, ctx, sources, spoken } = stage();
    n.start();
    n.say(ONE);
    await settle();
    n.dispose();
    expect(sources[0].stop).toHaveBeenCalled();
    expect(ctx.close).toHaveBeenCalled();
    n.start();
    n.say(TWO);
    await settle();
    expect(spoken).toHaveLength(2);
  });

  it('speaks what the page shows, but never for anybody else', () => {
    const { n } = stage();
    const [say, gone] = [vi.spyOn(n, 'say'), vi.spyOn(n, 'gone')];
    const show = (el: React.ReactNode) => (
      <NarratorHere.Provider value={n}>{el}</NarratorHere.Provider>
    );
    const { rerender } = render(show(<Said text={ONE} film />));
    rerender(show(<Said text={ONE} film />));
    expect(say.mock.calls).toEqual([[ONE]]);
    rerender(show(<Said text="Look at the mountain." who="The chief" film />));
    expect(gone).toHaveBeenCalledWith(ONE);
    expect(say).toHaveBeenCalledTimes(1);
  });
});
