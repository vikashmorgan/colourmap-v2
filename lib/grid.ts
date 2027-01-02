/*
 * THE GRID — every page the app has today, as a network you move through.
 *
 * 2026-10-25. Martin: "imagine for the apps I have now how system of networks
 * would look like a videogame cool menu kind of thing". The tree
 * (`lib/branches.ts`) is a picture of a life, and much of it has no pages yet;
 * this is the opposite figure: only what exists, as hubs and nodes joined by
 * lines, with signals running along the links that are real.
 *
 * WHAT A NODE SAYS, AND ONLY THAT
 *
 *   online     opened this week (bright, slow pulse)
 *   idle       not opened lately, or never (dim, still there)
 *   prototype  a page that is still a sketch (dashed)
 *   satellite  a separate app, outside the grid
 *
 * No counts, no scores. "Online" is a fact read from when you last opened it.
 *
 * Pure: no DOM. Positions are fractions of the screen, 0..1.
 */

export type HubId = 'you' | 'sound' | 'mind' | 'learn' | 'engine' | 'play' | 'body' | 'studio';

export type GridNode = {
  href: string;
  label: string;
  /** One line on what it is. */
  line: string;
  /** Still a sketch. */
  prototype?: boolean;
  /** A standalone page served by a route handler: an ordinary link, not a client one. */
  plain?: boolean;
  /** A separate app. */
  external?: boolean;
};

export type Hub = {
  id: HubId;
  label: string;
  line: string;
  /** The hub's own small glow. Gold stays the main colour everywhere. */
  accent: string;
  nodes: GridNode[];
};

export const GOLD = '#C4A060';

