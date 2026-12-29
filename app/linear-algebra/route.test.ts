import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClient, getUser } = vi.hoisted(() => {
  const getUser = vi.fn();
  const createClient = vi.fn(async () => ({ auth: { getUser } }));
  return { createClient, getUser };
});

vi.mock('@/lib/supabase/server', () => ({ createClient }));

import { GET } from './route';

type Card = { id: string; name: string; html: string; opens?: [number, string, string] };
type Lesson = {
  n: number;
  title: string;
  groups: { kind: string; name: string; cards: Card[] }[];
  practice: { id: string; setup: string; parts: [string, string][] }[];
  recap: string[];
};
type Cheat = { name: string; items: [string, string, string, number, string][] }[];

const request = () => new Request('http://localhost/linear-algebra');
const page = async () => {
  getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } });
  return GET(request());
};
/** The two JSON constants that scripts/laf-notes/build.py writes in the page. */
const built = (html: string) => {
  const cut = (from: string, to: string) => {
    const start = html.indexOf(from) + from.length;
    return html.slice(start, html.indexOf(to, start));
  };
  return {
    lessons: JSON.parse(`[${cut('const SESSIONS = [', '\n];')}]`) as Lesson[],
    cheat: JSON.parse(cut('const REF = ', ';\n/* END LESSONS */')) as Cheat,
  };
};

describe('/linear-algebra class page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a logged-out visitor to sign in and back to /linear-algebra', async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    const response = await GET(request());

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost/login?next=%2Flinear-algebra');
  });

  it('serves the page to a signed-in user, uncached, with its own storage', async () => {
    const response = await page();
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(html).toContain('<title>Linear Algebra · School</title>');
    expect(html).toContain("location.pathname.startsWith('/linear-algebra')");
    // Its own marks and notes, never another class's.
    expect(html).toContain('laf|');
    expect(html).not.toMatch(/['`"](llf|mlb|llms)[|-]/);
  });

  it('holds five lessons, each with notes, five ideas, code, answered exercises and a recap', async () => {
    const { lessons } = built(await (await page()).text());

    expect(lessons.map((s) => s.n)).toEqual([1, 2, 3, 4, 5]);
    for (const s of lessons) {
      const kinds = s.groups.map((g) => g.kind);
      expect(new Set(kinds)).toEqual(new Set(['notebook', 'slides', 'code']));
      expect(s.groups.find((g) => g.kind === 'slides')?.cards).toHaveLength(5);
      expect(s.recap.length).toBeGreaterThan(4);
      expect(s.practice.length).toBeGreaterThan(5);
      for (const x of s.practice) {
        expect(x.parts.length).toBeGreaterThan(0);
        for (const [question, answer] of x.parts) {
          expect(question).not.toBe('');
          expect(answer).not.toBe('');
        }
      }
    }
  });

  it('opens a worked example with numbers from a pill, on every card the user marked as unclear', async () => {
    const { lessons } = built(await (await page()).text());
    const examples = (n: number, id: string) => {
      const card = lessons[n - 1].groups.flatMap((g) => g.cards).find((c) => c.id === id);
      return [...(card?.html ?? '').matchAll(/<details class="nb-ex">([\s\S]*?)<\/details>/g)].map(
        (m) => m[1],
      );
    };

    // The notation, independence, the span and normalisation; one example for each of the three norms.
    for (const [id, count] of [
      ['operations', 2],
      ['independence', 2],
      ['basis', 1],
      ['three-norms', 3],
      ['unit', 2],
    ] as const) {
      const found = examples(1, id);
      expect(found, id).toHaveLength(count);
      for (const x of found) {
        expect(x).toMatch(/^<summary><span class="ex-pill">Example<\/span><span>[A-Z$<]/);
        expect(x, id).toMatch(/\\m\{-?\d/); // a vector or a matrix of numbers, not of letters
      }
    }
    // Every lesson has them, all closed at first.
    for (const s of lessons) {
      const html = s.groups.flatMap((g) => g.cards.map((c) => c.html)).join('');
      expect(html.split('class="nb-ex"').length - 1, s.title).toBeGreaterThan(6);
      expect(html).not.toMatch(/<details[^>]* open/);
    }
  });

  it('gives every card its own id, and every link a card to open', async () => {
    const { lessons, cheat } = built(await (await page()).text());
    const ids = lessons.flatMap((s) =>
      s.groups.flatMap((g) => g.cards.map((c) => `${s.n}|${c.id}`)),
    );

    expect(new Set(ids).size).toBe(ids.length);
    const links = [
      ...lessons.flatMap((s) => s.groups.flatMap((g) => g.cards.flatMap((c) => c.opens ?? []))),
    ];
    expect(links.length).toBeGreaterThan(0);
    for (const s of lessons) {
      for (const c of s.groups.flatMap((g) => g.cards)) {
        if (c.opens) expect(ids).toContain(`${c.opens[0]}|${c.opens[1]}`);
      }
    }
    for (const [, , , n, id] of cheat.flatMap((g) => g.items)) expect(ids).toContain(`${n}|${id}`);
  });

  it('carries maths as whole formulas, with nothing left raw in the text', async () => {
    const { lessons, cheat } = built(await (await page()).text());
    const html = JSON.stringify([lessons, cheat]);
    const all = [
      ...lessons.flatMap((s) => [
        ...s.groups.flatMap((g) => g.cards.map((c) => c.html)),
        ...s.practice.flatMap((x) => [x.setup, ...x.parts.flat()]),
        ...s.recap,
      ]),
      ...cheat.flatMap((g) => g.items.flatMap((i) => [i[0], i[1], i[2]])),
    ];
    const formula = /<(span|div) class="tex(?:-d)?">([\s\S]*?)<\/\1>/g;
    const formulas = all.flatMap((h) => [...h.matchAll(formula)].map((m) => m[2]));

    expect(formulas.length).toBeGreaterThan(900);
    for (const f of formulas) {
      const bare = f.replace(/\\[{}]/g, '');
      expect(bare.split('{').length, f).toBe(bare.split('}').length);
      expect(f.split('\\begin{').length, f).toBe(f.split('\\end{').length);
    }
    for (const h of all) {
      const text = h
        .replace(formula, '')
        .replace(/<pre[\s\S]*?<\/pre>|<code>[\s\S]*?<\/code>/g, '');
      expect(text).not.toMatch(/\$|\*\*|\\[a-z]/);
    }
    expect(html).not.toMatch(/<(script|style|iframe)|<[^>]*\son\w+=/i);
  });

  it('keeps highlights in the account, out of the notepad', async () => {
    const html = await (await page()).text();

    expect(html).toContain("const HL_NOTE = 'laf|hl|';");
    expect(html).toContain("k.startsWith('laf|') && !k.startsWith(HL_NOTE)");
    expect(html).toContain('hlMerge(all, before);');
  });
});
