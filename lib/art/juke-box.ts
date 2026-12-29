/**
 * What the jukebox in the bikers' bar plays (docs/specs/drive-biker-bar.md): records of our own, one kick
 * from one to the next. Pure. `lead` seconds of each recording lie before its round begins, so that it
 * goes round without a break.
 */

export interface Record {
  file: string;
  /** What is written on its label, and how it sounds; the third has nothing on it. */
  name: string;
  /** Its round, one beat of it, and what lies before it (s). */
  loop: number;
  beat: number;
  lead: number;
}

const BASE = '/sounds/bars';
export const RECORDS: readonly Record[] = [
  // Dirty surf guitar, 162 beats a minute, 48 bars.
  {
    file: `${BASE}/juke-1.mp3`,
    name: 'Red Dust Run',
    loop: (48 * 240) / 162,
    beat: 60 / 162,
    lead: 0.5,
  },
  // Slow rock'n'roll, 63 a minute, 20 bars.
  {
    file: `${BASE}/juke-2.mp3`,
    name: 'Last One Parked',
    loop: (20 * 240) / 63,
    beat: 60 / 63,
    lead: 0.5,
  },
  // A saxophone alone, with the tune the band in the jazz cellar plays: the one who was lost.
  { file: `${BASE}/juke-3.mp3`, name: '', loop: (11 * 240) / 76, beat: 60 / 76, lead: 0.5 },
];

export const nextRecord = (nr: number) => (nr + 1) % RECORDS.length;
/** What you read when it begins. */
export const labelOf = (nr: number) => RECORDS[nr].name || 'A record with no name';
