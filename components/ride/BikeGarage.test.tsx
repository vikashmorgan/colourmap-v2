import { existsSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const made: {
  setRobot: ReturnType<typeof vi.fn>;
  face: ReturnType<typeof vi.fn>;
  first: unknown;
}[] = [];
vi.mock('./garage-scene', () => ({
  GarageScene: class {
    setRobot = vi.fn();
    face = vi.fn();
    resize = vi.fn();
    dispose = vi.fn();
    constructor(
      _canvas: HTMLCanvasElement,
      readonly first: unknown,
    ) {
      made.push(this);
    }
  },
}));
vi.mock('@/lib/my-robot', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/my-robot')>()),
  meetRobot: async () => null,
}));

import {
  BIKE_CORES,
  BIKE_FORKS,
  BIKE_LAMPS,
  BIKE_NOSES,
  BIKE_PIPES,
  BIKE_PROWS,
  BIKE_REARS,
  BIKE_TAILS,
  BIKE_TANKS,
  BIKES,
  loadBike,
  loadCoat,
  OWN_COAT,
} from '@/lib/art/bikes';
import BikeGarage from './BikeGarage';

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const tab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));
const onGo = vi.fn();
const garage = async () => {
  render(<BikeGarage bike="cruiser" go="Ride" onGo={onGo} leave={<a href="/x">All places</a>} />);
  await waitFor(() => expect(made).toHaveLength(1));
  return made[0];
};

beforeEach(() => {
  made.length = 0;
  onGo.mockClear();
  window.localStorage.clear();
});
afterEach(cleanup);