/** The core first, then the ring clockwise from the top. */
export const HUBS: Hub[] = [
  {
    id: 'you',
    label: 'You',
    line: 'Your day, your road, your story',
    accent: '#f1dfb4',
    nodes: [
      { href: '/day', label: 'Focus', line: 'Today: check in, missions, what matters now' },
      { href: '/brain', label: 'Brain', line: 'Everything in one place: Me, Us, City, World' },
      { href: '/journey', label: 'Journey', line: 'Your life timeline and what you have mastered' },
      {
        href: '/progress-road',
        label: 'Progress road',
        line: 'The road you are walking, drawn',
        prototype: true,
      },
      { href: '/profile', label: 'Profile', line: 'Who is signed in, and the settings' },
    ],
  },
  {
    id: 'sound',
    label: 'Sound',
    line: 'Music made and played',
    accent: '#d46ab0',
    nodes: [
      { href: '/music', label: 'Music', line: 'Music Studio, Guitar Studio, Songs' },
      {
        href: 'https://chillmachine.vercel.app',
        label: 'Chill Machine',
        line: 'Piano, pads, beats and visuals: its own app',
        external: true,
      },
      {
        href: 'https://tunnelsurfer.vercel.app',
        label: 'TunnelSurfer',
        line: 'Ride the tunnel to the music: its own app',
        external: true,
      },
    ],
  },
  {
    id: 'mind',
    label: 'Mind',
    line: 'Thinking, writing, people',
    accent: '#5fc4d4',
    nodes: [
      { href: '/notebook', label: 'Notes', line: 'Every notebook, quick notes and deep dives' },
      { href: '/ai', label: 'AI', line: 'Think it through with the AI' },
      { href: '/sparks', label: 'Sparks', line: 'Ideas that light up, and their map' },
      { href: '/circles', label: 'Circles', line: 'Your team and the people around you' },
    ],
  },
  {
    id: 'learn',
    label: 'Learn',
    line: 'Classes, the world, the work',
    accent: '#6a8ce0',
    nodes: [
      { href: '/education', label: 'Education', line: 'Programs, and World mode for geopolitics' },
      { href: '/school', label: 'School', line: 'The way into every class', plain: true },
      { href: '/statistics', label: 'Statistics', line: 'Learn probability', plain: true },
      { href: '/pandas', label: 'Pandas', line: 'Load, select and filter tables', plain: true },
      { href: '/llms', label: 'LLMs', line: 'Train a model and measure its error', plain: true },
      {
        href: '/ml-business',
        label: 'ML for Business',
        line: 'Prove a model is worth using',
        plain: true,
      },
      {
        href: '/llm-fundamentals',
        label: 'LLM Fundamentals',
        line: 'Prompt, measure and call a model',
        plain: true,
      },
      {
        href: '/linear-algebra',
        label: 'Linear Algebra',
        line: 'The maths inside every model',
        plain: true,
      },
      {
        href: '/dreams-in-action',
        label: 'Dreams in Action',
        line: 'My ideas on going beyond this way of learning',
        plain: true,
      },
      { href: '/coding', label: 'Python', line: 'Learn Python, step by step', plain: true },
      { href: '/git', label: 'Git', line: 'Learn Git, step by step', plain: true },
      { href: '/sql', label: 'SQL', line: 'Learn SQL', plain: true },
      { href: '/research', label: 'Research', line: 'Shipping and trading research' },
      { href: '/proposal/cma-cgm', label: 'CMA CGM', line: 'The CMA CGM proposal' },
      { href: '/proposal/ferrari', label: 'Ferrari', line: 'The Ferrari proposal' },
    ],
  },
  {
    id: 'engine',
    label: 'Engine room',
    line: 'How the app itself is built',
    accent: '#c45a4a',
    nodes: [
      { href: '/workshop', label: 'Workshop', line: 'The app architecture' },
      { href: '/shipyard', label: 'Shipyard', line: 'Where finished work ships' },
      {
        href: '/extras',
        label: 'Extras',
        line: 'Overview demos and the quick scan',
        prototype: true,
      },
    ],
  },
  {
    id: 'play',
    label: 'Play',
    line: 'Stories to get lost in',
    accent: '#e08a3c',
    nodes: [
      {
        href: '/space-robots',
        label: 'Space Robots',
        line: 'The main menu of the game: the story, and every place to roam',
      },
      { href: '/entertainment', label: 'Billy', line: "Billy's infinite comic" },
      {
        href: '/geometry-field/drive',
        label: 'Space Race',
        line: 'Racing worlds: salt, coast, canyon, night, neon, sky',
      },
      {
        href: '/geometry-field/garage',
        label: 'Garage',
        line: 'Build your car or ship on the turntable',
      },
      {
        href: '/geometry-field/space',
        label: 'Space',
        line: 'A fleet battle by Jupiter: motherships, asteroids, pirates',
      },
      {
        href: '/space-combat',
        label: 'Space Combat',
        line: 'Straight into the ship battle against the pirates',
      },
      {
        href: '/sword-fights',
        label: 'Arena Sword Fights',
        line: 'Light blade fights in five arenas',
      },
      {
        href: '/mound-hunt',
        label: 'Mound Hunt',
        line: 'Go into the aliens\u2019 mounds and find their queen',
      },
      {
        href: '/story',
        label: 'Story',
        line: 'Shot down over Mars: the crash, the desert, the lizard men',
      },
      {
        href: '/radio-tower',
        label: 'Radio Tower',
        line: 'Take the old dish back from the robots, and see all of Mars',
      },
      {
        href: '/jacks-lake',
        label: 'Jack\u2019s Lake',
        line: 'Over the jetty to Crocodile Jack, his piranhas and his party',
      },
      {
        href: '/jacks-lake/yoga',
        label: 'Jack\u2019s Morning Yoga',
        line: 'On the roof over his lake, with a banana for a coach',
      },
      {
        href: '/jacks-lake/platform',
        label: 'Jack\u2019s Yoga on the Water',
        line: 'On a wooden platform on his lake, with his men on guard',
      },
      {
        href: '/lizard-rider',
        label: 'Lizard Rider',
        line: 'Ride a fire-spitting lizard against crabs and termites',
      },
      {
        href: '/geometry-field/mothership',
        label: 'Mothership',
        line: 'Walk the Rebel mothership: hangar, command room, temple',
      },
      {
        href: '/geometry-field/ride',
        label: 'Lizard Ride',
        line: 'Ride a copper robot lizard over the dunes of Mars',
      },
      {
        href: '/hover-bike',
        label: 'Hover Bike',
        line: 'Ride a yellow bike with three jets over the dunes of Mars',
      },
      {
        href: '/camp-race',
        label: 'Round the Camp',
        line: 'Race the bikers up a green river and through glowing mushrooms',
      },
      {
        href: '/petit-velo',
        label: 'Petit Vélo',
        line: 'A tiny bicycle with rockets and a bell, over the dunes of Mars',
      },
      {
        href: '/geometry-field/megalodon',
        label: 'Megalodon Ride',
        line: 'Ride a golden mechanical shark with laser eyes through space',
      },
      {
        href: '/rebel-town',
        label: 'Rebel Town',
        line: 'Walk to the market under the crashed ship',
      },
      {
        href: '/robot-builder',
        label: 'Robot Builder',
        line: 'Build your own robot on Mars: head, body, clothes and paint',
      },
      {
        href: '/pirate-town',
        label: 'Pirate Town',
        line: 'Walk through the iron gate, down to the shipyard',
      },
      {
        href: '/pirate-outpost',
        label: 'Hidden Outpost',
        line: 'Find the gap in the rocks, and the camp inside',
      },
      {
        href: '/neon-street',
        label: 'Neon Street',
        line: 'Walk under the signs of the main city on Mars, at night',
      },
    ],
  },
  {
    id: 'body',
    label: 'Body',
    line: 'What you are running on',
    accent: '#5fae6a',
    nodes: [
      {
        href: '/health',
        label: 'Health',
        line: 'Knee, shoulder and feet, day by day',
        plain: true,
      },
      { href: '/life-scan', label: 'Life scan', line: 'A scan of how life is going' },
      { href: '/programs', label: 'Programs', line: 'Routines to follow' },
    ],
  },
  {
    id: 'studio',
    // "The categories in circle G menu should be Art instead of Studio" (2026-10-26).
    label: 'Art',
    line: 'Visual art and the tools to make it',
    accent: '#9a7ad4',
    nodes: [
      {
        href: '/geometry-field',
        label: 'Geometry',
        line: 'The Geometry Builder: stars, wind, figures',
      },
      {
        href: '/geometry-field/city',
        label: 'City of Dreams',
        line: 'The golden city and the neon city, piece by piece; fly through it',
      },
      {
        href: '/geometry-field/city/vision',
        label: 'City vision',
        line: 'How far the City of Dreams can go in a year',
      },
      {
        href: '/geometry-field/riverdust',
        label: 'Riverdust',
        line: 'A desert town in designs: flags, tents, souk, race gate',
      },
      { href: '/art/flow', label: 'Flow', line: 'AI Sculptures, the Flow collection' },
      {
        href: '/art/butterflies',
        label: 'Butterflies',
        line: 'Liquid Butterflies and Forms: flower, heart, volcano, thangka',
      },
      {
        href: '/art/light',
        label: 'Light',
        line: 'Light Bodies: eclipse, enlightenment, a drop of light',
      },
      { href: '/figures', label: 'Figures', line: '3D figures' },
      { href: '/figure-stars', label: 'Figure stars', line: 'Figures drawn in stars' },
      { href: '/figure-stars-trio', label: 'Trio', line: 'Three figures in stars' },
      { href: '/build-lab', label: 'Build lab', line: 'Creator space', prototype: true },
      { href: '/atlas', label: 'Atlas', line: 'The living atlas', prototype: true },
      { href: '/studios', label: 'Studios', line: 'Colour studios' },
    ],
  },
];

