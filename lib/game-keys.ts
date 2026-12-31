/**
 * The keys of the games on a computer (docs/specs/drive-keys.md): what each key does in each game,
 * the player's own choices, and their names. Pure but for the last part, which keeps the choices on
 * this device. A key is its place on the keyboard (KeyboardEvent.code), so W A S D sit under the
 * same fingers on a French or Swiss keyboard as on an English one.
 */

export interface KeyAction {
  id: string;
  /** What it does, on the Keys page. */
  label: string;
  /** The same in a word or two, for the line of keys on the screen; left out, it is not in it. */
  hint?: string;
  /** The key it has until the player gives it another. */
  key: string;
  /** The key the game itself listens to, where that is not `key`. */
  emit?: string;
  /** More keys that always do it too, unless the player gives one to something else. */
  also?: string[];
}

export interface GameKeySet {
  /** What the four moving keys do, in the line of keys; empty where nothing moves. */
  move: string;
  actions: KeyAction[];
  /** One more thing to know, under the list. */
  note?: string;
}

const moves = (up: string, down: string, left: string, right: string): KeyAction[] => [
  { id: 'up', label: up, key: 'KeyW', also: ['ArrowUp'] },
  { id: 'left', label: left, key: 'KeyA', also: ['ArrowLeft'] },
  { id: 'down', label: down, key: 'KeyS', also: ['ArrowDown'] },
  { id: 'right', label: right, key: 'KeyD', also: ['ArrowRight'] },
];
const walking = moves('Walk forward', 'Walk back', 'Turn left', 'Turn right');
/** On foot: with a moving key it goes that way. */
const ROLL_KEY: KeyAction = {
  id: 'roll',
  label: 'Roll the way you hold',
  hint: 'roll',
  key: 'KeyR',
};
/** In every game with sound; `KeyMap` does it itself, so no game has to listen for it. */
const SOUND_KEY: KeyAction = { id: 'sound', label: 'Sound on or off', key: 'KeyM' };
const riding = moves('Faster', 'Slower', 'Turn left', 'Turn right');

