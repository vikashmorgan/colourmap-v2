/**
 * A big build done a little at a time (docs/specs/drive-space.md, "Round 46: no more freezes"). A
 * place as big as Mars takes many seconds to work out; done in one go, the page stands still.
 *
 * Code that builds something hands its slow parts to `later`. On its own that just runs them, so
 * everything else that builds the same way is unchanged; inside a Slices they wait their turn. They
 * always run in the order they would have run in anyway, so the thing built is the same.
 */

let waiting: (() => void)[] | null = null;

/** Runs a slow part now, or in its turn when a Slices is doing the building. */
export function later(part: () => void) {
  if (waiting) waiting.push(part);
  else part();
}

export class Slices<T> {
  private parts: (() => void)[];
  private made: { it: T } | null = null;

  constructor(build: () => T) {
    this.parts = [
      () => {
        this.made = { it: build() };
      },
    ];
  }

  get done(): boolean {
    return this.parts.length === 0;
  }

  /** Does the next part. What that part puts off comes before everything already waiting. */
  next() {
    const part = this.parts.shift();
    if (!part) return;
    const outer = waiting;
    const own: (() => void)[] = [];
    waiting = own;
    try {
      part();
    } finally {
      waiting = outer;
    }
    this.parts.unshift(...own);
  }

  /** The finished thing, doing at once whatever is still left of it. */
  finish(): T {
    while (!this.done) this.next();
    return (this.made as { it: T }).it;
  }
}
