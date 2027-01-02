import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const made: { setRobot: ReturnType<typeof vi.fn>; first: unknown }[] = [];
vi.mock('./garage-scene', () => ({
  GarageScene: class {
    setRobot = vi.fn();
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

import { loadCoat, OWN_COAT } from '@/lib/art/bikes';
import { loadRacer, RACER_IDS } from '@/lib/art/racers';
import { shipColour } from '@/lib/art/space-paint';
import { loadRobot } from '@/lib/my-robot';
import { loadSpaceDesign } from '@/lib/my-ship';
import RacerChoice from './RacerChoice';

const [onRace, onBike] = [vi.fn(), vi.fn()];
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const open = async (racer: (typeof RACER_IDS)[number] = 'you') => {
  render(
    <RacerChoice racer={racer} onRace={onRace} onBike={onBike} leave={<a href="/x">Back</a>} />,
  );
  await waitFor(() => expect(made).toHaveLength(1));
  return made[0];
};
beforeEach(() => {
  made.length = 0;
  vi.clearAllMocks();
  window.localStorage.clear();
});
afterEach(cleanup);

it('shows one racer at a time on their own bike, round and round', async () => {
  const s = await open();
  expect(s.first).toMatchObject({ rider: 'you', bike: 'racer' });
  press('Next racer');
  expect(screen.getByRole('heading', { name: 'The Comrade' })).toBeDefined();
  expect(screen.queryByRole('heading', { name: 'Your robot' })).toBeNull();
  expect(s.setRobot).toHaveBeenLastCalledWith(
    expect.objectContaining({ rider: 'comrade', bike: 'own' }),
  );
  press('Previous racer');
  press('Previous racer');
  expect(s.setRobot).toHaveBeenLastCalledWith(expect.objectContaining({ rider: RACER_IDS.at(-1) }));
  expect(screen.getByRole('link', { name: 'Back' })).toBeDefined();
});

it('goes to the race or to the garage with the one you see, and remembers them', async () => {
  await open('buzzard');
  press('Change bike');
  expect(onBike).toHaveBeenCalledWith('buzzard');
  press('Next racer');
  expect(loadRacer()).toBe('buzzard');
  press('Race');
  expect(onRace).toHaveBeenCalledWith('ram');
  expect(loadRacer()).toBe('ram');
});

it('is walked with the arrow keys, which do not reach the game behind it', async () => {
  const behind = vi.fn();
  window.addEventListener('keydown', behind);
  await open();
  fireEvent.keyDown(document.body, { key: 'ArrowRight' });
  expect(screen.getByRole('heading', { name: 'The Comrade' })).toBeDefined();
  fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
  expect(screen.getByRole('heading', { name: 'Your robot' })).toBeDefined();
  expect(behind).not.toHaveBeenCalled();
  window.removeEventListener('keydown', behind);
});

it('puts your robot and its bike in the colours of your ship, and back', async () => {
  const s = await open();
  const own = loadRobot();
  const { hex } = shipColour(loadSpaceDesign().colour);
  const button = () => screen.getByRole('button', { name: 'In your ship’s colours' });
  expect(button().getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(button());
  expect(button().getAttribute('aria-pressed')).toBe('true');
  expect(loadRobot().main).toBe(hex);
  expect(loadRobot().head).toBe(own.head);
  expect(loadCoat('racer').main).toBe(hex);
  expect(s.setRobot).toHaveBeenLastCalledWith(
    expect.objectContaining({ rider: 'you', coat: expect.objectContaining({ main: hex }) }),
  );
  fireEvent.click(button());
  expect(loadRobot()).toEqual(own);
  expect(loadCoat('racer')).toEqual(OWN_COAT);
  expect(button().getAttribute('aria-pressed')).toBe('false');
});

it('still knows later that they match, with nothing to go back to', async () => {
  await open();
  press('In your ship’s colours');
  cleanup();
  made.length = 0;
  await open();
  const button = screen.getByRole('button', { name: 'In your ship’s colours' });
  await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));
  expect(button).toHaveProperty('disabled', true);
});

it('brings somebody else by chance, never the same again nor your robot', async () => {
  await open('nine');
  expect(screen.queryByRole('button', { name: 'In your ship’s colours' })).toBeNull();
  for (let i = 0; i < 20; i++) {
    const was = screen.getByRole('heading', { level: 2 }).textContent;
    press('Random racer');
    const is = screen.getByRole('heading', { level: 2 }).textContent;
    expect(is).not.toBe(was);
    expect(is).not.toBe('Your robot');
  }
});