export const GAME_KEYS = {
  space: {
    move: 'steer',
    actions: [
      ...moves('Climb', 'Dive', 'Turn left', 'Turn right'),
      { id: 'fire', label: 'Fire', hint: 'fire', key: 'Space' },
      { id: 'boost', label: 'Boost', hint: 'boost', key: 'ShiftLeft' },
      { id: 'gun', label: 'Next gun', hint: 'switch gun', key: 'KeyQ' },
      { id: 'attack', label: 'The gun’s attack', hint: 'its attack', key: 'KeyX' },
      { id: 'shockwave', label: 'Shockwave', hint: 'Shockwave', key: 'KeyF' },
      { id: 'roll', label: 'Roll', hint: 'roll', key: 'KeyR' },
      { id: 'squadron', label: 'Call the squadron', hint: 'squadron', key: 'KeyC' },
      { id: 'target', label: 'Next target', hint: 'next target', key: 'Tab' },
      { id: 'lock', label: 'Lock on or off', hint: 'lock', key: 'KeyL' },
      { id: 'view', label: 'Change the view', hint: 'view', key: 'KeyV' },
      { id: 'design', label: 'Design your ship', hint: 'design', key: 'KeyE' },
      SOUND_KEY,
    ],
    note: 'Press left or right twice quickly to roll that way. Hold boost with no pirate near for the travel drive. In the race, Space is the brake and Shift the flame.',
  },
  blade: {
    move: 'walk',
    actions: [
      ...moves('Walk forward', 'Walk back', 'Left', 'Right'),
      { id: 'jump', label: 'Jump', hint: 'jump', key: 'Space' },
      {
        id: 'strike',
        label: 'Strike',
        hint: 'strike',
        key: 'KeyE',
        emit: 'KeyJ',
        also: ['KeyJ', 'Enter'],
      },
      { id: 'guard', label: 'Guard (hold)', hint: 'guard', key: 'ShiftLeft', also: ['KeyK'] },
      { id: 'push', label: 'Force', hint: 'Force', key: 'KeyF', also: ['KeyL'] },
      { id: 'special', label: 'Special, when its button is up', hint: 'special', key: 'KeyX' },
      { id: 'pulse', label: 'Sand pulse, in the arenas', key: 'KeyQ' },
      { id: 'sand', label: 'Sand in the eyes, in the arenas', key: 'KeyR' },
      SOUND_KEY,
    ],
    note: 'When the blades lock, press strike again and again.',
  },
  ride: {
    move: 'ride',
    actions: [
      ...riding,
      { id: 'fire', label: 'Fire', hint: 'fire', key: 'Space' },
      { id: 'boost', label: 'Superboost', hint: 'superboost', key: 'ShiftLeft' },
      {
        id: 'leap',
        label: 'Leap',
        hint: 'leap (hold: higher)',
        key: 'KeyC',
        emit: 'KeyJ',
        also: ['KeyJ'],
      },
      {
        id: 'kickflip',
        label: 'Kickflip',
        hint: 'kickflip',
        key: 'KeyX',
        emit: 'KeyK',
        also: ['KeyK'],
      },
      { id: 'stand', label: 'Stand up; on foot, roll', hint: 'stand up, roll', key: 'KeyR' },
      { id: 'fireball', label: 'Fireball', hint: 'fireball', key: 'KeyQ' },
      { id: 'gun', label: 'Next weapon', hint: 'weapon', key: 'KeyG' },
      {
        id: 'act',
        label: 'Jump on, get off',
        hint: 'jump on, get off',
        key: 'KeyE',
        also: ['Enter'],
      },
      { id: 'door', label: 'Step through a door', hint: 'step through a door', key: 'KeyF' },
      SOUND_KEY,
    ],
    note: 'Hold leap longer to jump higher.',
  },
  shark: {
    move: 'swim',
    actions: [
      ...moves('Climb', 'Dive', 'Turn left', 'Turn right'),
      { id: 'fire', label: 'Laser eyes', hint: 'laser eyes', key: 'Space' },
      { id: 'lunge', label: 'Lunge', hint: 'lunge', key: 'ShiftLeft', also: ['KeyJ'] },
      SOUND_KEY,
    ],
  },
  velo: {
    move: 'ride',
    actions: [
      ...riding,
      { id: 'bell', label: 'Bell', hint: 'bell', key: 'Space' },
      { id: 'hop', label: 'Hop', hint: 'hop', key: 'KeyE', emit: 'KeyJ', also: ['KeyJ'] },
      { id: 'rockets', label: 'Rockets', hint: 'rockets', key: 'ShiftLeft' },
      SOUND_KEY,
    ],
  },
  bike: {
    move: 'ride',
    actions: [
      ...riding,
      {
        id: 'leap',
        label: 'Leap, and turn over in the air',
        hint: 'leap (again: flip)',
        key: 'Space',
      },
      { id: 'boost', label: 'Boost', hint: 'boost', key: 'ShiftLeft' },
      SOUND_KEY,
    ],
  },
  glide: {
    move: 'fly',
    actions: [
      ...riding,
      { id: 'climb', label: 'Climb, while you hold it', hint: 'climb', key: 'Space' },
      { id: 'dash', label: 'Dash', hint: 'dash', key: 'ShiftLeft' },
      SOUND_KEY,
    ],
  },
  roamShip: {
    move: 'steer',
    actions: [
      ...moves('Climb', 'Dive', 'Turn left', 'Turn right'),
      { id: 'fire', label: 'Fire', hint: 'fire', key: 'Space' },
      { id: 'boost', label: 'Boost, for as long as you hold it', hint: 'boost', key: 'ShiftLeft' },
      SOUND_KEY,
    ],
    note: 'It flies by itself and keeps its height. The longer you boost, the faster it goes.',
  },
  ship: {
    move: 'walk',
    actions: [
      ...walking,
      { id: 'run', label: 'Run', hint: 'run', key: 'ShiftLeft' },
      { id: 'act', label: 'Talk, open, step in', hint: 'talk, open', key: 'KeyE', also: ['Enter'] },
      ROLL_KEY,
      { id: 'fire', label: 'Fire, with a gun in hand', hint: 'fire', key: 'Space' },
      { id: 'gun', label: 'Next gun', hint: 'next gun', key: 'KeyG' },
      { id: 'before', label: 'Ship before, in the hangar', key: 'KeyQ' },
      { id: 'after', label: 'Next ship, in the hangar', key: 'KeyF' },
      SOUND_KEY,
    ],
    note: 'With no gun in hand, the fire key talks and opens too.',
  },
  town: {
    move: 'walk',
    actions: [
      ...walking,
      { id: 'run', label: 'Run', hint: 'run', key: 'ShiftLeft' },
      ROLL_KEY,
      { id: 'sit', label: 'Sit down with the fortune teller, get up', key: 'KeyE' },
      SOUND_KEY,
    ],
    note: 'Drag the picture with the mouse to look around.',
  },
  storyFight: {
    move: 'steer',
    actions: [
      ...moves('Climb', 'Dive', 'Turn left', 'Turn right'),
      { id: 'fire', label: 'Fire', hint: 'fire', key: 'Space' },
      { id: 'boost', label: 'Boost', hint: 'boost', key: 'ShiftLeft' },
      { id: 'roll', label: 'Roll', hint: 'roll', key: 'KeyR' },
      SOUND_KEY,
    ],
  },
  story: {
    move: 'walk',
    actions: [
      ...walking,
      { id: 'fire', label: 'Fire', hint: 'fire', key: 'Space' },
      ROLL_KEY,
      { id: 'punch', label: 'Punch', hint: 'punch', key: 'KeyE' },
      { id: 'gun', label: 'Next weapon', hint: 'weapon', key: 'KeyG' },
      { id: 'skip', label: 'Skip a film', key: 'Enter' },
      SOUND_KEY,
    ],
    note: 'Aim with the mouse.',
  },
  rebels: {
    move: '',
    actions: [
      { id: 'hit', label: 'Punch; hold it to push with your arm', hint: 'punch', key: 'Space' },
      { id: 'duck', label: 'Duck', hint: 'duck', key: 'KeyS', also: ['ArrowDown'] },
      { id: 'big', label: 'Wreck him, when its button is up', hint: 'wreck him', key: 'KeyE' },
      { id: 'skip', label: 'Skip a film', key: 'Enter' },
      SOUND_KEY,
    ],
  },
  storyTown: {
    move: 'walk',
    actions: [
      ...walking,
      { id: 'run', label: 'Run', hint: 'run', key: 'ShiftLeft' },
      ROLL_KEY,
      {
        id: 'skip',
        label: 'Go on, in a talk or a film',
        hint: 'go on',
        key: 'Space',
        emit: 'Enter',
        also: ['Enter'],
      },
      SOUND_KEY,
    ],
    note: 'Drag the picture with the mouse to look around.',
  },
  cover: {
    move: 'walk',
    actions: [
      ...moves('Walk forward', 'Walk back', 'Left', 'Right'),
      { id: 'fire', label: 'Fire', hint: 'fire', key: 'Space', also: ['KeyF'] },
      { id: 'crouch', label: 'Crouch and hide, stand up', hint: 'crouch', key: 'KeyC' },
      { id: 'punch', label: 'Punch', hint: 'punch', key: 'KeyE' },
      { id: 'freeze', label: 'Freeze time', hint: 'freeze', key: 'KeyQ', also: ['KeyV'] },
      SOUND_KEY,
    ],
    note: 'Aim with the mouse. While time stands still, 1 to 4 pick a part, left and right the robot, Enter shoots and Esc goes back.',
  },
  arena: {
    move: 'move',
    actions: [
      ...moves('Up', 'Down', 'Left', 'Right'),
      { id: 'dodge', label: 'Dodge', hint: 'dodge', key: 'Space' },
      { id: 'slash', label: 'Slash', hint: 'slash', key: 'KeyF', emit: 'KeyJ', also: ['KeyJ'] },
      {
        id: 'heavy',
        label: 'Heavy blow',
        hint: 'heavy',
        key: 'KeyR',
        emit: 'KeyK',
        also: ['KeyK'],
      },
      { id: 'block', label: 'Block (hold)', hint: 'block', key: 'ShiftLeft', also: ['KeyL'] },
      { id: 'rollLeft', label: 'Roll left', hint: 'roll left', key: 'KeyQ' },
      { id: 'rollRight', label: 'Roll right', hint: 'roll right', key: 'KeyE' },
      { id: 'hop', label: 'Hop back', hint: 'hop back', key: 'KeyC' },
    ],
    note: 'The keys 1, 2 and 3 pick an upgrade.',
  },
  drive: {
    move: 'drive',
    actions: [
      ...moves('Faster', 'Brake, reverse', 'Steer left', 'Steer right'),
      { id: 'boost', label: 'Boost', hint: 'boost', key: 'Space' },
      { id: 'double', label: 'Double boost', hint: 'double boost', key: 'ShiftLeft' },
      { id: 'handbrake', label: 'Handbrake, to drift', hint: 'handbrake', key: 'KeyF' },
      { id: 'pushLeft', label: 'Push left', hint: 'push left', key: 'KeyQ' },
      { id: 'pushRight', label: 'Push right', hint: 'push right, twice to roll', key: 'KeyE' },
      { id: 'weapon', label: 'Fire the weapon', hint: 'weapon', key: 'KeyX' },
      { id: 'next', label: 'Next weapon', key: 'KeyZ' },
      { id: 'power1', label: 'First power', key: 'KeyJ' },
      { id: 'power2', label: 'Second power', key: 'KeyK' },
      { id: 'power3', label: 'Third power', key: 'KeyL' },
      { id: 'school', label: 'Other set of powers', key: 'KeyT' },
      { id: 'tree', label: 'All the powers', key: 'KeyP' },
      { id: 'camera', label: 'Camera', key: 'KeyC' },
      { id: 'mirror', label: 'Mirror', hint: 'mirror', key: 'KeyR' },
      { id: 'map', label: 'Map', key: 'KeyM' },
      // M is the map here.
      { ...SOUND_KEY, key: 'KeyN' },
      { id: 'restart', label: 'Restart', hint: 'restart', key: 'Backspace' },
    ],
    note: 'Push left or right twice quickly for a roll.',
  },
} satisfies Record<string, GameKeySet>;