describe('the bike garage', () => {
  it('shows the one you had, alone, with its paint and parts put away', async () => {
    const s = await garage();
    expect(s.first).toMatchObject({ bike: 'cruiser', place: 'mars' });
    expect(screen.getByRole('heading', { name: 'The Cruiser' })).toBeDefined();
    expect(screen.queryByRole('heading', { name: 'The Racer' })).toBeNull();
    expect(screen.getByRole('link', { name: 'All places' })).toBeDefined();
    const machine = screen.getByLabelText('Choose the parts');
    expect(machine.hasAttribute('inert')).toBe(true);
    press('Paint and parts');
    expect(machine.hasAttribute('inert')).toBe(false);
    expect(screen.queryByRole('button', { name: 'Next bike' })).toBeNull();
    press('Done');
    expect(machine.hasAttribute('inert')).toBe(true);
    expect(screen.getByRole('button', { name: 'Ride' })).toBeDefined();
  });

  it('flicks through all nine, round and round, and takes you off on the one you see', async () => {
    const s = await garage();
    for (const b of [...BIKES.slice(2), ...BIKES.slice(0, 2)]) {
      press('Next bike');
      expect(screen.getByRole('heading', { name: b.name })).toBeDefined();
      expect(screen.getByText(b.best)).toBeDefined();
    }
    press('Previous bike');
    press('Previous bike');
    expect(s.setRobot).toHaveBeenLastCalledWith(expect.objectContaining({ bike: 'speeder' }));
    expect(screen.getByRole('region', { name: 'The Speeder' }).textContent).toContain('Leap');
    // Each bar is against the best of the nine: the Racer cruises fastest, at 48 to the Speeder's 46.
    expect(screen.getByLabelText('96 of 100')).toBeDefined();
    expect(loadBike()).toBe('racer');
    press('Ride');
    expect(onGo).toHaveBeenCalledWith('speeder');
    expect(loadBike()).toBe('speeder');
  });

  it('flicks with the arrow keys too, but not while you paint', async () => {
    await garage();
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(screen.getByRole('heading', { name: 'The Chopper' })).toBeDefined();
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    expect(screen.getByRole('heading', { name: 'The Cruiser' })).toBeDefined();
    press('Paint and parts');
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(screen.getByRole('heading', { name: 'The Cruiser' })).toBeDefined();
  });

  it('paints it, keeps the paint with that bike, and takes it off again', async () => {
    const s = await garage();
    press('Paint and parts');
    tab('Paint');
    press('Petrol');
    expect(s.setRobot).toHaveBeenLastCalledWith(
      expect.objectContaining({ coat: { ...OWN_COAT, main: '#2f5a63' } }),
    );
    tab('Colour 2');
    fireEvent.change(screen.getByLabelText('Second paint: mix your own'), {
      target: { value: '#123456' },
    });
    tab('Finish');
    press('Old chrome');
    expect(loadCoat('cruiser')).toEqual({
      ...OWN_COAT,
      main: '#2f5a63',
      second: '#123456',
      finish: 'chrome',
    });
    expect(loadCoat('nomad').main).toBeNull();
    tab('Colour 1');
    press('As it came');
    expect(loadCoat('cruiser').main).toBeNull();
  });

  it('has a picture on the shelf for each bike and each part', () => {
    const names = [
      ...BIKES.map((b) => b.id),
      ...BIKE_NOSES.map((n) => `rocket-${n.id}`),
      ...BIKE_PIPES.map((p) => `pipes-${p.id}`),
      ...BIKE_FORKS.map((f) => `fork-${f.id}`),
      ...BIKE_PROWS.map((p) => `nose-${p.id}`),
      ...BIKE_REARS.map((r) => `rear-${r.id}`),
      ...BIKE_CORES.map((c) => `core-${c.id}`),
      ...BIKE_TAILS.map((t) => `tail-${t.id}`),
      ...BIKE_TANKS.map((t) => `tank-${t.id}`),
      ...BIKE_LAMPS.map((l) => `lamp-${l.id}`),
    ];
    for (const n of names)
      expect(existsSync(`public/space-robots/bikes/shelf/${n}.webp`), n).toBe(true);
  });

  it('swaps the exhausts, the front rocket and the tank, and leaves the tank out where there is none', async () => {
    const s = await garage();
    press('Paint and parts');
    tab('Parts');
    tab('Exhausts');
    press('Dragon heads');
    const behind = s.face.mock.lastCall?.[0];
    tab('Front rocket');
    // It turns to show you the end you work on.
    expect(Math.cos(behind)).toBeLessThan(0);
    expect(Math.cos(s.face.mock.lastCall?.[0])).toBeGreaterThan(0);
    press('Shark');
    tab('Tank');
    press('Old drum');
    const mine = { nose: 'shark', tank: 'drum', pipes: 'dragon' } as const;
    expect(loadCoat('cruiser')).toMatchObject(mine);
    expect(s.setRobot).toHaveBeenLastCalledWith(
      expect.objectContaining({ coat: { ...OWN_COAT, ...mine } }),
    );
    press('Done');
    press('Previous bike');
    press('Paint and parts');
    tab('Parts');
    expect(screen.queryByRole('tab', { name: 'Tank' })).toBeNull();
    tab('Exhausts');
    press('Tall stacks');
    expect(loadCoat('racer').pipes).toBe('stacks');
  });

  it('opens the parts on the rear reactor, seen from behind, and takes the tail off a road bike', async () => {
    const s = await garage();
    press('Paint and parts');
    tab('Parts');
    expect(Math.cos(s.face.mock.lastCall?.[0])).toBeLessThan(-0.8);
    press('Triple');
    tab('Reactor light');
    press('Small sun');
    tab('Tail');
    press('No tail');
    const mine = { rear: 'triple', core: 'sun', tail: 'none' } as const;
    expect(loadCoat('cruiser')).toMatchObject(mine);
    expect(s.setRobot).toHaveBeenLastCalledWith(
      expect.objectContaining({ coat: { ...OWN_COAT, ...mine } }),
    );
    press('Done');
    // It looks your way again for the next one.
    expect(Math.cos(s.face.mock.lastCall?.[0])).toBeGreaterThan(0.5);
    press('Previous bike');
    press('Paint and parts');
    tab('Parts');
    expect(screen.queryByRole('tab', { name: 'Tail' })).toBeNull();
    press('Twin');
    expect(loadCoat('racer').rear).toBe('twin');
  });

  it('gives the Speeder another nose, and no front rocket', async () => {
    await garage();
    press('Previous bike');
    press('Previous bike');
    expect(screen.getByRole('heading', { name: 'The Speeder' })).toBeDefined();
    press('Paint and parts');
    tab('Parts');
    expect(screen.queryByRole('tab', { name: 'Front rocket' })).toBeNull();
    tab('Nose');
    press('Needle');
    expect(loadCoat('speeder').prow).toBe('needle');
  });

  it('gives the Chopper short front bars, and no other bike', async () => {
    await garage();
    press('Paint and parts');
    tab('Parts');
    expect(screen.queryByRole('tab', { name: 'Front bars' })).toBeNull();
    press('Done');
    press('Next bike');
    press('Paint and parts');
    tab('Front bars');
    press('Short');
    expect(loadCoat('chopper').fork).toBe('short');
    press('Long');
    expect(loadCoat('chopper').fork).toBe('own');
  });

  it('gives it another light', async () => {
    await garage();
    press('Paint and parts');
    tab('Lights');
    press('Red neon');
    tab('Shape');
    press('Triangle');
    expect(loadCoat('cruiser')).toMatchObject({ light: 'red', lamp: 'gate' });
  });

  it('surprises you, and changes the place behind it', async () => {
    const s = await garage();
    press('Paint and parts');
    press('Surprise me');
    expect(loadCoat('cruiser').main).toMatch(/^#/);
    tab('Place');
    press('Evening on Mars');
    expect(s.setRobot).toHaveBeenLastCalledWith(expect.objectContaining({ place: 'evening' }));
  });

  it('puts a bike back as it came', async () => {
    await garage();
    press('Paint and parts');
    tab('Paint');
    press('Surprise me');
    expect(loadCoat('cruiser')).not.toEqual(OWN_COAT);
    press('Reset bike');
    expect(loadCoat('cruiser')).toEqual(OWN_COAT);
  });

  it('lets no key through to the game behind it', async () => {
    const behind = vi.fn();
    window.addEventListener('keydown', behind);
    await garage();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Ride' }), { key: ' ' });
    expect(behind).not.toHaveBeenCalled();
    cleanup();
    fireEvent.keyDown(document.body, { key: ' ' });
    expect(behind).toHaveBeenCalledOnce();
    window.removeEventListener('keydown', behind);
  });
});
