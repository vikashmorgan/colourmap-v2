'use client';

/**
 * The light at the end of the launch tunnel (docs/specs/drive-mothership.md, "The triangle gate"): it
 * fills your eyes as you leave the mothership and thins as space opens round you, so the change from
 * the one place to the other is never a black screen or a cut. Its triangles only ever move by
 * transform and opacity, which the browser keeps running while the next place is being built.
 */

import { useState } from 'react';

const TRIANGLES = 6;
/** Seconds one triangle takes from the far end to past you. */
const PASS = 1.5;
/** A launch older than this (milliseconds) is over: a page opened later starts as usual. */
const STALE = 60_000;

let began: number | null = null;

/** The light starts to fill the screen: the next screen picks it up where this one leaves it. */
export function beginRush() {
  began = performance.now();
}

/** Whether you are on your way out of the mothership now. */
export function rushing(): boolean {
  return began !== null && performance.now() - began < STALE;
}

export function endRush() {
  began = null;
}

/** The light itself. `on` false lets it thin away over what is behind it. */
export default function LaunchRush({ on, arriving = false }: { on: boolean; arriving?: boolean }) {
  // Both screens count from the same moment, so the triangles run on from one into the other.
  const [since] = useState(() => (began === null ? 0 : (performance.now() - began) / 1000));
  return (
    <div
      aria-hidden
      data-testid="launch-rush"
      data-on={on}
      className={`launch-rush${on ? ' launch-rush-on' : ''}${arriving ? ' launch-rush-full' : ''}`}
    >
      <style>{RUSH_CSS}</style>
      {Array.from({ length: TRIANGLES }, (_, i) => i).map((i) => (
        <svg
          key={i}
          viewBox="-100 -100 200 200"
          aria-hidden="true"
          style={{ animationDelay: `${-((i * PASS) / TRIANGLES + since).toFixed(3)}s` }}
        >
          <path d="M-62 44 L0 -44 L62 44 Z" />
        </svg>
      ))}
    </div>
  );
}

const RUSH_CSS = `
.launch-rush { position: absolute; inset: 0; z-index: 5; overflow: hidden; pointer-events: none; opacity: 0;
  transition: opacity 700ms ease-out;
  background: radial-gradient(circle at 50% 47%, #ffeccb 0%, #f7c46c 14%, #d9741f 38%, #7a2c10 68%, #2a120a 100%); }
.launch-rush-on { opacity: 1; transition: opacity 550ms ease-in; }
.launch-rush-full.launch-rush-on { transition: none; }
.launch-rush svg { position: absolute; left: 50%; top: 50%; width: 60vmax; height: 60vmax; margin: -30vmax 0 0 -30vmax;
  overflow: visible; animation: launch-rush ${PASS}s cubic-bezier(0.6, 0, 0.9, 0.5) infinite; will-change: transform, opacity; }
.launch-rush path { fill: none; stroke: #fff0d6; stroke-width: 3; }
@keyframes launch-rush { 0% { transform: scale(0.04); opacity: 0; } 25% { opacity: 0.8; } 100% { transform: scale(3.6); opacity: 0.15; } }
@media (prefers-reduced-motion: reduce) { .launch-rush svg { animation: none; opacity: 0; } }
`;
