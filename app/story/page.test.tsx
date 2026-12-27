import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/StoryMode', () => ({
  default: ({ error, play }: { error?: boolean; play?: boolean }) => (
    <div data-testid="story" data-error={String(error)} data-play={String(play)} />
  ),
}));

import StoryPage, { metadata } from './page';

it.each([
  [{}, 'false', 'false'],
  [{ error: 'link_failed' }, 'true', 'false'],
  [{ play: '1' }, 'false', 'true'],
])('opens the story, and tells it of a failed sign-in or a wish to play at once: %o', async (query, error, play) => {
  render(await StoryPage({ searchParams: Promise.resolve(query) }));
  expect(screen.getAllByTestId('story').at(-1)?.dataset).toMatchObject({ error, play });
  expect(metadata.title).toBe('Story');
});
