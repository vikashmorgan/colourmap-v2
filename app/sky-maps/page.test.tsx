import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/font/google', () => ({
  Fraunces: () => ({ variable: 'body-font' }),
  Shrikhand: () => ({ variable: 'title-font' }),
}));

import SkyMapsPage, { metadata } from './page';

describe('Sky Maps website', () => {
  afterEach(cleanup);

  it('says what Sky Maps is, under its own name', () => {
    render(<SkyMapsPage />);
    expect(String(metadata.title)).toBe('Sky Maps');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Sky Maps');
    expect(
      screen.getByText('Find the people and places that make you feel most alive.'),
    ).toBeTruthy();
  });

  it('explains the idea, the four steps, privacy and the first area', () => {
    render(<SkyMapsPage />);
    expect(screen.getByRole('heading', { name: 'Lonely in a city full of people.' })).toBeTruthy();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText('One proposal')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Your words stay yours.' })).toBeTruthy();
    expect(screen.getByText('Bocconi')).toBeTruthy();
    expect(screen.getAllByRole('img')).toHaveLength(2);
  });

  it('shows the feeling card at the heart of the app, with sample words', () => {
    render(<SkyMapsPage />);
    const card = screen.getByLabelText('A sample feeling card');
    expect(card.textContent).toContain('Make it a desire');
    expect(card.textContent).toContain('Working well');
    expect(card.textContent).toContain('Purpose');
  });

  it('points to the Android test on 7 January', () => {
    render(<SkyMapsPage />);
    expect(screen.getByRole('link', { name: 'Join the Android test' }).getAttribute('href')).toBe(
      '#join',
    );
    expect(document.getElementById('join')?.textContent).toContain('7 January 2027');
  });
});
