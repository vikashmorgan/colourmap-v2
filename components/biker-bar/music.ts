/**
 * The jukebox (docs/specs/drive-biker-bar.md): one record goes round until you kick it, then the next one
 * falls. Louder the nearer you are. It tells where in the record it is, so that heads nod with it.
 */

import { loadMuted } from '@/components/space/sound';
import { nextRecord, RECORDS } from '@/lib/art/juke-box';

const LOUD = 0.6;
/** From the kick to the first note: the arm goes back, a record falls (s). */
const FALLS = 0.9;

export class JukeMusic {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private kept = new Map<number, Promise<AudioBuffer>>();
  /** The moment the record was at 0, on the clock of the sound. */
  private zero: number | null = null;
  private near = 0.5;
  /** Which record lies on. */
  nr = 0;

  constructor(
    private make: () => AudioContext = () => new AudioContext(),
    private get: (url: string) => Promise<ArrayBuffer> = (url) =>
      fetch(url).then((r) => r.arrayBuffer()),
  ) {}

  /** On a tap: browsers let sound begin only then. */
  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = this.make();
    } catch {
      // No sound here: they nod on without.
      return;
    }
    this.ctx = ctx;
    void ctx.resume();
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(ctx.destination);
    this.hear(this.near);
    this.play(0);
  }

  /** You kick it: a thump, and the next record. */
  kick(): number {
    this.nr = nextRecord(this.nr);
    this.start();
    const { ctx, out } = this;
    if (ctx && out) {
      const [t, thump, soft] = [ctx.currentTime, ctx.createOscillator(), ctx.createGain()];
      thump.frequency.setValueAtTime(130, t);
      thump.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      soft.gain.setValueAtTime(0.9, t);
      soft.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      thump.connect(soft).connect(out);
      thump.start(t);
      thump.stop(t + 0.32);
      this.play(FALLS);
    }
    return this.nr;
  }

  private play(after: number) {
    const { ctx, out, nr } = this;
    if (!ctx || !out) return;
    this.source?.stop();
    this.source = null;
    this.zero = null;
    const { file, lead, loop } = RECORDS[nr];
    const from = ctx.currentTime + after;
    let raw = this.kept.get(nr);
    if (!raw) {
      raw = this.get(file).then((b) => ctx.decodeAudioData(b));
      this.kept.set(nr, raw);
    }
    raw
      .then((buffer) => {
        // Kicked again meanwhile, or gone.
        if (this.ctx !== ctx || this.nr !== nr || this.source) return;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.loopStart = lead;
        source.loopEnd = lead + loop;
        source.connect(out);
        const at = Math.max(from, ctx.currentTime);
        source.start(at, lead);
        this.source = source;
        this.zero = at;
      })
      .catch(() => {
        // A record that does not come is a quiet minute; the next kick asks again.
        this.kept.delete(nr);
      });
  }

  /** Where the record is now (s), or null while nothing sounds. */
  now(): number | null {
    const ctx = this.ctx;
    if (!ctx || this.zero === null || ctx.state !== 'running') return null;
    return Math.max(0, ctx.currentTime - this.zero - (ctx.outputLatency || 0));
  }

  /** How near you are: 0 at the far end of the room, 1 before it. */
  hear(near: number) {
    this.near = near;
    if (!this.ctx || !this.out) return;
    const loud = loadMuted() ? 0 : LOUD * (0.4 + 0.6 * near);
    this.out.gain.setTargetAtTime(loud, this.ctx.currentTime, 0.3);
  }

  dispose() {
    void this.ctx?.close();
    this.ctx = null;
    this.zero = null;
  }
}