export type GameId = keyof typeof GAME_KEYS;
/** The player's own keys of one game: an action's id and the key it was given. */
export type Binds = Record<string, string>;

export const keySet = (game: GameId): GameKeySet => GAME_KEYS[game];

/** Left and right Shift are one key. */
const same = (code: string) => (code === 'ShiftRight' ? 'ShiftLeft' : code);

/** The key an action has now. */
export const keyOfAction = (a: KeyAction, binds: Binds) => binds[a.id] ?? a.key;

/** The other keys that do it too, now: without those the player gave to something else. */
export function alsoOf(game: GameId, a: KeyAction, binds: Binds): string[] {
  const taken = keySet(game).actions.map((x) => keyOfAction(x, binds));
  return (a.also ?? []).filter((code) => !taken.includes(code));
}

/**
 * The key the game should hear when `code` is pressed: null when the key does nothing any more
 * (its action moved to another), undefined when it is none of the game's keys.
 */
export function heard(game: GameId, binds: Binds, code: string): string | null | undefined {
  const c = same(code);
  const { actions } = keySet(game);
  const own = actions.find((a) => keyOfAction(a, binds) === c);
  if (own) return own.emit ?? own.key;
  if (actions.some((a) => a.also?.includes(c))) return c;
  if (actions.some((a) => a.key === c || a.emit === c)) return null;
  // The number keys count from 1 on every keyboard, with or without Shift.
  return /^Digit\d$/.test(c) ? c : undefined;
}

