import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CueKind } from '@/lib/art/space-sound';
import {
  LOOPS,
  loadMusic,
  loadMuted,
  MAX_VOICES,
  MIX,
  MUSIC_MIX,
  nextMusic,
  RACE_SOUNDS,
  SAMPLES_AT,
  SEND,
  SpaceSound,
  sampleFiles,
  saveMusic,
  saveMuted,
  shareAudio,
  TAKES,
  UNDER_VOICE,
} from './sound';

/** A stand-in for the browser's Web Audio: records what was made and played. */
function fakeContext() {
  const made: string[] = [];
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
  });
  const nodes: ReturnType<typeof build>[] = [];
  const node = (kind: string) => {
    made.push(kind);
    const n = build(kind);
    nodes.push(n);
    return n;
  };
  const build = (kind: string) => {
    return {
      kind,
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      gain: param(),
      frequency: param(),
      pan: param(),
      playbackRate: param(),
      Q: param(),
      detune: param(),
      delayTime: param(),
      threshold: param(),
      knee: param(),
      ratio: param(),
      attack: param(),
      release: param(),
      curve: null as unknown,
      oversample: 'none',
      type: '',
      buffer: null as unknown,
      loop: false,
      loopStart: 0,
      loopEnd: 0,
    };
  };
  const ctx = {
    made,
    nodes,
    currentTime: 0,
    sampleRate: 100,
    state: 'suspended',
    destination: {},
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    createGain: () => node('gain'),
    createOscillator: () => node('osc'),
    createBiquadFilter: () => node('filter'),
    createBufferSource: () => node('noise'),
    createStereoPanner: () => node('pan'),
    createDynamicsCompressor: () => node('limit'),
    createConvolver: () => node('verb'),
    createWaveShaper: () => node('grit'),
    createDelay: () => node('delay'),
    decodeAudioData: async (data: ArrayBuffer) => ({
      duration: 1,
      name: new TextDecoder().decode(data),
    }),
    createBuffer: (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) }),
  };
  return ctx;
}

const cue = (kind: CueKind = 'laser') => ({ kind, gain: 0.5, pan: 0.3, pitch: 1 });

type Fake = ReturnType<typeof fakeContext>;
type Played = { buffer: { name: string }; playbackRate: { value: number } };

/** The recordings played so far, by file name. */
const played = (ctx: Fake) =>
  ctx.nodes
    .map((n) => n as unknown as Played)
    .filter((n) => typeof n.buffer?.name === 'string')
    .map((n) => n.buffer.name);

/** A player that has started and has every recording in. */
async function ready(ctx = fakeContext()) {
  const s = new SpaceSound(() => ctx as unknown as AudioContext, false);
  s.start();
  await vi.waitFor(() => expect(played(ctx)).toHaveLength(LOOPS.length));
  return { s, ctx };
}

beforeEach(() => {
  // Each file "sounds" like its own name.
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => new Response(url.replace(SAMPLES_AT, '').replace('.mp3', ''))),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
  vi.useRealTimers();
});

describe('playing alongside your own music', () => {
  it('asks the browser to mix in with other apps, never interrupting them', () => {
    const nav = { audioSession: { type: 'auto' } };
    expect(shareAudio(nav)).toBe(true);
    expect(nav.audioSession.type).toBe('ambient');
  });

  it('leaves a browser without an audio session alone', () => {
    expect(shareAudio({})).toBe(false);
    expect(shareAudio(undefined)).toBe(false);
  });

  it('keeps a browser that refuses the type on its default', () => {
    const nav = {
      audioSession: {
        get type() {
          return 'auto';
        },
        set type(_v: string) {
          throw new Error('refused');
        },
      },
    };
    expect(shareAudio(nav)).toBe(false);
  });

  it('sits the whole mix under the music', () => {
    expect(MIX).toBeLessThanOrEqual(0.5);
  });
});

