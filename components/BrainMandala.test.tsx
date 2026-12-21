// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { BrainItem } from '@/lib/brain';

import { BrainMandala } from './BrainMandala';

const base = { body: null, url: null, position: null, done: false };
const ITEMS: BrainItem[] = [
  {
    ...base,
    id: 'a',
    ring: 'city',
    cluster: 'Sky Maps',
    kind: 'step',
    title: 'Send the places',
    position: 1,
  },
  { ...base, id: 'b', ring: 'city', cluster: 'Sky Maps', kind: 'decision', title: 'Android first' },
  {
    ...base,
    id: 'c',
    ring: 'me',
    cluster: 'Study',
    kind: 'note',
    title: 'Exams until July',
    url: 'https://example.com/x',
  },
  {
    ...base,
    id: 'd',
    ring: 'me',
    cluster: 'Study',
    kind: 'step',
    title: 'Second step',
    position: 2,
  },
  {
    ...base,
    id: 'e',
    ring: 'me',
    cluster: 'Study',
    kind: 'step',
    title: 'Third step',
    position: 3,
  },
  {
    ...base,
    id: 'f',
    ring: 'me',
    cluster: 'Study',
    kind: 'step',
    title: 'Fourth step',
    position: 4,
  },
];

const fetchMock = vi.fn();

function answer(body: unknown, ok = true, status = 200) {
  return Promise.resolve({ ok, status, json: () => Promise.resolve(body) } as Response);
}

describe('the Brain page', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows the four rings, their clusters, and the first next steps in order', async () => {
    fetchMock.mockReturnValueOnce(answer(ITEMS));
    render(<BrainMandala />);

    const steps = await screen.findByRole('list', { name: 'Next steps' });
    expect(steps.textContent).toContain('NowSend the places');
    expect(steps.textContent).toContain('Third step');
    expect(steps.textContent).not.toContain('Fourth step');

    fireEvent.click(screen.getByRole('button', { name: '1 more' }));
    expect(steps.textContent).toContain('Fourth step');

    for (const ring of ['Me', 'Us', 'City', 'World'])
      expect(screen.getAllByText(ring).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Nothing here yet')).toHaveLength(2);
  });

  it('opens a cluster into its cards, steps first, and closes with Esc', async () => {
    fetchMock.mockReturnValueOnce(answer(ITEMS));
    render(<BrainMandala />);

    const pills = await screen.findAllByRole('button', { name: /Study/ });
    fireEvent.click(pills[pills.length - 1]);

    expect(screen.getByRole('heading', { name: 'Study' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open' }).getAttribute('href')).toBe(
      'https://example.com/x',
    );
    const cards = screen.getAllByRole('listitem').filter((li) => li.className === 'brain-card');
    expect(cards[0].textContent).toContain('Step');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('heading', { name: 'Study' })).toBeNull();
  });

  it('ticks a step off, and puts it back if saving fails', async () => {
    fetchMock.mockReturnValueOnce(answer(ITEMS));
    render(<BrainMandala />);
    const pills = await screen.findAllByRole('button', { name: /Sky Maps/ });
    fireEvent.click(pills[pills.length - 1]);

    fetchMock.mockReturnValueOnce(answer({}, false, 500));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/brain/a',
      expect.objectContaining({ method: 'PATCH', body: '{"done":true}' }),
    );
    await waitFor(() => expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy());

    fetchMock.mockReturnValueOnce(answer({ id: 'a', done: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Not done yet' })).toBeTruthy());
  });

  it('offers to bring a brain in when it is empty, then shows it', async () => {
    fetchMock.mockReturnValueOnce(answer([]));
    render(<BrainMandala />);
    const input = (await screen.findByText('Bring in a brain file')).querySelector('input');
    if (!input) throw new Error('no file input');

    fetchMock.mockReturnValueOnce(answer({ added: 6, skipped: 0 }, true, 201));
    fetchMock.mockReturnValueOnce(answer(ITEMS));
    const file = new File([JSON.stringify({ items: ITEMS })], 'brain.json', {
      type: 'application/json',
    });
    fireEvent.change(input, { target: { files: [file] } });

    await screen.findByRole('list', { name: 'Next steps' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/brain',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('says why an import was refused', async () => {
    fetchMock.mockReturnValueOnce(answer([]));
    render(<BrainMandala />);
    const input = (await screen.findByText('Bring in a brain file')).querySelector('input');
    if (!input) throw new Error('no file input');

    fetchMock.mockReturnValueOnce(answer({ error: 'nothing to import' }, false, 400));
    fireEvent.change(input, { target: { files: [new File(['[]'], 'b.json')] } });

    expect((await screen.findByRole('alert')).textContent).toBe('nothing to import');
  });

  it('says when the brain could not be loaded, and tries again', async () => {
    fetchMock.mockReturnValueOnce(answer({}, false, 500));
    render(<BrainMandala />);
    expect((await screen.findByRole('alert')).textContent).toContain('could not be loaded');

    fetchMock.mockReturnValueOnce(answer(ITEMS));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByRole('list', { name: 'Next steps' });
  });
});
