/**
 * Where you are in the story (docs/specs/drive-story.md, "Saving"): on this device always, and in your
 * account too once you are signed in.
 */

import { isTune, type Tune } from '@/lib/art/rebel-shop';
import { type Answer, after, isAnswer, isStep, type Step } from '@/lib/art/story';
import { type Fate, isFate } from '@/lib/art/toll-talk';
import { createClient } from '@/lib/supabase/client';

export const STORY_KEY = 'drive.story';

export interface StorySave {
  step: Step;
  /** When this telling of the story began (ms): starting over begins a new one. */
  run: number;
  /** What you told the chief you are. */
  who?: Answer;
  /** What you did with the postman on the toll road. */
  fate?: Fate;
  /** What the bikers' mechanic made of your bike. */
  tune?: Tune;
  /** You were first home in the bikers' race. */
  first?: boolean;
}

export function parseSave(raw: unknown): StorySave | null {
  if (!raw || typeof raw !== 'object') return null;
  const { step: kept, run, who, fate, tune, first } = raw as Record<string, unknown>;
  // Old last steps, from before there was a mission after them.
  const step = kept === 'end' ? 'tower' : kept === 'done' ? 'lake' : kept;
  if (!isStep(step) || typeof run !== 'number' || !Number.isFinite(run)) return null;
  return {
    step,
    run,
    ...(isAnswer(who) && { who }),
    ...(isFate(fate) && { fate }),
    ...(isTune(tune) && { tune }),
    ...(typeof first === 'boolean' && { first }),
  };
}

/** The newer telling wins; within one, the step further on. */
export function further(a: StorySave | null, b: StorySave | null): StorySave | null {
  if (!a || !b) return a ?? b;
  if (a.run !== b.run) return a.run > b.run ? a : b;
  return after(b.step, a.step) ? b : a;
}

export function loadStory(): StorySave | null {
  try {
    return parseSave(JSON.parse(window.localStorage.getItem(STORY_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

function keep(save: StorySave) {
  try {
    window.localStorage.setItem(STORY_KEY, JSON.stringify(save));
  } catch {
    // Storage full or off: the story lasts for this visit, or in the account.
  }
}

const hasAccounts = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

/** Whether you are signed in on this device; without a word from the network, no. */
async function signedIn(client: ReturnType<typeof createClient>): Promise<boolean> {
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/** Keeps a step: here at once, and in the account behind it. Playing never waits for that. */
export async function saveStory(save: StorySave): Promise<void> {
  keep(save);
  if (!hasAccounts()) return;
  try {
    const client = createClient();
    if (!(await signedIn(client))) return;
    await client
      .from('user_prefs')
      .upsert({ key: STORY_KEY, value: save, updated_at: new Date().toISOString() });
  } catch {
    // Offline: the step is kept here, and goes up with the next one.
  }
}

/** This device's save and the account's, whichever is further; and whether you are signed in. */
export async function meetStory(): Promise<{ save: StorySave | null; account: boolean }> {
  const here = loadStory();
  if (!hasAccounts()) return { save: here, account: false };
  try {
    const client = createClient();
    if (!(await signedIn(client))) return { save: here, account: false };
    const { data } = await client
      .from('user_prefs')
      .select('value')
      .eq('key', STORY_KEY)
      .maybeSingle();
    const there = parseSave(data?.value);
    // Read again: you may have begun to play while the network took its time.
    const save = further(loadStory(), there);
    // Whichever side was behind catches up.
    if (save && save !== there) await saveStory(save);
    else if (save) keep(save);
    return { save, account: true };
  } catch {
    return { save: here, account: false };
  }
}
