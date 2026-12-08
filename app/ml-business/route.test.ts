import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClient, getUser } = vi.hoisted(() => {
  const getUser = vi.fn();
  const createClient = vi.fn(async () => ({ auth: { getUser } }));
  return { createClient, getUser };
});

vi.mock('@/lib/supabase/server', () => ({ createClient }));

import { GET } from './route';

const request = () => new Request('http://localhost/ml-business');

describe('/ml-business class page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a logged-out visitor to sign in and back to /ml-business', async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    const response = await GET(request());

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost/login?next=%2Fml-business');
  });

  it('serves lessons 1 to 4 to a signed-in user, uncached', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } });

    const response = await GET(request());
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(html).toContain('<title>ML for Business · School</title>');
    // Lesson 1: framing the bank marketing problem, and the duration leak.
    expect(html).toContain("{ n: 1, src: 'Class · session 1 slides and handout");
    expect(html).toContain("short: 'Framing'");
    expect(html).toContain("id: 'duration'");
    // Lesson 2: evaluate_pipeline() and the leak on pure noise.
    expect(html).toContain(
      "{ n: 2, src: 'Class · session 2 slides and handout', short: 'Validation'",
    );
    expect(html).toContain('def evaluate_pipeline(X, y, model, k=5):');
    // Lesson 3: costs, metrics by hand, ROC.
    expect(html).toContain("{ n: 3, src: 'Class · session 3 slides and handout', short: 'Metrics'");
    // Lesson 4: the project, its eight sections and the defence.
    // Each class session reads in three tracks: the slides, the coding lab, the group project.
    expect(html.match(/\{ n: [123], src:[^\n]*\n {4}\{ kind: 'slides'/g)).toHaveLength(3);
    expect(html.match(/\{ kind: 'project', name: 'This session in the report'/g)).toHaveLength(3);
    expect(html).toContain("opens: [4, 's2', 'Open section 2 in the group project']");
    // One tab at a time: Slides (the ideas, no code) or Code (the lab, your file, the project).
    expect(html).toContain("const TABS = { slides: { label: 'Slides'");
    expect(html).toContain("code: { label: 'Code'");
    const slideCards = html.match(/\n {6}\{ id: "sl[123]-[^\n]*/g) ?? [];
    expect(slideCards.length).toBeGreaterThan(30);
    expect(slideCards.filter((c) => c.includes(', f: `'))).toEqual([]);
    expect(html).toContain("id: 'split-code'");
    expect(html).toContain("id: 'matrix-code'");
    // Under the exercises, a place for your own questions and notes.
    expect(html).toContain('data-add="+ Write a question or note"');
    expect(html).toContain('id: "sl1-six"');
    expect(html).toContain('id: "sl2-noise"');
    expect(html).toContain('id: "sl3-auc"');
    // The group project is labelled as such, never as a class session.
    expect(html).toContain("{ n: 4, project: true, src: 'Group project");
    expect(html).toContain("s.project ? 'Group project' : `Session ${s.n}`");
    expect(html).toContain('def find_optimal_threshold(');
    expect(html).toContain('def compute_expected_value(');
    // Its own marks and notes, never the LLMs class's.
    expect(html).toContain('mlb|');
    expect(html).not.toMatch(/['`"]llms[|-]/);
    // None of the LLMs class's per-session extras leak in.
    expect(html).toContain('const STORY = {};');
    expect(html).not.toContain('Cheat sheet</b>');
    expect(html).toContain("location.pathname.startsWith('/ml-business')");
  });
});
