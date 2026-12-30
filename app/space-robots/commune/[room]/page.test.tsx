import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/CommuneRoom', () => ({
  default: ({ room }: { room: string }) => <div data-testid="room">{room}</div>,
}));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found');
  },
}));

import CommuneRoomPage, { generateMetadata, generateStaticParams } from './page';

const at = (room: string) => ({ params: Promise.resolve({ room }) });

describe('the pages of the communists’ rooms', () => {
  it('opens each of the three', async () => {
    expect(generateStaticParams()).toEqual([{ room: 'hall' }, { room: 'works' }, { room: 'pit' }]);
    render(await CommuneRoomPage(at('pit')));
    expect(screen.getByTestId('room').textContent).toBe('pit');
    expect((await generateMetadata(at('works'))).title).toContain('The factory');
  });

  it('knows no other', async () => {
    await expect(CommuneRoomPage(at('toString'))).rejects.toThrow('not found');
    expect(await generateMetadata(at('kitchen'))).toEqual({});
  });
});