/** Is it the sound's key? The switch is the same in all games, so `KeyMap` turns it. */
export const isSound = (game: GameId, binds: Binds, code: string): boolean => {
  const a = keySet(game).actions.find((x) => x.id === 'sound');
  return a !== undefined && keyOfAction(a, binds) === same(code);
};

/** Can a key be given to an action? Not Esc, F1 to F12, Ctrl, Alt: those are the browser's. */
export const bindable = (code: string) =>
  /^(Key[A-Z]|Digit\d|Numpad\w+|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space|Tab|Enter|Backspace|Backquote|Minus|Equal|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash|IntlBackslash)$/.test(
    code,
  );

/** Gives an action a key. If another action had it, that one takes the key left free. */
export function assign(game: GameId, binds: Binds, id: string, code: string): Binds {
  const c = same(code);
  const { actions } = keySet(game);
  const me = actions.find((a) => a.id === id);
  if (!me || !bindable(c)) return binds;
  const next = { ...binds, [id]: c };
  const other = actions.find((a) => a.id !== id && keyOfAction(a, binds) === c);
  if (other) next[other.id] = keyOfAction(me, binds);
  // Only what differs from the usual keys is kept.
  return Object.fromEntries(
    actions.flatMap((a) => (next[a.id] && next[a.id] !== a.key ? [[a.id, next[a.id]]] : [])),
  );
}

