import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/*
 * Highlights in the account, on every School page (2026-12-27). The pages are self-contained,
 * so each carries its own copy of the same block; this keeps the copies the same and runs it.
 */
const PAGES = {
  coding: 'coding',
  sql: 'sql',
  statistics: 'stats',
  pandas: 'pandas',
  llms: 'llms',
  'ml-business': 'mlb',
  'llm-fundamentals': 'llf',
  'linear-algebra': 'laf',
};
const read = (page: string) => readFileSync(`content/${page}/index.html`, 'utf8');
const blockOf = (html: string) => {
  const start = html.indexOf('/* Highlights in the account:');
  return html.slice(start, html.indexOf('/* End of highlights in the account. */', start));
};

type Highlight = { id: string; key: string; text: string; occ: number; color: string };
type Row = { id: string; itemKey: string; kind: string; body: string };

/** The notes API, shared by every computer. */
function account() {
  const rows: Row[] = [];
  const state = { rows, online: true, next: 1 };
  const fetch = async (url: string, init?: { method?: string; body?: string }) => {
    if (!state.online) throw new Error('offline');
    if (init?.method === 'DELETE') {
      const at = rows.findIndex((r) => r.id === url.split('/').pop());
      if (at >= 0) rows.splice(at, 1);
      return { ok: true };
    }
    if (init?.method !== 'POST') return { ok: true, json: async () => ({ notes: [...rows] }) };
    const asked = JSON.parse(init.body ?? '').notes as {
      key: string;
      kind: string;
      body: string;
    }[];
    if (asked.length > 500 || asked.some((n) => n.body.length > 2000)) return { ok: false };
    const made = asked.map((n) => ({
      id: `n${state.next++}`,
      itemKey: n.key,
      kind: n.kind,
      body: n.body,
    }));
    rows.push(...made);
    return { ok: true, json: async () => ({ notes: made }) };
  };
  return { ...state, state, fetch };
}

/** One computer with the page open: the page's own block over a small browser. */
function computer(server: ReturnType<typeof account>, held: Highlight[] = []) {
  const store: Record<string, unknown> = {};
  const document = { addEventListener: () => {}, querySelectorAll: () => [] };
  const make = new Function(
    'highlights, store, fetch, document, CSS',
    `const HL_KEY = 'x-highlights', HL_NOTE = 'x|hl|', NOTES_URL = '/api/coding/notes';
     const readStore = (k, empty) => store[k] ?? empty;
     const writeStore = (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); };
     const saveHighlights = () => writeStore(HL_KEY, highlights);
     const hlOnBrain = () => true, hlSay = () => {}, hlApply = () => {};
     ${blockOf(read('sql'))}
     return {
       list: () => highlights,
       add: h => { highlights.push(h); return hlSend([h]); },
       remove: hlRemove,
       visit: async () => {
         const before = new Set(highlights.map(h => h.id));
         try { hlMerge((await (await fetch(NOTES_URL)).json()).notes, before); } catch (e) {}
       },
     };`,
  );
  const page = make(held, store, server.fetch, document, { escape: (s: string) => s });
  const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
  return {
    texts: () => (page.list() as Highlight[]).map((h) => h.text).sort(),
    add: async (h: Highlight) => {
      await page.add(h);
    },
    remove: async (id: string) => {
      page.remove(id);
      await settle();
    },
    visit: async () => {
      await page.visit();
      await settle();
    },
  };
}
const passage = (id: string, text: string, color = 'yellow'): Highlight => ({
  id,
  key: 's1|card',
  text,
  occ: 0,
  color,
});

describe('highlights in the account, on every School page', () => {
  it('is the same on all eight pages, each under its own key and out of its notes', () => {
    const block = blockOf(read('sql'));
    expect(block.length).toBeGreaterThan(3000);
    for (const [page, prefix] of Object.entries(PAGES)) {
      const html = read(page);
      expect(blockOf(html), page).toBe(block);
      expect(html, page).toContain(`const HL_NOTE = '${prefix}|hl|';`);
      expect(html, page).toMatch(/hlMerge\(all, (before|hlBefore)\);/);
      expect(html, page).toContain('hlSend([h]);');
      if (page !== 'coding') expect(html, page).toContain('&& !k.startsWith(HL_NOTE);');
    }
    // The Python page's own keys have no class name in front: it leaves out all the others.
    expect(read('coding')).toContain(
      '!/^(sql|stats|pandas|llms|llf|mlb|laf|dreams|grid|coding)\\|/.test(n.itemKey)',
    );
  });

  it('joins what each computer already had, a passage marked on both only once', async () => {
    const server = account();
    const laptop = computer(server, [passage('a', 'alpha'), passage('b', 'shared', 'green')]);
    const desktop = computer(server, [passage('c', 'gamma'), passage('d', 'shared', 'pink')]);

    await laptop.visit();
    await desktop.visit();
    await laptop.visit();

    expect(laptop.texts()).toEqual(['alpha', 'gamma', 'shared']);
    expect(desktop.texts()).toEqual(['alpha', 'gamma', 'shared']);
    expect(server.rows).toHaveLength(3);
  });

  it('follows an addition and a removal to the other computer', async () => {
    const server = account();
    const laptop = computer(server);
    const desktop = computer(server);
    await laptop.add(passage('a', 'alpha'));
    await desktop.visit();
    expect(desktop.texts()).toEqual(['alpha']);

    await desktop.remove('a');
    await laptop.visit();
    expect(laptop.texts()).toEqual([]);
  });

  it('keeps what was done offline, and sends it at the next visit', async () => {
    const server = account();
    const laptop = computer(server, [passage('a', 'alpha')]);
    const desktop = computer(server);
    await laptop.visit();

    server.state.online = false;
    await laptop.add(passage('b', 'beta'));
    await laptop.remove('a');
    await laptop.visit();
    expect(laptop.texts()).toEqual(['beta']);

    server.state.online = true;
    await laptop.visit();
    await desktop.visit();
    expect(desktop.texts()).toEqual(['beta']);
  });

  it('sends a long history whole, and never lets one oversized highlight block the rest', async () => {
    const server = account();
    const many = Array.from({ length: 450 }, (_, i) => passage(`h${i}`, `text ${i}`));
    const laptop = computer(server, [passage('big', 'x'.repeat(2500)), ...many]);

    await laptop.visit();

    expect(server.rows).toHaveLength(450);
    expect(laptop.texts()).toHaveLength(451);
  });
});
