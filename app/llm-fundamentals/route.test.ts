import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClient, getUser } = vi.hoisted(() => {
  const getUser = vi.fn();
  const createClient = vi.fn(async () => ({ auth: { getUser } }));
  return { createClient, getUser };
});

vi.mock('@/lib/supabase/server', () => ({ createClient }));

import { GET } from './route';

const request = () => new Request('http://localhost/llm-fundamentals');

describe('/llm-fundamentals summary page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a logged-out visitor to sign in and back to /llm-fundamentals', async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    const response = await GET(request());

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(
      'http://localhost/login?next=%2Fllm-fundamentals',
    );
  });

  it('serves sessions 1 and 3 with the highlighter to a signed-in user, uncached', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } });

    const response = await GET(request());
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(html).toContain('<title>LLM Fundamentals · Sessions 1 and 3</title>');
    expect(html).toContain('<h2>How LLMs generate text</h2>');
    expect(html).toContain('<h2>Prompts you can measure</h2>');
    // Highlights stay on the device, in four colours, with a clear-all button.
    expect(html).toContain("const KEY = 'llmf-s1s3-highlights';");
    expect(html).toContain('id="clear"');
    // Back to School when served from the app.
    expect(html).toContain('href="/school"');
  });
});
