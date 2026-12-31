import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BladeAudio } from '@/components/blade/sound';
import { CoverAudio } from '@/components/cover/sound';
import { CellarMusic } from '@/components/jazz/music';
import { KeyMap } from '@/components/keys/GameKeys';
import { SoundButton, SoundCorner } from '@/components/keys/SoundButton';
import { SpaceSound } from '@/components/space/sound';
import { Score } from '@/components/story/score';
import { TowerMusic } from '@/components/tower/music';
import { FakeAudioContext } from '@/lib/audio/fake-audio-context';
import { loadMuted, saveMuted, speaker } from '@/lib/audio/sound-switch';
import type { GameId } from '@/lib/game-keys';

afterEach(() => {
  cleanup();
  saveMuted(false);
  localStorage.clear();
  vi.unstubAllGlobals();
});

const press = (code: string, more = {}) =>
  fireEvent.keyDown(document.body, { code, key: code.slice(3).toLowerCase(), ...more });

describe('the sound button', () => {
  it('turns the sound off and on under a finger, once for each tap', () => {
    render(<SoundButton />);
    const b = screen.getByRole('button', { name: 'Sound on' });
    fireEvent.pointerDown(b, { button: 0 });
    fireEvent.click(b, { detail: 1 });
    expect(b.textContent).toBe('Sound off');
    expect(loadMuted()).toBe(true);
    fireEvent.pointerDown(b, { button: 0 });
    expect(b.textContent).toBe('Sound on');
  });

  it('says how it stands, wherever it was turned', () => {
    saveMuted(true);
    render(<SoundCorner />);
    expect(screen.getByRole('button').textContent).toBe('Sound off');
    act(() => saveMuted(false));
    expect(screen.getByRole('button').textContent).toBe('Sound on');
  });
});

describe('the sound’s key', () => {
  it.each<[GameId, string]>([
    ['space', 'KeyM'],
    ['story', 'KeyM'],
    ['storyTown', 'KeyM'],
    ['bike', 'KeyM'],
    ['drive', 'KeyN'],
  ])('%s: %s turns it, and the game never hears it', (game, code) => {
    const heard = vi.fn();
    render(<KeyMap game={game} />);
    window.addEventListener('keydown', heard);
    press(code);
    press(code, { repeat: true });
    window.removeEventListener('keydown', heard);
    expect(loadMuted()).toBe(true);
    expect(heard).not.toHaveBeenCalled();
  });
});

describe('what plays in the games', () => {
  const makes: [string, (make: () => AudioContext) => { start: () => void }][] = [
    ['the space battle and the rides', (m) => new SpaceSound(m)],
    ['the sword fights', (m) => new BladeAudio(m)],
    ['the shooting', (m) => new CoverAudio(m)],
    ['the tower’s music', (m) => new TowerMusic(m)],
    ['the story’s music', (m) => new Score(m, async () => new ArrayBuffer(0))],
    [
      'the jazz cellar',
      (m) =>
        new CellarMusic(
          () => 0,
          m,
          async () => new ArrayBuffer(0),
        ),
    ],
  ];
  it.each(
    makes,
  )('%s: begins unheard with the sound off, and is there when it comes on', (_, of) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    );
    saveMuted(true);
    const fake = Object.assign(new FakeAudioContext(), {
      decodeAudioData: () => new Promise(() => {}),
      createDelay: () => Object.assign(fake.createGain(), { delayTime: { value: 0 } }),
      createConvolver: () => fake.createGain(),
      createStereoPanner: () => Object.assign(fake.createGain(), { pan: { value: 0 } }),
    });
    const ctx = fake as unknown as AudioContext;
    of(() => ctx).start();
    // All of it goes through the one way out: nothing else reaches the loudspeaker.
    const ends = fake.nodes.filter((n) => n.outs.includes(fake.destination));
    expect(ends).toEqual([speaker(ctx)]);
    expect(speaker(ctx).gain.value).toBe(0);
    saveMuted(false);
    expect(speaker(ctx).gain.value).toBe(1);
  });
});
