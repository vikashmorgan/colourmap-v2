import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClient, getUser } = vi.hoisted(() => {
  const getUser = vi.fn();
  const createClient = vi.fn(async () => ({ auth: { getUser } }));
  return { createClient, getUser };
});

const { addBrainItems, listBrain } = vi.hoisted(() => ({
  addBrainItems: vi.fn(),
  listBrain: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({ createClient }));
vi.mock('@/lib/services/brain', () => ({ addBrainItems, listBrain }));

import { GET, POST } from './route';

const post = (body: unknown) =>
  new Request('http://localhost/api/brain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const ITEM = { ring: 'city', cluster: 'Sky Maps', title: 'One gathering a week' };

describe('the brain route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    listBrain.mockResolvedValue([{ id: 'b1', ...ITEM }]);
    addBrainItems.mockImplementation(async (_u: string, items: unknown[]) => items.length);
  });

  it('lists the caller’s brain', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(listBrain).toHaveBeenCalledWith('u1');
    expect(await res.json()).toHaveLength(1);
  });

  it('imports items and says how many were kept and skipped', async () => {
    const res = await POST(post({ items: [ITEM, { ring: 'me' }] }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ added: 1, skipped: 1 });
    expect(addBrainItems.mock.calls[0][0]).toBe('u1');
  });

  it('refuses a body that is not a list of items', async () => {
    const res = await POST(post({ hello: 1 }));
    expect(res.status).toBe(400);
    expect(addBrainItems).not.toHaveBeenCalled();
  });

  it('refuses an import where nothing is usable', async () => {
    const res = await POST(post([{ ring: 'nowhere' }]));
    expect(res.status).toBe(400);
    expect(addBrainItems).not.toHaveBeenCalled();
  });

  it('refuses broken JSON', async () => {
    expect((await POST(post('{not json'))).status).toBe(400);
  });

  it('refuses an anonymous caller', async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    expect((await GET()).status).toBe(401);
    expect((await POST(post([ITEM]))).status).toBe(401);
    expect(listBrain).not.toHaveBeenCalled();
    expect(addBrainItems).not.toHaveBeenCalled();
  });
});
