import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CueKind } from '@/lib/art/space-sound';
import {
  gritCurve,
  loadMusic,
  loadMuted,
  MAX_VOICES,
  MIX,
  MUSIC_MIX,
  nextMusic,
  SEND,
  SpaceSound,
  saveMusic,
  saveMuted,
  shareAudio,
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
  const node = (kind: string) => {
    made.push(kind);
    return {
      kind,
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      gain: param(),
      frequency: param(),
      pan: param(),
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
    };
  };
  const ctx = {
    made,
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
    createBuffer: (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) }),
  };
  return ctx;
}

const cue = (kind: CueKind = 'laser') => ({ kind, gain: 0.5, pan: 0.3, pitch: 1 });

afterEach(() => {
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

  it('starts on a tap: wakes the browser, hums the engine, then plays sounds', () => {
    const ctx = fakeContext();
    const s = new SpaceSound(() => ctx as unknown as AudioContext, false);
    s.start();
    expect(ctx.resume).toHaveBeenCalled();
    expect(s.playing).toBe(true);
    // The hum's two tones, and space itself: a three-note chord and its slow breath.
    expect(ctx.made.filter((k) => k === 'osc')).toHaveLength(6);
    // Two loops of noise: the engine's rumble and space's faint hiss.
    expect(ctx.made.filter((k) => k === 'noise')).toHaveLength(2);
    s.engine({ freq: 60, gain: 0.2, rumble: 0.5 });
    expect(s.play(cue('bigBoom'))).toBe(true);
    expect(ctx.made).toContain('pan');
    s.dispose();
    expect(ctx.close).toHaveBeenCalled();
    expect(s.playing).toBe(false);
  });

  it('plays the same sound once per instant, and never more than a handful at once', () => {
    vi.useFakeTimers();
    const ctx = fakeContext();
    const s = new SpaceSound(() => ctx as unknown as AudioContext, false);
    s.start();
    expect(s.play(cue())).toBe(true);
    expect(s.play(cue())).toBe(false);
    let played = 1;
    for (let i = 0; i < MAX_VOICES * 2; i++) {
      ctx.currentTime += 0.05;
      if (s.play(cue())) played++;
    }
    expect(played).toBe(MAX_VOICES);
    // Once they finish, there is room again.
    vi.advanceTimersByTime(3000);
    ctx.currentTime += 0.05;
    expect(s.play(cue())).toBe(true);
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

describe('the sound pass (lasers with snap and weight, booms with crack and debris)', () => {
  it('builds a laser from a snap, a driven beam and a punch under it, sent into the reverb', () => {
    const ctx = fakeContext();
    const s = new SpaceSound(() => ctx as unknown as AudioContext, false);
    s.start();
    expect(ctx.made).toContain('limit');
    expect(ctx.made).toContain('verb');
    const before = ctx.made.length;
    s.play(cue('laser'));
    const laser = ctx.made.slice(before);
    // Three detuned oscillators in the beam, plus the punch and the ring.
    expect(laser.filter((k) => k === 'osc').length).toBeGreaterThanOrEqual(5);
    expect(laser).toContain('grit');
    expect(laser).toContain('noise');
  });

  it('flows the Echo from soft tones, and gives Lance, Nova and Shock their own weight', () => {
    const ctx = fakeContext();
    const s = new SpaceSound(() => ctx as unknown as AudioContext, false);
    s.start();
    const made = (k: Parameters<typeof cue>[0]) => {
      const before = ctx.made.length;
      s.play(cue(k));
      return ctx.made.slice(before);
    };
    const echo = made('echo');
    expect(echo.filter((k) => k === 'osc')).toHaveLength(3);
    expect(echo).not.toContain('noise');
    for (const k of ['lance', 'nova', 'shock'] as const) {
      expect(made(k)).toContain('noise');
    }
  });

  it('rings booms on in the reverb far more than the guns, and keeps the radio dry', () => {
    expect(SEND.bigBoom).toBeGreaterThan(SEND.laser);
    expect(SEND.boom).toBeGreaterThan(SEND.laser);
    expect(SEND.radio).toBe(0);
  });

  it('soft-clips: the grit curve runs from -1 to 1 and bends toward the ends', () => {
    const c = gritCurve(3);
    expect(c[0]).toBeCloseTo(-1);
    expect(c[c.length - 1]).toBeCloseTo(1);
    expect(c[Math.floor(c.length * 0.75)]).toBeGreaterThan(0.5);
  });

  it('still plays a boom when gunfire has filled every voice', () => {
    const ctx = fakeContext();
    const s = new SpaceSound(() => ctx as unknown as AudioContext, false);
    s.start();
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

  it('goes quiet when switched off, without touching the effects', () => {
    const ctx = fakeContext();
    const s = new SpaceSound(() => ctx as unknown as AudioContext, false, 'pulse');
    s.start();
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
