import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NARRATED, NARRATOR_AT, takeName, takeOf } from './narrator';
import { TAKES } from './narrator-takes';
import { LIGHT_LINES, LIGHT_TIME, newTale, saidOf, stepTale } from './outpost-tale';
import {
  DISH_LINES,
  FIGHT_LINES,
  FILM_LINES,
  FILM_TIME,
  type Film,
  type Line,
  STEP_LINES,
} from './story';

const FILES = join(process.cwd(), 'public', NARRATOR_AT);

describe('the narrator', () => {
  it('has a recording of every line he tells in the first mission, and none too many', () => {
    // A line that was changed needs a new recording: scripts/narrator/record.py.
    expect(NARRATED.filter((t) => !(t in TAKES))).toEqual([]);
    for (const text of NARRATED) {
      const at = join(process.cwd(), 'public', takeOf(text) ?? 'none');
      expect(existsSync(at), text).toBe(true);
      expect(TAKES[text], text).toBeGreaterThan(0.8);
    }
    expect(Object.keys(TAKES).length).toBe(new Set(NARRATED).size);
    expect(readdirSync(FILES).length).toBe(new Set(NARRATED).size);
  });

  it('is light enough for a phone', () => {
    const all = readdirSync(FILES).reduce((s, f) => s + statSync(join(FILES, f)).size, 0);
    expect(all).toBeLessThan(2_000_000);
  });

  it('leaves the others’ words to them, and what is not recorded to be read', () => {
    const theirs = [...Object.values(FILM_LINES).flat(), ...LIGHT_LINES].filter((l) => l.who);
    expect(theirs.length).toBeGreaterThan(4);
    for (const l of theirs) expect(takeOf(l.text), l.text).toBeNull();
    expect(takeOf('Nobody has recorded this.')).toBeNull();
  });

  it('names a file by its words', () => {
    expect(takeName('No. I didn’t go, not yet!')).toBe('no-i-didnt-go-not-yet');
    expect(new Set(NARRATED.map(takeName)).size).toBe(new Set(NARRATED).size);
  });

  it('has said a line before the next one comes, and before its film is over', () => {
    const inTime = (name: string, lines: Line[], end = Number.POSITIVE_INFINITY) =>
      lines.forEach((l, i) => {
        const over = l.at + (l.who ? 0 : TAKES[l.text]);
        expect(over, `${name}: ${l.text}`).toBeLessThanOrEqual(lines[i + 1]?.at ?? end);
      });
    // The camp's last word may ring on over your first steps there.
    for (const [film, lines] of Object.entries(FILM_LINES))
      inTime(film, lines, FILM_TIME[film as Film] + (film === 'camp' ? 0.5 : 0));
    for (const [step, lines] of Object.entries(STEP_LINES)) inTime(step, lines);
    for (const [phase, lines] of Object.entries(FIGHT_LINES)) inTime(phase, lines);
    inTime('light', LIGHT_LINES, LIGHT_TIME);
    inTime('dish', DISH_LINES);
  });

  it('is silent while the saxophone plays its nine seconds, and where the high note was', () => {
    const silent = (lines: Line[], a: number, b: number) => {
      for (const l of lines)
        expect(l.at + TAKES[l.text] <= a || l.at >= b, `${l.text} between ${a} and ${b}`).toBe(
          true,
        );
    };
    silent(FILM_LINES.radio, 3.6, 10.6);
    silent(DISH_LINES, 17, 35.7);
  });

  it('keeps each thought at the outpost on the screen while it is said', () => {
    const tale = newTale();
    stepTale(tale, [-124, 15], 0.1);
    const { line } = saidOf({ ...tale, ago: 1 });
    expect(line && takeOf(line.text)).toBeTruthy();
    expect(saidOf({ ...tale, ago: 0.8 + TAKES[line?.text ?? ''] - 0.1 }).line).toEqual(line);
  });
});
