/**
 * The canyon's people as the game loads them: public/models/canyon-folk.bin, written by
 * scripts/bake-canyon-folk.ts out of folk.ts (docs/specs/drive-canyon-race.md, "Its people"). Each
 * has a body, a head, and arms for each thing they do, from near and from far.
 */

import * as THREE from 'three';
import type { Mood } from '@/lib/art/space-canyon-land';
import type { FolkName } from './folk';

export const FOLK_FILE = '/models/canyon-folk.bin';

export const LEVELS = ['near', 'far'] as const;
export type Level = (typeof LEVELS)[number];

/** How a point moves: not at all, an arm that pumps, a hem in the wind, the head that follows the
 * race, and the two legs of whoever walks. */
export const MOVE = { still: 0, arm: 1, hem: 2, head: 3, left: 4, right: 5 } as const;

const armed = (...moods: Mood[]) => moods.map((mood) => ({ mood, armed: true }));
const free = (...moods: Mood[]) => moods.map((mood) => ({ mood, armed: false }));
/** What each of them does along the track, and whether with a rifle. */
export const FOLK_POSES: Record<FolkName, { mood: Mood; armed: boolean }[]> = {
  pilgrim: free('walk', 'lean'),
  drover: free('walk', 'lean'),
  porter: free('walk', 'lean'),
  ace: free('lean', 'cheer', 'wave'),
  veteran: free('lean', 'cheer', 'wave'),
  marshal: free('lean', 'cheer', 'wave'),
  keeper: free('lean', 'wave'),
  watch: armed('guard', 'lean', 'cheer'),
  sentry: armed('guard', 'lean', 'cheer'),
  hauler: free('push', 'wave'),
  carter: free('push', 'wave'),
};

export interface FolkShape {
  /** "name body|head|mood level" */
  key: string;
  position: Float32Array;
  normal: Float32Array;
  colour: Float32Array;
  /** How much of a mirror a point is, 0 to 1; 2 gives light of its own. */
  shine: Float32Array;
  move: Uint8Array | Uint16Array;
  index: Uint16Array;
}

/** Bytes for one point: its place (3 x 2) and move (2), its colour and shine, its normal. */
const POINT = 16;
/** Shine goes up to 2 (statue.ts), in a byte. */
const SHINE = 127;
/** Everybody fits in a box this wide round their feet (m). */
const BOX = 4;

const four = (n: number) => Math.ceil(n / 4) * 4;

export function packFolk(shapes: FolkShape[]): ArrayBuffer {
  const list = shapes.map((s) => [s.key, s.move.length, s.index.length] as const);
  const head = new TextEncoder().encode(JSON.stringify(list));
  const size = list.reduce((sum, [, n, i]) => sum + n * POINT + four(i * 2), 4 + four(head.length));
  const buf = new ArrayBuffer(size);
  new Uint32Array(buf, 0, 1)[0] = head.length;
  new Uint8Array(buf, 4, head.length).set(head);
  let at = 4 + four(head.length);
  for (const s of shapes) {
    const n = s.move.length;
    const place = new Int16Array(buf, at, n * 4);
    const paint = new Uint8Array(buf, at + n * 8, n * 4);
    const face = new Int8Array(buf, at + n * 12, n * 4);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) {
        place[i * 4 + k] = Math.round((s.position[i * 3 + k] / BOX) * 32767);
        // Dark browns need the fine steps: the root of it is kept.
        paint[i * 4 + k] = Math.round(Math.sqrt(Math.min(1, s.colour[i * 3 + k])) * 255);
        face[i * 4 + k] = Math.round(s.normal[i * 3 + k] * 127);
      }
      place[i * 4 + 3] = s.move[i];
      paint[i * 4 + 3] = Math.round(s.shine[i] * SHINE);
    }
    at += n * POINT;
    new Uint16Array(buf, at, s.index.length).set(s.index);
    at += four(s.index.length * 2);
  }
  return buf;
}

export function readFolk(buf: ArrayBuffer): Map<string, FolkShape> {
  const long = new Uint32Array(buf, 0, 1)[0];
  const list: [string, number, number][] = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buf, 4, long)),
  );
  let at = 4 + four(long);
  return new Map(
    list.map(([key, n, faces]) => {
      const place = new Int16Array(buf, at, n * 4);
      const paint = new Uint8Array(buf, at + n * 8, n * 4);
      const face = new Int8Array(buf, at + n * 12, n * 4);
      at += n * POINT;
      const index = new Uint16Array(buf, at, faces);
      at += four(faces * 2);
      const three = (of: ArrayLike<number>, f: (x: number) => number) =>
        Float32Array.from({ length: n * 3 }, (_, i) => f(of[Math.floor(i / 3) * 4 + (i % 3)]));
      return [
        key,
        {
          key,
          position: three(place, (x) => (x / 32767) * BOX),
          normal: three(face, (x) => x / 127),
          colour: three(paint, (x) => (x / 255) ** 2),
          shine: Float32Array.from({ length: n }, (_, i) => paint[i * 4 + 3] / SHINE),
          move: Uint16Array.from({ length: n }, (_, i) => place[i * 4 + 3]),
          index,
        },
      ];
    }),
  );
}

/** One of them in one pose, whole, in metres and `size` times as big. */
export function folkShape(
  shapes: Map<string, FolkShape>,
  name: FolkName,
  mood: Mood,
  level: Level,
  size = 1,
): THREE.BufferGeometry {
  const parts = ['body', 'head', mood].map((part) => {
    const s = shapes.get(`${name} ${part} ${level}`);
    if (!s) throw new Error(`${FOLK_FILE} has no ${name} ${part} ${level}`);
    return s;
  });
  return wholeShape(parts, size);
}

/** Its parts as one, `size` times as big. */
export function wholeShape(parts: FolkShape[], size = 1): THREE.BufferGeometry {
  const total = parts.reduce((n, s) => n + s.move.length, 0);
  const all = {
    position: new Float32Array(total * 3),
    normal: new Float32Array(total * 3),
    aPaint: new Float32Array(total * 3),
    aHow: new Float32Array(total * 2),
  };
  const index: number[] = [];
  let from = 0;
  for (const s of parts) {
    all.position.set(
      s.position.map((x) => x * size),
      from * 3,
    );
    all.normal.set(s.normal, from * 3);
    all.aPaint.set(s.colour, from * 3);
    s.move.forEach((m, i) => {
      all.aHow.set([s.shine[i], m], (from + i) * 2);
    });
    for (const i of s.index) index.push(i + from);
    from += s.move.length;
  }
  const g = new THREE.BufferGeometry();
  for (const [key, a] of Object.entries(all))
    g.setAttribute(key, new THREE.BufferAttribute(a, a.length / total));
  g.setIndex(index);
  return g;
}

const files = new Map<string, Promise<Map<string, FolkShape>>>();
/** Everybody in the file, fetched once. A failed fetch is asked again the next time. */
export function loadFolk(path = FOLK_FILE): Promise<Map<string, FolkShape>> {
  const had = files.get(path);
  if (had) return had;
  const file = fetch(path)
    .then((r) => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`);
      return r.arrayBuffer();
    })
    .then(readFolk)
    .catch((e) => {
      files.delete(path);
      throw e;
    });
  files.set(path, file);
  return file;
}
