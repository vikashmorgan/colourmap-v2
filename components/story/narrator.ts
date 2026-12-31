/**
 * The narrator (docs/specs/drive-story.md, "The narrator"): says the hero's lines as they are shown.
 * What is said, and when, stays with the story: a line on the screen is all he goes by. A new line
 * takes over from the one before, or lets its last word be said; a line that goes is said to its end,
 * unless you skip or leave.
 */

import { createContext, useContext, useEffect } from 'react';
import { shareAudio } from '@/components/space/sound';
import { NARRATED, takeOf } from '@/lib/art/narrator';
import { speaker } from '@/lib/audio/sound-switch';

const STORE = 'story.narrator';
/** Whether you want to hear him, on this device. */
export function loadNarrator(): boolean {
  try {
    return window.localStorage.getItem(STORE) !== 'off';
  } catch {
    return true;
  }
}
export function saveNarrator(on: boolean) {
  try {
    window.localStorage.setItem(STORE, on ? 'on' : 'off');
  } catch {
    // A full or blocked store only loses the choice.
  }
}

/** A line whose recording comes this late is only read (s). */
export const LATE = 1.5;
/** How fast he falls silent when he is cut off, and his breath between the lines of a page (s). */
const HUSH = 0.05;
export const BREATH = 0.55;

function makeContext(): AudioContext {
  shareAudio();
  return new AudioContext();
}

export class Narrator {
  private ctx: AudioContext | null = null;
  private takes = new Map<string, Promise<AudioBuffer | null>>();
  private now: {
    text: string;
    /** When it is said (the context's time). */
    until: number;
    source: AudioBufferSourceNode;
    gain: GainNode;
  } | null = null;
  /** The line on the screen that he has not begun yet, since when (ms), and whether it waits for him. */
  private wants: { text: string; since: number; patient: boolean } | null = null;
  /** What is left of a page. */
  private page: string[] = [];
  private pause: ReturnType<typeof setTimeout> | null = null;
  private rooms = new Set<(on: boolean) => void>();
  private speaks = false;

  constructor(
    private make: () => AudioContext = makeContext,
    private get: (url: string) => Promise<ArrayBuffer> = (url) =>
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.arrayBuffer();
      }),
  ) {}

  /** On a tap or a key: browsers let sound begin only then. Safe to call on each. */
  start() {
    if (!loadNarrator()) return;
    if (!this.ctx) {
      try {
        this.ctx = this.make();
      } catch {
        // No sound here: the words are still there to read.
        return;
      }
      void this.fetchAll(this.ctx);
    }
    if (this.ctx.state === 'running') return;
    this.ctx.resume().then(
      () => this.begin(),
      () => {
        // A refused resume only means no tap yet: the next tap tries again.
      },
    );
  }

  /** One after the other, in the order of the story, so that the first ones are there first. */
  private async fetchAll(ctx: AudioContext) {
    for (const text of NARRATED) {
      if (this.ctx !== ctx) return;
      await this.take(ctx, text);
    }
  }

  private take(ctx: AudioContext, text: string): Promise<AudioBuffer | null> {
    const known = this.takes.get(text);
    if (known) return known;
    const url = takeOf(text);
    const coming = url
      ? this.get(url)
          .then((raw) => ctx.decodeAudioData(raw))
          .catch((err) => {
            console.warn(`The narrator's "${text}" did not load`, err);
            return null;
          })
      : Promise.resolve(null);
    this.takes.set(text, coming);
    return coming;
  }

  /** A line is on the screen. */
  say(text: string) {
    if (this.now?.text === text || takeOf(text) === null) return;
    this.dropPage();
    this.want(text, false);
  }

  /** It is gone from the screen: what has begun is said to its end. */
  gone(text: string) {
    if (this.wants?.text === text) this.wants = null;
  }

  /** A page of words, read from the top. */
  read(page: readonly string[]) {
    this.dropPage();
    this.page = page.filter((t) => takeOf(t) !== null);
    this.turn();
  }

  private turn() {
    const next = this.page.shift();
    if (next) this.want(next, true);
  }

  private dropPage() {
    this.page = [];
    if (this.pause) clearTimeout(this.pause);
    this.pause = null;
  }

  private want(text: string, patient: boolean) {
    this.wants = { text, since: performance.now(), patient };
    this.begin();
  }

  private begin() {
    const { ctx, wants } = this;
    if (!ctx || !wants || ctx.state !== 'running') return;
    void this.take(ctx, wants.text).then((buffer) => {
      if (this.ctx !== ctx || this.wants !== wants) return;
      // Only a word or two of the last line is left: it goes first, and calls this again.
      if (this.now && this.now.until - ctx.currentTime < LATE) return;
      this.wants = null;
      // A page waits for him; a film does not.
      const late = !wants.patient && (performance.now() - wants.since) / 1000 > LATE;
      if (buffer && !late) this.speak(ctx, wants.text, buffer);
    });
  }

  private speak(ctx: AudioContext, text: string, buffer: AudioBuffer) {
    this.cut();
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(speaker(ctx));
    source.onended = () => {
      if (this.now?.source !== source) return;
      this.now = null;
      if (this.wants) this.begin();
      else if (this.page.length) this.pause = setTimeout(() => this.turn(), BREATH * 1000);
      else this.makeRoom(false);
    };
    this.now = { text, until: ctx.currentTime + buffer.duration, source, gain };
    this.makeRoom(true);
    source.start();
  }

  private cut() {
    const { ctx, now } = this;
    this.now = null;
    if (!ctx || !now) return;
    now.gain.gain.setTargetAtTime(0, ctx.currentTime, HUSH);
    now.source.stop(ctx.currentTime + HUSH * 5);
  }

  /** You skip, leave, or go on: he stops at once. */
  hush() {
    this.wants = null;
    this.dropPage();
    this.cut();
    this.makeRoom(false);
  }

  /** The music hears when he speaks. Returns how to stop listening. */
  whileSpeaking(room: (on: boolean) => void): () => void {
    this.rooms.add(room);
    if (this.speaks) room(true);
    return () => {
      this.rooms.delete(room);
    };
  }

  private makeRoom(on: boolean) {
    if (this.speaks === on) return;
    this.speaks = on;
    for (const room of this.rooms) room(on);
  }

  dispose() {
    this.hush();
    this.takes.clear();
    void this.ctx?.close();
    this.ctx = null;
  }
}

/** Who tells the story here; nobody outside it. */
export const NarratorHere = createContext<Narrator | null>(null);
export const useNarrator = () => useContext(NarratorHere);

/** Says a line while it is shown. Whoever is named speaks for himself, and is only read. */
export function useSpoken(text: string, who?: string) {
  const narrator = useNarrator();
  useEffect(() => {
    if (!narrator || who) return;
    narrator.say(text);
    return () => narrator.gone(text);
  }, [narrator, text, who]);
}