/** What `KeyboardEvent.key` says for a key the games listen to. */
export function keyValue(code: string): string {
  if (code === 'Space') return ' ';
  if (code === 'ShiftLeft') return 'Shift';
  return /^(Key|Digit)/.test(code) ? code.replace(/^(Key|Digit)/, '').toLowerCase() : code;
}

/** Which letter is printed on each key of this keyboard, where the browser tells. */
export type Layout = ReadonlyMap<string, string> | null;

const NAMES: Record<string, string> = {
  ShiftLeft: 'Shift',
  ArrowUp: 'Up arrow',
  ArrowDown: 'Down arrow',
  ArrowLeft: 'Left arrow',
  ArrowRight: 'Right arrow',
};

/** A key's name as it is printed on the keyboard. */
export function keyName(code: string, layout: Layout = null): string {
  if (NAMES[code]) return NAMES[code];
  if (/^Digit\d$/.test(code)) return code.slice(5);
  const printed = layout?.get(code);
  if (printed?.trim()) return printed.toUpperCase();
  return code.replace(/^Key/, '').replace(/^Numpad/, 'Number pad ');
}

/** The keys in one line, for the foot of the screen: "WASD or arrows ride · Space fire". */
export function hintLine(game: GameId, binds: Binds, layout: Layout = null, only?: string[]) {
  const { actions, move } = keySet(game);
  const walks = move ? 4 : 0;
  const four = actions.slice(0, walks).map((a) => keyName(keyOfAction(a, binds), layout));
  const keys = four.every((n) => n.length === 1) ? four.join('') : four.join(', ');
  const rest = actions
    .slice(walks)
    .filter((a) => a.hint && (!only || only.includes(a.id)))
    .map((a) => `${keyName(keyOfAction(a, binds), layout)} ${a.hint}`);
  return [...(move ? [`${keys} or arrows ${move}`] : []), ...rest].join(' · ');
}

/* ── Kept on this device ───────────────────────────────────── */

export const KEYS_STORE = 'games.keys';
export type AllBinds = Partial<Record<GameId, Binds>>;

/** The saved choices, without anything that is no longer an action or a key. */
export function parseBinds(raw: string | null): AllBinds {
  let x: unknown;
  try {
    x = JSON.parse(raw ?? 'null');
  } catch {
    return {};
  }
  if (!x || typeof x !== 'object') return {};
  const all: AllBinds = {};
  for (const game of Object.keys(GAME_KEYS) as GameId[]) {
    const saved = (x as Record<string, unknown>)[game];
    if (!saved || typeof saved !== 'object') continue;
    const mine: Binds = {};
    for (const a of keySet(game).actions) {
      const code = (saved as Record<string, unknown>)[a.id];
      if (typeof code === 'string' && bindable(code)) mine[a.id] = code;
    }
    // Two actions on one key would leave one of them dead: then the usual keys are safer.
    const used = keySet(game).actions.map((a) => keyOfAction(a, mine));
    if (new Set(used).size === used.length) all[game] = mine;
  }
  return all;
}
