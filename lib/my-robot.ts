/**
 * The robot you built (docs/specs/drive-robot-builder.md, "Where it is kept"), which is also the one you
 * play: on this device always, and in your account too once you are signed in. "Make ability to play the
 * robot we made. That's the one we use for the story mode" (2026-12-27).
 */

import { BUILD_KEY, DEFAULT_BUILD, type RobotBuild, toBuild } from '@/lib/art/robot-build';
import { createClient } from '@/lib/supabase/client';

/** Its row in the account. */
export const ROBOT_KEY = 'drive.robot';
/** Playing never waits longer than this for the account, and a row of taps is sent once (ms). */
const [PATIENCE, PAUSE] = [1500, 800];

interface Kept {
  build: RobotBuild;
  /** When it was last changed (ms). */
  at: number;
}

function read(raw: unknown): Kept | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const { at } = raw as { at?: unknown };
  return { build: toBuild(raw), at: typeof at === 'number' && Number.isFinite(at) ? at : 0 };
}

function here(): Kept | null {
  try {
    return read(JSON.parse(window.localStorage.getItem(BUILD_KEY) ?? 'null'));
  } catch {
    // Storage is closed, or what is in it is not ours.
    return null;
  }
}

/** False when this browser keeps nothing. */
function keep({ build, at }: Kept): boolean {
  try {
    window.localStorage.setItem(BUILD_KEY, JSON.stringify({ ...build, at }));
    return true;
  } catch {
    return false;
  }
}

/** Your robot as this device knows it: the yellow one until you build another. */
export const loadRobot = (): RobotBuild => here()?.build ?? DEFAULT_BUILD;

/** The rows of the account, or null when nobody is signed in here. */
export async function account() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
    return null;
  const client = createClient();
  const { data } = await client.auth.getSession();
  return data.session ? client.from('user_prefs') : null;
}

async function send({ build, at }: Kept) {
  try {
    const prefs = await account();
    await prefs?.upsert({
      key: ROBOT_KEY,
      value: { ...build, at },
      updated_at: new Date(at).toISOString(),
    });
  } catch {
    // Offline: it is kept here, and goes up the next time the two meet.
  }
}

let waiting: ReturnType<typeof setTimeout> | undefined;

/** Keeps a change here at once, and in the account soon after. False when this browser keeps nothing. */
export function keepRobot(build: RobotBuild): boolean {
  const now = { build, at: Date.now() };
  clearTimeout(waiting);
  waiting = setTimeout(() => void send(now), PAUSE);
  return keep(now);
}

async function meet() {
  try {
    const prefs = await account();
    if (!prefs) return;
    const { data, error } = await prefs.select('value').eq('key', ROBOT_KEY).maybeSingle();
    if (error) return;
    const there = read(data?.value);
    // Read only now: you may have changed it while the network took its time.
    const mine = here();
    if (there && (!mine || there.at > mine.at)) keep(there);
    else if (mine && (!there || mine.at > there.at)) await send(mine);
  } catch {
    // Offline: you play the one this device knows.
  }
}

/** Your newest robot, from this device or your account; whichever is behind catches up. */
export async function meetRobot(): Promise<RobotBuild> {
  let late: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    meet(),
    new Promise<void>((done) => {
      late = setTimeout(done, PATIENCE);
    }),
  ]);
  clearTimeout(late);
  return loadRobot();
}
