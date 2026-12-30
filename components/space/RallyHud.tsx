'use client';

/**
 * The Mars Rally's screen (docs/specs/drive-space.md, "Round 25: the Mars Rally"): your place, the
 * lap, the clock and your speed along the top, the flame you have left over the Flame button, and
 * the card at the end. The rules are lib/art/space-rally.ts.
 */

import type { CSSProperties } from 'react';
import type { Says } from '@/lib/art/space-race-opening';
import { TEAM_NAMES } from '@/lib/art/space-race-stations';
import { type RallyStatus, raceClock } from '@/lib/art/space-rally';

const ink = 'rgba(245,236,220,';
const GOLD = '#C4A060';
const FLAME = '#ff9a50';
/** Sand is pale: words over it carry their own shade. */
export const SHADE = '0 1px 3px rgba(11,9,7,0.9), 0 0 12px rgba(11,9,7,0.55)';

/** 1 as "1st". */
export function placeName(n: number): string {
  const end = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${end}`;
}

/** Your place, the lap, the clock and how fast you go. */
export function RallyBar({ race }: { race: RallyStatus }) {
  return (
    <div
      data-testid="rally-bar"
      style={{
        display: 'flex',
        flex: 1,
        alignItems: 'baseline',
        // A small phone has just room for all four.
        gap: 'clamp(8px, 2.4vw, 16px)',
        fontSize: 14,
        textShadow: SHADE,
        whiteSpace: 'nowrap',
      }}
    >
      <span data-testid="rally-place">
        <strong style={{ fontSize: 'clamp(24px, 7vw, 32px)', lineHeight: 1.2, fontWeight: 400 }}>
          {placeName(race.place)}
        </strong>{' '}
        of {race.of}
      </span>
      <span data-testid="rally-lap">
        Lap {race.lap} of {race.laps}
      </span>
      <span data-testid="rally-clock" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {raceClock(race.time)}
      </span>
      <span
        data-testid="rally-speed"
        style={{ marginLeft: 'auto', fontVariantNumeric: 'tabular-nums' }}
      >
        <strong style={{ fontSize: 24, fontWeight: 400 }}>{race.speed}</strong> km/h
      </span>
    </div>
  );
}

/** How much flame is left to burn: a bar right over the Flame button, which names it. */
export function FlameTank({ tank, flow = 0 }: { tank: number; flow?: number }) {
  const share = Math.round(Math.max(0, Math.min(1, tank)) * 100);
  return (
    <div style={{ width: 196 }}>
      {flow > 0 && (
        <p
          data-testid="rally-flow"
          style={{ margin: '0 0 4px', fontSize: 14, textAlign: 'right', textShadow: SHADE }}
        >
          Flow {flow}
        </p>
      )}
      <meter
        aria-label="Flame"
        min={0}
        max={100}
        value={share}
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
      />
      <div aria-hidden style={{ height: 8, borderRadius: 4, background: 'rgba(28,20,14,0.6)' }}>
        <div
          data-testid="rally-tank"
          style={{
            width: `${share}%`,
            height: '100%',
            borderRadius: 4,
            background: FLAME,
            boxShadow: `0 0 8px ${FLAME}`,
          }}
        />
      </div>
    </div>
  );
}

/** Over the drone's views before the count, and over the party after the race: a picture as wide as a
 * cinema's, the race's name, who
 * rides, and the way out of it. A tap anywhere goes on to the count. */
export function RallyFilm({
  race,
  says,
  go = 'start',
  touch,
  onSkip,
}: {
  race: RallyStatus;
  says: Says | null;
  /** What a tap does, after "Tap to". */
  go?: string;
  touch: boolean;
  onSkip: () => void;
}) {
  const bar: CSSProperties = {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 'clamp(32px, 9vh, 96px)',
    background: '#0b0907',
  };
  return (
    <button
      type="button"
      data-testid="rally-film"
      aria-label={go === 'start' ? 'Skip to the start' : `Skip to ${go}`}
      onClick={onSkip}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 3,
        padding: 0,
        border: 0,
        background: 'none',
        color: '#F5ECDC',
        fontFamily: 'inherit',
        cursor: 'pointer',
      }}
    >
      <style>{`@keyframes rally-says {
          0% { opacity: 0; letter-spacing: 0.34em; }
          22%, 78% { opacity: 1; }
          100% { opacity: 0; letter-spacing: 0.16em; }
        }
        .rally-says { animation: rally-says 4.6s linear both; }
        @media (prefers-reduced-motion: reduce) { .rally-says { animation: none; } }`}</style>
      <span aria-hidden style={{ ...bar, top: 0 }} />
      <span aria-hidden style={{ ...bar, bottom: 0 }} />
      {says === 'race' && (
        <span
          className="rally-says"
          data-testid="rally-title"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '38%',
            fontSize: 'clamp(32px, 8vw, 96px)',
            lineHeight: 1.2,
            letterSpacing: '0.2em',
            // Letter-spacing also follows the last letter: back to the middle.
            textIndent: '0.2em',
            textTransform: 'uppercase',
            textShadow: '0 2px 24px rgba(11,9,7,0.7), 0 1px 3px rgba(11,9,7,0.8)',
          }}
        >
          {race.name}
        </span>
      )}
      {says === 'riders' && (
        <span
          data-testid="rally-riders"
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            bottom: 'calc(clamp(32px, 9vh, 96px) + 24px)',
            fontSize: 'clamp(16px, 2.6vw, 24px)',
            lineHeight: 1.5,
            textShadow: SHADE,
          }}
        >
          {[...race.order.filter((n) => n !== 'You'), 'You'].join('  ·  ')}
        </span>
      )}
      {says && says !== 'race' && says !== 'riders' && (
        <span
          key={says}
          data-testid="rally-team"
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            bottom: 'calc(clamp(32px, 9vh, 96px) + 24px)',
            fontSize: 'clamp(24px, 4vw, 48px)',
            lineHeight: 1.2,
            textAlign: 'left',
            textShadow: SHADE,
          }}
        >
          {TEAM_NAMES[says]}
        </span>
      )}
      <span
        style={{
          position: 'absolute',
          right: 24,
          bottom: 'calc(8px + env(safe-area-inset-bottom))',
          fontSize: 14,
          color: `${ink}0.85)`,
        }}
      >
        {touch ? 'Tap' : 'Enter'} to {go}
      </span>
    </button>
  );
}

/** The race is over for you: your place, your time, the order, and what next. */
export function RallyCard({
  race,
  onAgain,
  onLeave,
}: {
  race: RallyStatus;
  onAgain: () => void;
  onLeave: () => void;
}) {
  const button: CSSProperties = {
    border: `1px solid ${ink}0.35)`,
    background: 'rgba(28,20,14,0.55)',
    color: '#F5ECDC',
    fontFamily: 'inherit',
    borderRadius: 999,
    padding: '12px 24px',
    fontSize: 16,
    cursor: 'pointer',
  };
  return (
    <section
      data-testid="rally-card"
      aria-label="Race result"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 3,
        display: 'grid',
        placeItems: 'center',
        // The others race on behind it.
        background: 'rgba(11,9,7,0.62)',
      }}
    >
      <div style={{ textAlign: 'center', display: 'grid', gap: 16, justifyItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: 32, fontWeight: 400, lineHeight: 1.2 }}>
          {race.place === 1 ? `You won the ${race.name}` : `You came ${placeName(race.place)}`}
        </h2>
        <span data-testid="rally-time" style={{ fontSize: 20 }}>
          {raceClock(race.time)}
        </span>
        <ol
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 16,
            fontSize: 14,
          }}
        >
          {race.order.map((name, i) => (
            <li key={name} style={{ color: name === 'You' ? GOLD : `${ink}0.8)` }}>
              {i + 1} {name}
            </li>
          ))}
        </ol>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            type="button"
            onClick={onAgain}
            style={{ ...button, borderColor: GOLD, background: 'rgba(120,48,20,0.7)' }}
          >
            Race again
          </button>
          <button type="button" onClick={onLeave} style={button}>
            Fly on
          </button>
        </div>
      </div>
    </section>
  );
}
