import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClient, getUser } = vi.hoisted(() => {
  const getUser = vi.fn();
  const createClient = vi.fn(async () => ({ auth: { getUser } }));
  return { createClient, getUser };
});

vi.mock('@/lib/supabase/server', () => ({ createClient }));

import { GET } from './route';

const request = () => new Request('http://localhost/school');

describe('/school class menu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a logged-out visitor to sign in and back to /school', async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    const response = await GET(request());

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost/login?next=%2Fschool');
  });

  it('serves the class menu to a signed-in user, uncached', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } });

    const response = await GET(request());
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(html).toContain('<title>School · A School</title>');
    // Each class opens its own page: this trimester's, Pandas then Statistics, come first.
    // 2026-11-20: LLMs, the newest class, first.
    expect(html.indexOf('href="/llms"')).toBeGreaterThan(-1);
    expect(html.indexOf('href="/llms"')).toBeLessThan(html.indexOf('href="/pandas"'));
    expect(html.indexOf('href="/pandas"')).toBeGreaterThan(-1);
    expect(html.indexOf('href="/pandas"')).toBeLessThan(html.indexOf('href="/statistics"'));
    expect(html.indexOf('href="/statistics"')).toBeGreaterThan(-1);
    expect(html.indexOf('href="/statistics"')).toBeLessThan(html.indexOf('href="/coding"'));
    expect(html).toContain('href="/coding"');
    expect(html).toContain('href="/git"');
    expect(html).toContain('<h2>SQL</h2>');
    expect(html).toContain('href="/sql"');
    expect(html).toContain('href="/dreams-in-action"');
    // This trimester's classes on top (Linear Algebra since 2026-12-27); every earlier class in the Old lessons fold.
    const old = html.indexOf('<details class="old" id="old-lessons">');
    expect(html.indexOf('<h2 class="cat">This trimester</h2>')).toBeGreaterThan(-1);
    for (const href of ['/llm-fundamentals', '/linear-algebra']) {
      expect(html.indexOf(`href="${href}"`)).toBeGreaterThan(-1);
      expect(html.indexOf(`href="${href}"`)).toBeLessThan(old);
    }
    for (const href of [
      '/llms',
      '/ml-business',
      '/pandas',
      '/statistics',
      '/dreams-in-action',
      '/coding',
      '/git',
      '/sql',
    ]) {
      expect(html.indexOf(`href="${href}"`)).toBeGreaterThan(old);
    }
    expect(html).toContain('<span class="count">8 classes</span>');
  });
});
