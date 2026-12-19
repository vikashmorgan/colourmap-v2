/*
 * THE BRAIN — one place for everything, organised by one movement.
 *
 * 2026-12-19. Victor: "this whole app is about clarity... second brain for
 * you, second brain for a company, second brain for a city", and of the G
 * tree: "the way the information was organized was very confusing. The
 * categories...". "The one question is integration and unity."
 *
 * So nothing here is sorted into life compartments. Every item sits on one
 * path, from fragments to unity, as four rings of a mandala:
 *
 *   me     the centre: how you are, what you study, make and play
 *   us     the people you build with
 *   city   the place you act in together
 *   world  the mission, the horizon
 *
 * Inside a ring, a few clusters (a project or a theme). Inside a cluster,
 * cards: ideas, decisions, links, notes and steps. Steps also form the one
 * ordered "next steps" line above everything.
 *
 * Pure: no DOM, no database.
 */

export const RINGS = ['me', 'us', 'city', 'world'] as const;
export type Ring = (typeof RINGS)[number];

export const RING_LABELS: Record<Ring, string> = {
  me: 'Me',
  us: 'Us',
  city: 'City',
  world: 'World',
};

export const RING_LINES: Record<Ring, string> = {
  me: 'How you are, what you learn, make and play',
  us: 'The people you build with',
  city: 'Where we act together',
  world: 'The mission and the horizon',
};

export const KINDS = ['idea', 'decision', 'step', 'link', 'note'] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_LABELS: Record<Kind, string> = {
  idea: 'Idea',
  decision: 'Decision',
  step: 'Step',
  link: 'Link',
  note: 'Note',
};

export type BrainItem = {
  id: string;
  ring: Ring;
  cluster: string;
  kind: Kind;
  title: string;
  body: string | null;
  url: string | null;
  /** Order on the next-steps line. Only steps carry one. */
  position: number | null;
  done: boolean;
};

export type NewBrainItem = Omit<BrainItem, 'id' | 'done'> & { done?: boolean };

export const MAX_TITLE = 200;
export const MAX_BODY = 4000;
export const MAX_CLUSTER = 60;
/** One import, at most. A brain bigger than this comes in several. */
export const MAX_IMPORT = 1000;

export const isRing = (v: unknown): v is Ring =>
  typeof v === 'string' && (RINGS as readonly string[]).includes(v);

export const isKind = (v: unknown): v is Kind =>
  typeof v === 'string' && (KINDS as readonly string[]).includes(v);

const text = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
};

/** Only http(s) links are kept: a card is never a way to run a script. */
const link = (v: unknown): string | null => {
  const t = text(v, 2000);
  if (!t) return null;
  try {
    const u = new URL(t);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
};

export type ParsedImport = { items: NewBrainItem[]; skipped: number };

/**
 * Read an import: `{ items: [...] }` or a bare array. An item without a ring,
 * a cluster or a title is skipped and counted, never half-saved.
 */
export function parseImport(raw: unknown): ParsedImport | { error: string } {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)
      ? (raw as { items: unknown[] }).items
      : null;
  if (!list) return { error: 'expected a list of items' };
  if (list.length === 0) return { error: 'nothing to import' };
  if (list.length > MAX_IMPORT) return { error: `at most ${MAX_IMPORT} items at once` };

  const items: NewBrainItem[] = [];
  let skipped = 0;
  for (const entry of list) {
    const e = (entry ?? {}) as Record<string, unknown>;
    const ring = isRing(e.ring) ? e.ring : null;
    const cluster = text(e.cluster, MAX_CLUSTER);
    const title = text(e.title, MAX_TITLE);
    if (!ring || !cluster || !title) {
      skipped++;
      continue;
    }
    const kind: Kind = isKind(e.kind) ? e.kind : 'note';
    const position =
      kind === 'step' && typeof e.position === 'number' && Number.isFinite(e.position)
        ? Math.round(e.position)
        : null;
    items.push({
      ring,
      cluster,
      kind,
      title,
      body: text(e.body, MAX_BODY),
      url: link(e.url),
      position,
      done: e.done === true,
    });
  }
  return { items, skipped };
}

export type Cluster = { ring: Ring; name: string; items: BrainItem[] };

/** The order cards read in a cluster: what to do, then what was decided, then the rest. */
const KIND_ORDER: Record<Kind, number> = { step: 0, decision: 1, idea: 2, note: 3, link: 4 };

/**
 * Items grouped into clusters, ring by ring from the centre out. Clusters keep
 * the order they first appear in; cards are read steps first.
 */
export function clustersOf(items: BrainItem[]): Cluster[] {
  const byKey = new Map<string, Cluster>();
  for (const item of items) {
    const key = `${item.ring}|${item.cluster.toLowerCase()}`;
    let c = byKey.get(key);
    if (!c) {
      c = { ring: item.ring, name: item.cluster, items: [] };
      byKey.set(key, c);
    }
    c.items.push(item);
  }
  const all = [...byKey.values()];
  for (const c of all) {
    c.items.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
  }
  return RINGS.flatMap((r) => all.filter((c) => c.ring === r));
}

/**
 * The one line of next steps: open steps, in their order. A step with no
 * position goes after the ordered ones. Done steps leave the line.
 */
export function nextSteps(items: BrainItem[], limit = 7): BrainItem[] {
  return items
    .filter((i) => i.kind === 'step' && !i.done)
    .map((i, n) => ({ i, n }))
    .sort((a, b) => {
      const pa = a.i.position ?? Number.POSITIVE_INFINITY;
      const pb = b.i.position ?? Number.POSITIVE_INFINITY;
      return pa === pb ? a.n - b.n : pa - pb;
    })
    .slice(0, limit)
    .map(({ i }) => i);
}

/** Radius of each ring as a share of the mandala's half-size. The centre is a disc. */
export const RING_RADIUS: Record<Ring, number> = { me: 0.2, us: 0.45, city: 0.68, world: 0.9 };

/**
 * Each ring starts its clusters at a different angle, so they never line up
 * into spokes, and none sits at the very top, where the ring's name is.
 */
const RING_TURN: Record<Ring, number> = { me: 0.5, us: 0.3, city: 0.62, world: 0.42 };

export type Placed = { cluster: Cluster; angle: number; radius: number };

/**
 * Where each cluster sits: on its ring's circle, evenly spaced, starting a
 * little past the top. Angles in radians, radius as a share of the half-size.
 */
export function placeClusters(clusters: Cluster[]): Placed[] {
  const placed: Placed[] = [];
  for (const ring of RINGS) {
    const on = clusters.filter((c) => c.ring === ring);
    on.forEach((cluster, i) => {
      const angle = -Math.PI / 2 + ((i + RING_TURN[ring]) / on.length) * Math.PI * 2;
      placed.push({ cluster, angle, radius: RING_RADIUS[ring] });
    });
  }
  return placed;
}

/** The ring the pointer is over, from its distance to the centre as a share of the half-size. */
export function ringAt(share: number): Ring | null {
  if (share < 0 || share > 1) return null;
  let best: Ring | null = null;
  let gap = Number.POSITIVE_INFINITY;
  for (const r of RINGS) {
    const d = Math.abs(RING_RADIUS[r] - share);
    if (d < gap) {
      gap = d;
      best = r;
    }
  }
  return best;
}