export const hubById = (id: HubId): Hub => HUBS.find((h) => h.id === id) as Hub;

/** Links between hubs that carry something real, and what passes along them. */
export const SIGNALS: { from: HubId; to: HubId; what: string }[] = [
  { from: 'body', to: 'you', what: 'how the body is, into the day' },
  { from: 'mind', to: 'learn', what: 'the AI helps you learn' },
  { from: 'studio', to: 'sound', what: 'visuals that play to music' },
  { from: 'play', to: 'studio', what: 'the comic uses the figures' },
  { from: 'mind', to: 'you', what: 'notes feed the day' },
];

export type Point = { x: number; y: number };

/** Where the core sits. */
export const CORE: Point = { x: 0.5, y: 0.5 };

/**
 * Where ring hub `i` of `n` sits: on an ellipse round the core, the first at
 * the top. Narrow screens get a taller ellipse so labels do not collide.
 */
export function hubPoint(i: number, n: number, aspect = 1): Point {
  const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
  const rx = aspect < 0.8 ? 0.36 : 0.32;
  const ry = aspect < 0.8 ? 0.36 : 0.38;
  return { x: CORE.x + Math.cos(a) * rx, y: CORE.y + Math.sin(a) * ry };
}

/** Where node `i` of `n` sits round its hub once zoomed in (the hub in the middle). */
export function nodePoint(i: number, n: number, aspect = 1): Point {
  const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
  const r = n > 6 ? 0.36 : 0.3;
  const rx = aspect < 0.8 ? r * 1.05 : r * 0.85;
  const ry = aspect < 0.8 ? r * 0.85 : r;
  return { x: CORE.x + Math.cos(a) * rx, y: CORE.y + Math.sin(a) * ry };
}

