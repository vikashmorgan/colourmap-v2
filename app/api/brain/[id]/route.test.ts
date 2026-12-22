import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClient, getUser } = vi.hoisted(() => {
  const getUser = vi.fn();
  const createClient = vi.fn(async () => ({ auth: { getUser } }));
  return { createClient, getUser };
});

const { setBrainItemDone } = vi.hoisted(() => ({ setBrainItemDone: vi.fn() }));

vi.mock('@/lib/supabase/server', () => ({ createClient }));
vi.mock('@/lib/services/brain', () => ({ setBrainItemDone }));

import { PATCH } from './route';

const patch = (body: unknown) =>
  new Request('http://localhost/api/brain/b1', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
const ctx = { params: Promise.resolve({ id: 'b1' }) };

describe('ticking a brain step', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    setBrainItemDone.mockResolvedValue({ id: 'b1', done: true });
  });

  it('ticks it off for the caller', async () => {
    const res = await PATCH(patch({ done: true }), ctx);
    expect(res.status).toBe(200);
    expect(setBrainItemDone).toHaveBeenCalledWith('u1', 'b1', true);
  });

  it('needs a true or false', async () => {
    expect((await PATCH(patch({ done: 'yes' }), ctx)).status).toBe(400);
    expect(setBrainItemDone).not.toHaveBeenCalled();
  });

  it('says not found for someone else’s item', async () => {
    setBrainItemDone.mockResolvedValue(null);
    expect((await PATCH(patch({ done: false }), ctx)).status).toBe(404);
  });

  it('refuses an anonymous caller', async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    expect((await PATCH(patch({ done: true }), ctx)).status).toBe(401);
  });
});