describe('the space sound player', () => {
  it('does nothing before it starts, or where the browser has no Web Audio', () => {
    const s = new SpaceSound(() => null, false);
    expect(s.play(cue())).toBe(false);
    s.start();
    expect(s.playing).toBe(false);
    expect(s.play(cue())).toBe(false);
    s.engine({ freq: 50, gain: 0.2, rumble: 0.1 });
    s.dispose();
  });

  it('starts on a tap: wakes the browser, loads the recordings, then plays', async () => {
    const { s, ctx } = await ready();
    expect(ctx.resume).toHaveBeenCalled();
    expect(s.playing).toBe(true);
    expect(
      vi
        .mocked(fetch)
        .mock.calls.map((c) => c[0])
        .sort(),
    ).toEqual(
      // The crowd and the drums of a race wait until there is one.
      sampleFiles()
        .filter((f) => !RACE_SOUNDS.some((n) => f === `${SAMPLES_AT}${n}.mp3`))
        .sort(),
    );
    // Your engine loops from the start, silent until you fly.
    expect(played(ctx).sort()).toEqual([...LOOPS].sort());
    s.engine({ freq: 60, gain: 0.2, rumble: 0.5 });
    expect(s.play(cue('bigBoom'))).toBe(true);
    expect(played(ctx).at(-1)).toBe('big-boom-1');
    s.dispose();
    expect(ctx.close).toHaveBeenCalled();
    expect(s.playing).toBe(false);
  });

  it('rings in a cave, your engine too, and is dry again outside', async () => {
    const { s, ctx } = await ready();
    const asked = () =>
      ctx.nodes.flatMap((n) => n.gain.setTargetAtTime.mock.calls.map((c) => c[0] as number));
    s.cave(0);
    const before = asked().length;
    s.cave(1);
    expect(asked()).toHaveLength(before + 2);
    expect(asked().filter((g) => g > 0).length).toBeGreaterThanOrEqual(2);
    // Nothing new is asked while nothing changes.
    s.cave(1);
    expect(asked()).toHaveLength(before + 2);
    s.cave(0);
    expect(asked()).toHaveLength(before + 4);
    expect(asked()).toContain(0);
    s.dispose();
    s.cave(1);
  });

  it('hums a deep chord of its own, except where another score plays', async () => {
    const hums = (hum: boolean) => {
      const ctx = fakeContext();
      new SpaceSound(() => ctx as unknown as AudioContext, false, 'off', hum).start();
      return ctx.nodes.filter((n) => n.kind === 'osc').length;
    };
    expect(hums(true)).toBeGreaterThan(hums(false));
  });

  it('plays the same sound once per instant, and never more than a handful at once', async () => {
    const { s, ctx } = await ready();
    vi.useFakeTimers();
    expect(s.play(cue())).toBe(true);
    expect(s.play(cue())).toBe(false);
    let count = 1;
    for (let i = 0; i < MAX_VOICES * 2; i++) {
      ctx.currentTime += 0.05;
      if (s.play(cue())) count++;
    }
    expect(count).toBe(MAX_VOICES);
    // Once they finish, there is room again.
    vi.advanceTimersByTime(3000);
    ctx.currentTime += 0.05;
    expect(s.play(cue())).toBe(true);
  });

  it('makes room for the story’s narrator, but never wakes a sound that is off', async () => {
    const { s, ctx } = await ready();
    const master = ctx.nodes.find((n) => n.kind === 'gain');
    s.duck(true);
    expect(master?.gain.setTargetAtTime.mock.lastCall?.[0]).toBeCloseTo(MIX * UNDER_VOICE);
    s.duck(false);
    expect(master?.gain.setTargetAtTime.mock.lastCall?.[0]).toBe(MIX);
    s.setMuted(true);
    s.duck(false);
    expect(master?.gain.setTargetAtTime.mock.lastCall?.[0]).toBe(0);
  });

  it('can be turned off and remembers it on this device', () => {
    const ctx = fakeContext();
    const s = new SpaceSound(() => ctx as unknown as AudioContext, false);
    s.start();
    s.setMuted(true);
    expect(s.playing).toBe(false);
    expect(s.play(cue())).toBe(false);
    expect(loadMuted()).toBe(true);
    expect(new SpaceSound(() => null).muted).toBe(true);
    saveMuted(false);
    expect(loadMuted()).toBe(false);
  });
});

