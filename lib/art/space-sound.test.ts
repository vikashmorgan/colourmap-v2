import { describe, expect, it } from 'vitest';
import type { BattleEvent, RallyNews } from './space';
import { BOOST, CRUISE } from './space';
import type { BoltLook } from './space-arms';
import { cueFor, type Ear, engineTone, falloff, HEAR, panOf } from './space-sound';

const ear: Ear = { pos: [0, 0, 0], yaw: 0 };

describe('space sound rules', () => {
  it('fades with distance to nothing at the edge, and big sounds carry further', () => {
    expect(falloff(0)).toBe(1);
    expect(falloff(100)).toBeGreaterThan(falloff(400));
    expect(falloff(HEAR)).toBe(0);
    expect(falloff(HEAR * 2)).toBe(0);
    expect(falloff(800, 5)).toBeGreaterThan(falloff(800));
  });

  it('pans a sound to the side it comes from', () => {
    // Facing +z, your right is -x.
    expect(panOf(ear, [-100, 0, 0])).toBeCloseTo(1);
    expect(panOf(ear, [100, 0, 0])).toBeCloseTo(-1);
    expect(panOf(ear, [0, 0, 100])).toBeCloseTo(0);
    expect(panOf(ear, [0, 0, 0])).toBe(0);
    // Turned round to face -z, the sides swap.
    expect(panOf({ pos: [0, 0, 0], yaw: Math.PI }, [-100, 0, 0])).toBeCloseTo(-1);
  });

  it('plays your own guns full and centred, and others from where they are', () => {
    expect(cueFor({ type: 'shot', pos: [500, 0, 0], side: 'ember', player: true }, ear)).toEqual({
      kind: 'laser',
      gain: 0.45,
      pan: 0,
      pitch: 1,
    });
    const foe = cueFor({ type: 'shot', pos: [60, 0, 0], side: 'raider', player: false }, ear);
    expect(foe?.kind).toBe('laserFoe');
    expect(foe?.pan).toBeLessThan(0);
    expect(cueFor({ type: 'shot', pos: [0, 0, 60], side: 'ember', player: false }, ear)?.kind).toBe(
      'laserAlly',
    );
    expect(
      cueFor({ type: 'shot', pos: [HEAR * 2, 0, 0], side: 'raider', player: false }, ear),
    ).toBeNull();
  });

  it('gives each ray, the Shock and the Shockwave a voice of its own; the Echo never pings', () => {
    const shot = (look: BoltLook) =>
      cueFor({ type: 'shot', pos: [0, 0, 0], side: 'ember', player: true, look }, ear)?.kind;
    const looks: BoltLook[] = ['echo', 'lance', 'nova', 'shock'];
    expect(looks.map(shot)).toEqual(looks);

    const hit: BattleEvent = { type: 'hit', pos: [50, 0, 0], side: 'ember' };
    expect(cueFor({ ...hit, look: 'echo' }, ear)).toBeNull();
    expect(cueFor({ ...hit, look: 'lance' }, ear)?.kind).toBe('hit');
    expect(cueFor({ type: 'shockwave', pos: [0, 0, 0], struck: [] }, ear)?.kind).toBe('shockwave');
    expect(cueFor({ type: 'charged' }, ear)?.kind).toBe('chime');
  });

  it('gives each laser and the freezing pulse a sound of its own', () => {
    const shot = (look: 'lasers' | 'twin' | 'spread' | 'stasis') =>
      cueFor({ type: 'shot', pos: [0, 0, 0], side: 'ember', player: true, look }, ear)?.kind;
    expect(shot('lasers')).toBe('laser');
    expect(shot('twin')).toBe('cannon');
    expect(shot('spread')).toBe('spread');
    expect(shot('stasis')).toBe('freeze');
  });

  it('says how far off a sound is, so distance can dull it; your own is right here', () => {
    const boom = (x: number) =>
      cueFor({ type: 'boom', pos: [x, 0, 0], big: false, kind: 'gunship' }, ear)?.far ?? 0;
    expect(boom(900)).toBeGreaterThan(boom(90));
    expect(boom(900)).toBeLessThanOrEqual(1);
    const own = cueFor({ type: 'shot', pos: [0, 0, 0], side: 'ember', player: true }, ear);
    expect(own?.far).toBeUndefined();
  });

  it('booms louder for the big ones, and you feel a hit on you', () => {
    const small = cueFor({ type: 'boom', pos: [300, 0, 0], big: false, kind: 'sputnik' }, ear);
    const big = cueFor({ type: 'boom', pos: [300, 0, 0], big: true, kind: 'mothership' }, ear);
    expect(small?.kind).toBe('boom');
    expect(small?.pitch).toBeGreaterThan(1);
    expect(big?.kind).toBe('bigBoom');
    expect(big?.gain ?? 0).toBeGreaterThan(small?.gain ?? 0);
    expect(cueFor({ type: 'hit', pos: [3, 0, 0], side: 'raider' }, ear)?.kind).toBe('hitYou');
    expect(cueFor({ type: 'hit', pos: [80, 0, 0], side: 'ember' }, ear)?.kind).toBe('hit');
    expect(cueFor({ type: 'wreck', pos: [0, 0, 0], id: 1, player: true }, ear)?.kind).toBe(
      'bigBoom',
    );
    expect(cueFor({ type: 'wreck', pos: [0, 0, 0], id: 2, player: false }, ear)).toBeNull();
  });

  it('gives the boost, portals, hoops, radio and jams their own sounds', () => {
    expect(cueFor({ type: 'sonic', pos: [0, 0, 0] }, ear)?.kind).toBe('sonic');
    expect(cueFor({ type: 'warp', from: [0, 0, 0], to: [1, 0, 0] }, ear)?.kind).toBe('warp');
    expect(cueFor({ type: 'drive', on: true }, ear)?.kind).toBe('warp');
    expect(cueFor({ type: 'drive', on: false }, ear)).toBeNull();
    expect(cueFor({ type: 'hoop', pos: [0, 0, 0], index: 1 }, ear)?.kind).toBe('chime');
    expect(cueFor({ type: 'repair' }, ear)?.kind).toBe('chime');
    expect(cueFor({ type: 'radio', who: 'commander', text: 'Go' }, ear)?.kind).toBe('radio');
    expect(cueFor({ type: 'jammed' }, ear)?.kind).toBe('jam');
    expect(cueFor({ type: 'bump', pos: [0, 0, 0] }, ear)?.kind).toBe('bump');
    const s1 = cueFor({ type: 'streak', count: 1 }, ear);
    const s3 = cueFor({ type: 'streak', count: 3 }, ear);
    expect(s3?.pitch ?? 0).toBeGreaterThan(s1?.pitch ?? 0);
    expect(cueFor({ type: 'mine', pos: [0, 0, 0], you: true }, ear)?.gain).toBe(1);
    expect(cueFor({ type: 'blast', pos: [400, 0, 0], size: 30, far: true }, ear)?.pitch).toBe(0.7);
    expect(cueFor({ type: 'target', pos: [100, 0, 0], what: 'tower' }, ear)?.kind).toBe('bigBoom');
    expect(cueFor({ type: 'vent', pos: [100, 0, 0] }, ear)?.kind).toBe('boom');
    expect(cueFor({ type: 'nova' }, ear)).toBeNull();
  });

  it('counts you down, sends you off and rings each gate of the Mars Rally', () => {
    const cue = (what: RallyNews) => cueFor({ type: 'rally', what, text: null }, ear);
    expect(cue('count')?.kind).toBe('radio');
    expect(cue('go')?.kind).toBe('sonic');
    expect(cue('gate')?.kind).toBe('chime');
    expect(cue('finish')?.gain ?? 0).toBeGreaterThan(cue('gate')?.gain ?? 1);
    expect(cue('flip')?.kind).toBe('jam');
    expect(cue('hop')?.gain ?? 1).toBeLessThan(cue('flip')?.gain ?? 0);
    expect(cue('grind')?.kind).toBe('chime');
    expect(cue('lost')?.kind).toBe('jam');
    expect(cue('land')?.gain ?? 0).toBeGreaterThan(cue('splash')?.gain ?? 1);
    expect(cue('blast')?.kind).toBe('boom');
    // One of a tight row cracks, short and sharp.
    expect(cue('beat')?.kind).toBe('cannon');
    expect(cue('beat')?.pitch).toBeGreaterThan(1.5);
    expect(cue('swing')?.kind).toBe('sonic');
    // A light of the start bangs on, heavier than any fire.
    expect(cue('light')?.kind).toBe('bigBoom');
    expect(cue('wall')?.gain ?? 0).toBeGreaterThan(cue('blast')?.gain ?? 1);
  });

  it('hums your engine higher with speed, roars under boost, silent when down', () => {
    const slow = engineTone(CRUISE * 0.3, false);
    const cruise = engineTone(CRUISE, false);
    const boost = engineTone(BOOST, true);
    expect(cruise.freq).toBeGreaterThan(slow.freq);
    expect(boost.freq).toBeGreaterThan(cruise.freq);
    expect(boost.rumble).toBeGreaterThan(cruise.rumble);
    expect(cruise.gain).toBeGreaterThan(slow.gain);
    expect(engineTone(BOOST, true, false).gain).toBe(0);
  });
});

describe('aliens on the hull', () => {
  it('thump as they land, crunch as they bite, and chime when they are gone', () => {
    const ear = { pos: [0, 0, 0] as [number, number, number], yaw: 0 };
    const boarders = (what: 'leap' | 'on' | 'off') =>
      cueFor({ type: 'boarders', what, count: 1, roll: true }, ear);
    expect(boarders('leap')).toBeNull();
    expect(boarders('on')).not.toBeNull();
    expect(boarders('off')).not.toBeNull();
    expect(cueFor({ type: 'bite', id: 1, part: 'guns' }, ear)?.gain).toBeLessThan(0.5);
  });
});
