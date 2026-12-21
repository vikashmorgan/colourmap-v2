import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClient, getUser } = vi.hoisted(() => {
  const getUser = vi.fn();
  const createClient = vi.fn(async () => ({ auth: { getUser } }));
  return { createClient, getUser };
});

vi.mock('@/lib/supabase/server', () => ({ createClient }));

import { GET } from './route';

const request = () => new Request('http://localhost/llm-fundamentals');

describe('/llm-fundamentals class page', () => {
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

  it('serves lessons A to C and the project to a signed-in user, uncached', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } });

    const response = await GET(request());
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(html).toContain('<title>LLM Fundamentals · School</title>');
    // Sessions 1, 3 and 6 of the course, shown as lessons A, B and C.
    expect(html).toContain("{ n: 1, label: 'A', src: 'Class · session 1 notebook");
    expect(html).toContain("{ n: 2, label: 'B', src: 'Class · session 3 notebook");
    expect(html).toContain("{ n: 3, label: 'C', src: 'Class · session 6 notebook");
    expect(html).toContain(
      "sessLabel = (s) => (s.project ? 'Project' : `Lesson ${s.label ?? s.n}`)",
    );
    expect(html).toContain("{ n: 4, project: true, src: 'Group project");
    // Ideas and code in separate tabs; no code in the Ideas cards.
    expect(html).toContain("slides: { label: 'Ideas'");
    const ideaGroups = html.match(/\{ kind: 'slides'[\s\S]*?\n {4}\] \},/g) ?? [];
    expect(ideaGroups.length).toBeGreaterThan(10);
    expect(ideaGroups.filter((g) => g.includes(', f: `'))).toEqual([]);
    expect(html.match(/\{ kind: 'project', name: 'This lesson in the project'/g)).toHaveLength(3);
    // The key cards of each lesson.
    expect(html).toContain("id: 'temperature'");
    expect(html).toContain("id: 'rubric'");
    expect(html).toContain("id: 'backoff'");
    expect(html).toContain('def with_retries(send, max_attempts=5, base_delay=1.0):');
    // The notebooks block by block, in a Notebook tab that opens first (2026-12-19).
    expect(html).toContain('/* NOTEBOOK BLOCKS: generated from the course notebooks');
    expect(html).toContain("const TABS = { notebook: { label: 'Notebook'");
    expect(html.match(/ {4}\.\.\.NB\[[123]\],/g)).toHaveLength(3);
    const nb = JSON.parse(
      html.slice(html.indexOf('const NB = ') + 11, html.indexOf(';\n/* END NOTEBOOK BLOCKS */')),
    ) as Record<string, { kind: string; name: string; cards: { id: string; html: string }[] }[]>;
    for (const n of ['1', '2', '3']) {
      expect(nb[n].length).toBeGreaterThan(8);
      expect(nb[n].every((g) => g.kind === 'notebook')).toBe(true);
    }
    const blocks = Object.values(nb).flatMap((parts) => parts.flatMap((g) => g.cards));
    expect(new Set(blocks.map((c) => c.id)).size).toBeLessThan(blocks.length + 1);
    // every printed output of the run PDFs is placed under its code cell
    expect(
      blocks.map((c) => c.html.split('class="nb-out"').length - 1).reduce((a, b) => a + b, 0),
    ).toBeGreaterThan(40);
    expect(blocks.some((c) => c.html.includes('<details class="nb-sol">'))).toBe(true);
    // Only the tags the converter allows: no scripts, styles or event handlers from the notebooks.
    expect(blocks.some((c) => /<(script|style|iframe)|<[^>]*\son\w+=/i.test(c.html))).toBe(false);
    // Its own marks and notes, never another class's.
    expect(html).toContain('llf|');
    expect(html).not.toMatch(/['`"](mlb|llms)[|-]/);
    expect(html).toContain("location.pathname.startsWith('/llm-fundamentals')");
  });
});
