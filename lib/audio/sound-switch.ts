/**
 * The one sound switch of the games (docs/specs/drive-sound-switch.md): on or off, kept on this device.
 * Every sound of every game goes out through `speaker`, so the switch works at once, whatever plays.
 */

const STORE = 'space.sound';
/** How fast it falls silent and comes back (s): no click, no wait. */
const FADE = 0.03;

const listeners = new Set<() => void>();
/** The way out of each game's sound that is open now. */
const speakers = new Map<BaseAudioContext, GainNode>();
/** The choice of this visit, where the store is blocked. */
let unsaved: boolean | null = null;

/** Whether you turned the sound off on this device. */
export function loadMuted(): boolean {
  if (unsaved !== null) return unsaved;
  try {
    return window.localStorage.getItem(STORE) === 'off';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean) {
  try {
    window.localStorage.setItem(STORE, muted ? 'off' : 'on');
    unsaved = null;
  } catch {
    unsaved = muted;
  }
  dropClosed();
  for (const [ctx, out] of speakers) out.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, FADE);
  for (const tell of listeners) tell();
}

export const toggleMuted = () => saveMuted(!loadMuted());

/** Tells when the switch moves. Returns how to stop listening. */
export function onMuted(tell: () => void): () => void {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
}

function dropClosed() {
  for (const ctx of speakers.keys()) if (ctx.state === 'closed') speakers.delete(ctx);
}

/** Where a game's sound goes out, in place of `ctx.destination`: silent while the sound is off. */
export function speaker(ctx: BaseAudioContext): GainNode {
  const there = speakers.get(ctx);
  if (there) return there;
  dropClosed();
  const out = ctx.createGain();
  out.gain.value = loadMuted() ? 0 : 1;
  out.connect(ctx.destination);
  speakers.set(ctx, out);
  return out;
}