/** Where a hub's satellites sit in the overview: further out, beyond the hub. */
export function satellitePoint(hub: Point, k: number, n: number): Point {
  const dx = hub.x - CORE.x;
  const dy = hub.y - CORE.y;
  const len = Math.hypot(dx, dy) || 1;
  const spread = (k - (n - 1) / 2) * 0.16;
  const out = 0.11;
  return {
    x: Math.min(0.96, Math.max(0.04, hub.x + (dx / len) * out - (dy / len) * spread)),
    y: Math.min(0.96, Math.max(0.04, hub.y + (dy / len) * out + (dx / len) * spread)),
  };
}

export type Dir = 'up' | 'down' | 'left' | 'right';

/**
 * The point an arrow key moves to from `from`: the nearest one in that
 * direction, with straight-on beating off to the side. `null` when there is
 * nothing that way.
 */
export function nextInDirection(points: Point[], from: number, dir: Dir): number | null {
  const o = points[from];
  if (!o) return null;
  let best: number | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  points.forEach((p, i) => {
    if (i === from) return;
    const dx = p.x - o.x;
    const dy = p.y - o.y;
    const along = dir === 'right' ? dx : dir === 'left' ? -dx : dir === 'down' ? dy : -dy;
    const side = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    if (along <= 1e-6) return;
    const score = along + side * 2;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

/* ── When you last opened it ─────────────────────────────────────────── */

export const VISITS_KEY = 'cb-grid-visits';

const DAY = 24 * 60 * 60 * 1000;

/** Online means opened in the last week. */
export const ONLINE_FOR = 7 * DAY;

export type Visits = Record<string, number>;

/** The path a visit is filed under: no query, no hash, no trailing slash. */
export function visitKey(href: string): string {
  const path = href.split(/[?#]/)[0] ?? href;
  return path.length > 1 ? path.replace(/\/$/, '') : path;
}

export function parseVisits(raw: string | null): Visits {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw) as unknown;
    if (!v || typeof v !== 'object') return {};
    const out: Visits = {};
    for (const [k, t] of Object.entries(v as Record<string, unknown>)) {
      if (typeof t === 'number' && Number.isFinite(t)) out[k] = t;
    }
    return out;
  } catch {
    return {};
  }
}

export function withVisit(visits: Visits, href: string, now: number): Visits {
  return { ...visits, [visitKey(href)]: now };
}

export const isOnline = (visits: Visits, href: string, now: number): boolean => {
  const t = visits[visitKey(href)];
  return t !== undefined && now - t < ONLINE_FOR;
};

/** A hub is online when any of its nodes is. */
export const hubOnline = (visits: Visits, hub: Hub, now: number): boolean =>
  hub.nodes.some((n) => isOnline(visits, n.href, now));

/** "today", "yesterday", "4 days ago", "not yet". */
export function lastSeen(visits: Visits, href: string, now: number): string {
  const t = visits[visitKey(href)];
  if (t === undefined) return 'not yet';
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const days = Math.ceil((today.getTime() - t) / DAY);
  if (t >= today.getTime()) return 'today';
  if (days <= 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return 'a while ago';
}

/** Saves a visit in this browser; never throws. */
export function recordVisit(href: string, now = Date.now()): void {
  try {
    const visits = parseVisits(window.localStorage.getItem(VISITS_KEY));
    window.localStorage.setItem(VISITS_KEY, JSON.stringify(withVisit(visits, href, now)));
  } catch {
    // Private window or blocked storage: the grid just shows everything idle.
  }
}

export function readVisits(): Visits {
  try {
    return parseVisits(window.localStorage.getItem(VISITS_KEY));
  } catch {
    return {};
  }
}

/* ── The quick menu: the life tree, a wheel, or a terminal (components/GridMenu.tsx) ── */

export type MenuMode = 'tree' | 'wheel' | 'terminal';

export const MENU_MODES: MenuMode[] = ['tree', 'wheel', 'terminal'];

/** Renamed 2026-10-30 when the tree became the first look, so G opens on it once even after a wheel was kept. */
export const MENU_MODE_KEY = 'cb-grid-menu-look';

export const parseMenuMode = (raw: string | null): MenuMode =>
  raw === 'terminal' || raw === 'wheel' ? raw : 'tree';

/** Where item `i` of `n` sits on a wheel of radius `r` round (0, 0): the first at the top, then clockwise. */
export function wheelPoint(i: number, n: number, r: number): Point {
  const a = -Math.PI / 2 + (i / Math.max(n, 1)) * Math.PI * 2;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
}

/** The next index round a ring of `n`, either way, wrapping. */
export const step = (i: number, n: number, by: number): number =>
  n <= 0 ? 0 : (((i + by) % n) + n) % n;

/** The key that opens the quick menu, unless the person is typing somewhere. */
export function isMenuKey(
  e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean },
  typing: boolean,
): boolean {
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return false;
  return e.key === 'g' || e.key === 'G' || e.key === '`';
}

/**
 * Where a page sits on the map (2026-11-19, the shared menu tab: "they all keep their own menu but
 * connect well"): its hub and its page, the page whose address is the longest start of the path.
 * Null off the map.
 */
export function placeOf(pathname: string | null): { hub: Hub; node: GridNode } | null {
  if (!pathname) return null;
  const path = pathname.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  let best: { hub: Hub; node: GridNode } | null = null;
  for (const hub of HUBS)
    for (const node of hub.nodes) {
      if (node.external) continue;
      const h = node.href.split('?')[0];
      if (path !== h && !path.startsWith(`${h}/`)) continue;
      if (!best || h.length > best.node.href.split('?')[0].length) best = { hub, node };
    }
  return best;
}

/** Opens a page: a separate app in a new tab, a standalone page by a full load, an app screen by the router. */
export function openNode(node: GridNode, push: (href: string) => void): void {
  recordVisit(node.href);
  if (node.external) window.open(node.href, '_blank', 'noopener');
  else if (node.plain) window.location.assign(node.href);
  else push(node.href);
}
