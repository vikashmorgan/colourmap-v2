import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeyMap, KeysButton, openKeys } from '@/components/keys/GameKeys';
import { bindsOf, saveBinds } from '@/components/keys/use-keys';
import { standing } from '@/lib/art/stand-still';

const said: string[] = [];
const game = (e: KeyboardEvent) => said.push(`${e.type === 'keydown' ? '+' : '-'}${e.key}`);

beforeEach(() => {
  said.length = 0;
  render(
    <>
      <KeyMap game="blade" />
      <KeysButton />
      <button type="button">Other</button>
      <input aria-label="Name" />
    </>,
  );
  window.addEventListener('keydown', game);
  window.addEventListener('keyup', game);
});
afterEach(() => {
  cleanup();
  window.removeEventListener('keydown', game);
  window.removeEventListener('keyup', game);
  act(() => saveBinds('blade', {}));
  vi.unstubAllGlobals();
});

const down = (code: string, key: string, more = {}) =>
  fireEvent.keyDown(document.body, { code, key, ...more });
const up = (code: string, key: string) => fireEvent.keyUp(document.body, { code, key });

describe('KeyMap', () => {
  it('hands the game the key it knows', () => {
    down('KeyE', 'e');
    up('KeyE', 'e');
    expect(said).toEqual(['+j', '-j']);
  });

  it('goes by the place of the key: Z on a French keyboard walks forward', () => {
    down('KeyW', 'z');
    up('KeyW', 'z');
    expect(said).toEqual(['+w', '-w']);
  });

  it('leaves alone what is not the game’s: Esc, writing, the browser’s own', () => {
    down('Escape', 'Escape');
    down('KeyE', 'e', { ctrlKey: true });
    fireEvent.keyDown(screen.getByLabelText('Name'), { code: 'KeyE', key: 'e' });
    expect(said).toEqual(['+Escape', '+e', '+e']);
  });

  it('two keys of one action are one press', () => {
    down('KeyE', 'e');
    down('KeyJ', 'j');
    up('KeyE', 'e');
    expect(said).toEqual(['+j']);
    up('KeyJ', 'j');
    expect(said).toEqual(['+j', '-j']);
  });

  it('lets go of what is held when the window is left', () => {
    down('KeyE', 'e');
    fireEvent.blur(window);
    expect(said).toEqual(['+j', '-j']);
  });

  it('Space does not press again the button the mouse clicked, but does one reached by Tab', () => {
    const other = screen.getByText('Other');
    fireEvent.pointerDown(other);
    expect(fireEvent.keyDown(other, { code: 'Space', key: ' ' })).toBe(false);
    expect(fireEvent.keyUp(other, { code: 'Space', key: ' ' })).toBe(false);
    down('Tab', 'Tab');
    expect(fireEvent.keyDown(other, { code: 'Space', key: ' ' })).toBe(true);
  });
});

describe('the Keys page', () => {
  it('opens from the button; the game stands still and hears nothing', () => {
    down('KeyW', 'w');
    fireEvent.click(screen.getByText('Keys'));
    expect(screen.getByRole('dialog', { name: 'Keys' })).toBeTruthy();
    expect(said).toEqual(['+w', '-w']);
    expect(standing()).toBe(true);
    down('KeyE', 'e');
    up('KeyE', 'e');
    expect(said).toHaveLength(2);
    down('Escape', 'Escape');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(standing()).toBe(false);
    expect(said).toHaveLength(2);
  });

  it('changes a key, swaps, and goes back', () => {
    act(() => openKeys());
    fireEvent.click(screen.getByLabelText('Strike: E. Change'));
    expect(screen.getByText('Press a key')).toBeTruthy();
    down('KeyF', 'f');
    expect(screen.getByLabelText('Strike: F. Change')).toBeTruthy();
    expect(screen.getByLabelText('Force: E. Change')).toBeTruthy();
    fireEvent.click(screen.getByText('Done'));
    down('KeyF', 'f');
    up('KeyF', 'f');
    expect(said).toEqual(['+j', '-j']);
    act(() => openKeys());
    fireEvent.click(screen.getByText('Back to the usual keys'));
    expect(bindsOf('blade')).toEqual({});
    expect(screen.queryByText('Back to the usual keys')).toBeNull();
  });

  it('a key that was left behind does nothing', () => {
    act(() => saveBinds('blade', { jump: 'KeyB' }));
    down('Space', ' ');
    expect(said).toEqual([]);
  });

  it('refuses the browser’s keys, and Esc leaves a key as it was', () => {
    act(() => openKeys());
    fireEvent.click(screen.getByLabelText('Jump: Space. Change'));
    down('F5', 'F5');
    expect(screen.getByRole('status').textContent).toMatch(/browser needs that key/);
    down('Escape', 'Escape');
    expect(screen.getByLabelText('Jump: Space. Change')).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('Tab goes round inside the page', () => {
    act(() => openKeys());
    expect(document.activeElement).toBe(screen.getByText('Done'));
    down('Tab', 'Tab');
    expect(document.activeElement).toBe(screen.getByLabelText('Walk forward: W. Change'));
    down('Tab', 'Tab', { shiftKey: true });
    expect(document.activeElement).toBe(screen.getByText('Done'));
  });
});

it('there is no Keys button on a phone', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  render(<KeysButton style={{ order: 7 }} />);
  expect(screen.getAllByText('Keys')).toHaveLength(1);
});
