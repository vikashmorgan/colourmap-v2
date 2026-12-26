import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/StoryMode', () => ({
  default: ({ error }: { error?: boolean }) => (
    <div data-testid="story" data-error={String(error)} />
  ),
}));

import StoryPage, { metadata } from './page';

it.each([
  [{}, 'false'],
  [{ error: 'link_failed' }, 'true'],
])('opens the story, and tells it of a sign-in that failed: %o', async (query, error) => {
  render(await StoryPage({ searchParams: Promise.resolve(query) }));
  expect(screen.getAllByTestId('story').at(-1)?.dataset.error).toBe(error);
  expect(metadata.title).toBe('Story');
});