describe('the start of a race', () => {
  const settle = () => new Promise((r) => setTimeout(r, 0));

  it('brings in the crowd the first time you are near it, round and round', async () => {
    const { s, ctx } = await ready();
    s.crowd(0);
    await settle();
    expect(played(ctx)).not.toContain('crowd');
    s.crowd(0.6);
    s.crowd(0.9);
    await vi.waitFor(() => expect(played(ctx).filter((n) => n === 'crowd')).toHaveLength(1));
    const loop = ctx.nodes.find((n) => (n as unknown as Played).buffer?.name === 'crowd');
    expect(loop?.loop).toBe(true);
    s.dispose();
  });

  it('claps after the race: one high five, or everybody', async () => {
    const { s, ctx } = await ready();
    s.hands('five');
    s.hands('applause');
    await vi.waitFor(() => expect(played(ctx)).toContain('five'));
    expect(played(ctx)).toContain('applause');
    s.dispose();
  });

  it('plays the drums under the film, and stops them when you skip it', async () => {
    const { s, ctx } = await ready();
    s.score('start');
    await vi.waitFor(() => expect(played(ctx)).toContain('start'));
    const drums = ctx.nodes.find((n) => (n as unknown as Played).buffer?.name === 'start');
    expect(drums?.stop).not.toHaveBeenCalled();
    s.endScore(true);
    expect(drums?.stop).toHaveBeenCalled();
    s.dispose();
  });

  it('lets the last beat ring when the film was seen whole', async () => {
    const { s, ctx } = await ready();
    s.score('start-short');
    await vi.waitFor(() => expect(played(ctx)).toContain('start-short'));
    const drums = ctx.nodes.find((n) => (n as unknown as Played).buffer?.name === 'start-short');
    s.endScore(false);
    expect(drums?.stop).not.toHaveBeenCalled();
    s.dispose();
  });

  it('can begin a piece in its middle', async () => {
    const { s, ctx } = await ready();
    s.score('start-canyon', 0.5);
    await vi.waitFor(() => expect(played(ctx)).toContain('start-canyon'));
    const piece = ctx.nodes.find((n) => (n as unknown as Played).buffer?.name === 'start-canyon');
    expect(vi.mocked((piece as unknown as AudioBufferSourceNode).start).mock.lastCall?.[1]).toBe(
      0.5,
    );
    s.dispose();
  });

  it('never starts drums for a film already skipped', async () => {
    const { s, ctx } = await ready();
    s.score('start');
    s.endScore(true);
    await settle();
    await settle();
    expect(played(ctx)).not.toContain('start');
    s.dispose();
  });
});

describe('the recordings', () => {
  it('has a file for every take, small enough together for a phone', () => {
    const files = sampleFiles().map((f) => join(process.cwd(), 'public', f));
    for (const f of files) expect(existsSync(f), f).toBe(true);
    expect(files.reduce((sum, f) => sum + statSync(f).size, 0)).toBeLessThan(1_650_000);
  });

  it('keeps the same files for playing with no internet', () => {
    const worker = readFileSync(join(process.cwd(), 'public/space-sw.js'), 'utf8');
    const listed = new Function('self', `${worker}; return SOUNDS;`)({ addEventListener() {} });
    expect([...listed].sort()).toEqual(sampleFiles().sort());
  });

  it('takes turns between takes, each a touch higher or lower', async () => {
    const { s, ctx } = await ready();
    for (let i = 0; i < 5; i++) {
      ctx.currentTime += 0.2;
      s.play({ ...cue('laser'), pitch: 2 });
    }
    expect(played(ctx).slice(-5)).toEqual([...TAKES.laser, TAKES.laser[0]]);
    const rates = ctx.nodes.slice(-20).map((n) => (n as unknown as Played).playbackRate.value);
    for (const r of rates.filter((v) => v > 0)) {
      expect(r).toBeGreaterThan(1.9);
      expect(r).toBeLessThan(2.1);
    }
  });

  it('dulls a far sound and leaves your own bright', async () => {
    const { s, ctx } = await ready();
    const airOf = (far?: number) => {
      const before = ctx.nodes.length;
      ctx.currentTime += 0.2;
      s.play({ ...cue('boom'), far });
      return ctx.nodes.slice(before).find((n) => n.kind === 'filter')?.frequency.value;
    };
    expect(airOf()).toBeUndefined();
    expect(airOf(0.9)).toBeLessThan(airOf(0.1) as number);
  });

  it('stays silent, never breaking, when a recording cannot be had', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(fetch).mockImplementation(async () => new Response('', { status: 404 }));
    const ctx = fakeContext();
    const s = new SpaceSound(() => ctx as unknown as AudioContext, false);
    s.start();
    await vi.waitFor(() =>
      expect(warn).toHaveBeenCalledTimes(sampleFiles().length - RACE_SOUNDS.length),
    );
    expect(s.play(cue())).toBe(false);
    s.engine({ freq: 60, gain: 0.2, rumble: 0.5 });
  });

  it('rings booms on in the reverb far more than the guns, and keeps the radio dry', () => {
    expect(SEND.bigBoom).toBeGreaterThan(SEND.laser);
    expect(SEND.boom).toBeGreaterThan(SEND.laser);
    expect(SEND.radio).toBe(0);
  });

  it('still plays a boom when gunfire has filled every voice', async () => {
    const { s, ctx } = await ready();
    for (let i = 0; i < MAX_VOICES; i++) {
      ctx.currentTime += 0.05;
      s.play(cue('laser'));
    }
    ctx.currentTime += 0.05;
    expect(s.play(cue('laser'))).toBe(false);
    expect(s.play(cue('bigBoom'))).toBe(true);
  });
});

describe('the soundtrack', () => {
  it('plays Pulse unless you picked another or turned it off, kept on this device', () => {
    expect(loadMusic()).toBe('pulse');
    saveMusic('drift');
    expect(loadMusic()).toBe('drift');
    saveMusic('off');
    expect(loadMusic()).toBe('off');
    window.localStorage.setItem('space.music', 'polka');
    expect(loadMusic()).toBe('pulse');
  });

  it('steps Pulse, Drift, off and round again', () => {
    expect(nextMusic('pulse')).toBe('drift');
    expect(nextMusic('drift')).toBe('off');
    expect(nextMusic('off')).toBe('pulse');
  });

  it('sits under the effects', () => {
    expect(MUSIC_MIX).toBeLessThan(MIX);
  });

  it('does nothing before sound starts', () => {
    const s = new SpaceSound(() => null, false, 'pulse');
    s.music(0.5);
    s.setMusic('drift');
    expect(s.musicChoice).toBe('drift');
  });

  it('books its notes every frame, even with the effects turned off', () => {
    const ctx = fakeContext();
    const s = new SpaceSound(() => ctx as unknown as AudioContext, true, 'pulse');
    s.start();
    const before = ctx.made.length;
    s.music(0);
    expect(ctx.made.length).toBeGreaterThan(before);
    expect(ctx.made).toContain('delay');
  });

  it('goes quiet when switched off, without touching the effects', async () => {
    const { s, ctx } = await ready();
    s.setMusic('off');
    expect(loadMusic()).toBe('off');
    const before = ctx.made.length;
    s.music(1);
    expect(ctx.made.length).toBe(before);
    expect(s.muted).toBe(false);
    expect(s.play(cue())).toBe(true);
  });

  it('starts a fresh track when you switch to another', () => {
    const ctx = fakeContext();
    const s = new SpaceSound(() => ctx as unknown as AudioContext, false, 'pulse');
    s.start();
    s.music(0);
    const delays = ctx.made.filter((k) => k === 'delay').length;
    s.setMusic('drift');
    s.music(0);
    expect(ctx.made.filter((k) => k === 'delay').length).toBe(delays + 1);
    s.dispose();
  });
});
