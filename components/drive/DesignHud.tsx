'use client';

/**
 * The design space's controls (docs/specs/drive-tracks.md, "Design space"), over the track as the
 * autopilot drives it, kept clear of the road (2026-12-18, on a phone on its side: "that whole menu
 * not good"): what is showing, small, top left; one slim bar along the bottom with the arrows, the
 * pick, the picks and the way back; the map of every cell (right = category, up = variation) only
 * when asked for. Arrows move, Space picks, M the map, Esc goes back to the tracks; swipe on a phone.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  CATEGORIES,
  designStart,
  move,
  type Pos,
  pickKey,
  safePicks,
  safePos,
} from '@/lib/art/design-space';
import { driveSound } from '@/lib/audio/drive-sound';

const GOLD = '#f0b54a';
const quiet = 'rgba(255,240,215,';
const serif = 'var(--font-serif), Georgia, serif';
const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';
export const POS_KEY = 'drive-design-space-pos';
export const PICKS_KEY = 'drive-design-space-picks';

function read(key: string): unknown {
  try {
    const v = window.localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}
function write(key: string, v: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // Storage blocked: the space still works, it just forgets.
  }
}

/** A phone on its side: the note under the design's name is left out. */
function useShortScreen(): boolean {
  const [short, setShort] = useState(false);
  useEffect(() => {
    const measure = () => setShort(window.innerHeight < 520);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  return short;
}

export interface DesignHudProps {
  trackName: string;
  /** The world it opens on (Chinatown and the Neon District open on their own category). */
  world?: string;
  /** The cell to show changed (and once on opening). */
  onShow: (p: Pos) => void;
  onClose: () => void;
}

export default function DesignHud({ trackName, world = '', onShow, onClose }: DesignHudProps) {
  const [pos, setPos] = useState<Pos>(() => designStart(world, safePos(read(POS_KEY))));
  const [picks, setPicks] = useState<string[]>(() => safePicks(read(PICKS_KEY)));
  const [list, setList] = useState(false);
  const [copied, setCopied] = useState(false);
  const [map, setMap] = useState(false);
  const short = useShortScreen();
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    onShow(pos);
    write(POS_KEY, [pos.cat, pos.v]);
  }, [pos, onShow]);

  const go = useCallback((dc: number, dv: number) => {
    driveSound.tick();
    setPos((p) => move(p, dc, dv));
  }, []);
  const togglePick = useCallback(() => {
    driveSound.swell();
    setPicks((ps) => {
      const k = pickKey(pos);
      const next = ps.includes(k) ? ps.filter((x) => x !== k) : [...ps, k];
      write(PICKS_KEY, next);
      return next;
    });
  }, [pos]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const m: Record<string, [number, number]> = {
        ArrowRight: [1, 0],
        ArrowLeft: [-1, 0],
        ArrowUp: [0, 1],
        ArrowDown: [0, -1],
      };
      if (m[e.key]) {
        e.preventDefault();
        go(...m[e.key]);
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePick();
      } else if (e.key === 'm' || e.key === 'M') setMap((m) => !m);
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [go, togglePick, onClose]);

  const touch = useRef<[number, number] | null>(null);
  const cat = CATEGORIES[pos.cat];
  const v = cat.vars[pos.v];
  const n = CATEGORIES.length;
  const rows = Math.max(...CATEGORIES.map((c) => c.vars.length));
  const picked = picks.includes(pickKey(pos));

  const copy = () => {
    const txt = picks.join('\n') || '(no picks)';
    navigator.clipboard?.writeText(txt).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      },
      () => {
        const el = listRef.current;
        if (!el) return;
        const r = document.createRange();
        r.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(r);
      },
    );
  };

  const key = {
    fontFamily: mono,
    fontSize: 12,
    color: `${quiet}0.9)`,
    background: 'transparent',
    border: `1px solid ${GOLD}55`,
    borderRadius: 6,
    padding: '6px 10px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  } as const;
  const panel = {
    background: 'rgba(10,8,12,0.66)',
    border: `1px solid ${GOLD}40`,
    borderRadius: 10,
    padding: 10,
    backdropFilter: 'blur(6px)',
    pointerEvents: 'auto',
  } as const;

  return (
    <div
      data-testid="design-space"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        touch.current = [t.clientX, t.clientY];
      }}
      onTouchEnd={(e) => {
        const s = touch.current;
        touch.current = null;
        if (!s) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - s[0];
        const dy = t.clientY - s[1];
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
        if (Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1, 0);
        else go(0, dy < 0 ? 1 : -1);
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 'max(16px, 4vw)',
          maxWidth: 'min(380px, 46vw)',
          display: 'grid',
          gap: 4,
        }}
      >
        <div
          style={{
            fontFamily: mono,
            fontSize: 10,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: `${quiet}0.5)`,
          }}
        >
          {trackName} · design space
        </div>
        <div
          style={{
            fontFamily: serif,
            fontSize: short ? 20 : 'clamp(22px, 3vw, 28px)',
            color: GOLD,
            letterSpacing: '0.04em',
          }}
        >
          {cat.name}
        </div>
        <div style={{ fontFamily: serif, fontSize: 16, color: `${quiet}0.92)` }}>
          {v.name}
          <span style={{ fontFamily: mono, fontSize: 11, color: `${quiet}0.45)`, marginLeft: 10 }}>
            {pos.v + 1} / {cat.vars.length}
          </span>
        </div>
        {!short && (
          <div style={{ fontSize: 13, lineHeight: 1.45, color: `${quiet}0.6)` }}>{v.note}</div>
        )}
      </div>

      {list && (
        <div
          style={{
            ...panel,
            position: 'absolute',
            left: 'max(16px, 4vw)',
            bottom: 68,
            width: 'min(320px, 60vw)',
            display: 'grid',
            gap: 8,
          }}
        >
          <div
            style={{
              fontFamily: mono,
              fontSize: 10,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: `${quiet}0.55)`,
            }}
          >
            Your picks
          </div>
          {picks.length ? (
            <ul
              ref={listRef}
              style={{
                margin: 0,
                paddingLeft: 16,
                fontSize: 13,
                lineHeight: 1.6,
                color: `${quiet}0.9)`,
                maxHeight: '30vh',
                overflow: 'auto',
              }}
            >
              {picks.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          ) : (
            <div style={{ fontSize: 13, color: `${quiet}0.55)` }}>
              Nothing picked yet. Press Space or ☆ on a design you want on the track.
            </div>
          )}
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" style={key} onClick={copy}>
              {copied ? 'Copied' : 'Copy list'}
            </button>
            <button type="button" style={key} onClick={() => setList(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      {map && (
        <div
          data-testid="design-map"
          style={{
            ...panel,
            position: 'absolute',
            right: 'max(16px, 4vw)',
            bottom: 68,
            display: 'grid',
            gap: 8,
          }}
        >
          <div
            style={{
              fontFamily: mono,
              fontSize: 10,
              color: `${quiet}0.5)`,
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <span>↑ variation</span>
            <span>category →</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${n}, auto)`, gap: 3 }}>
            {Array.from({ length: rows }, (_, ri) => rows - 1 - ri).flatMap((r) =>
              CATEGORIES.map((c, ci) => {
                if (r >= c.vars.length) return <span key={`${ci}-${r}`} />;
                const on = ci === pos.cat && r === pos.v;
                const pk = picks.includes(pickKey({ cat: ci, v: r }));
                const label = pickKey({ cat: ci, v: r });
                return (
                  <button
                    key={`${ci}-${r}`}
                    type="button"
                    title={label}
                    aria-label={label}
                    aria-pressed={on}
                    onClick={() => setPos({ cat: ci, v: r })}
                    style={{
                      width: 14,
                      height: 10,
                      padding: 0,
                      borderRadius: 2,
                      cursor: 'pointer',
                      border: `1px solid ${on ? GOLD : `${GOLD}55`}`,
                      background: on ? GOLD : 'transparent',
                      boxShadow: pk
                        ? `inset 0 0 0 2px ${on ? '#0a080c' : `${quiet}0.85)`}`
                        : 'none',
                    }}
                  />
                );
              }),
            )}
          </div>
        </div>
      )}

      <div
        data-testid="design-bar"
        style={{
          ...panel,
          position: 'absolute',
          left: '50%',
          transform: 'translateX(-50%)',
          bottom: 12,
          maxWidth: 'calc(100vw - 32px)',
          padding: 6,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          overflowX: 'auto',
        }}
      >
        <button type="button" style={key} aria-label="Previous category" onClick={() => go(-1, 0)}>
          ←
        </button>
        <button type="button" style={key} aria-label="Previous variation" onClick={() => go(0, -1)}>
          ↓
        </button>
        <button type="button" style={key} aria-label="Next variation" onClick={() => go(0, 1)}>
          ↑
        </button>
        <button type="button" style={key} aria-label="Next category" onClick={() => go(1, 0)}>
          →
        </button>
        <span style={{ width: 1, alignSelf: 'stretch', background: `${GOLD}33` }} />
        <button
          type="button"
          style={{
            ...key,
            color: picked ? GOLD : key.color,
            borderColor: picked ? GOLD : `${GOLD}55`,
          }}
          onClick={togglePick}
        >
          {picked ? '★ Picked' : '☆ Pick'}
        </button>
        <button type="button" style={key} onClick={() => setList((l) => !l)}>
          {picks.length ? `Picks (${picks.length})` : 'Picks'}
        </button>
        <button
          type="button"
          style={{ ...key, color: map ? GOLD : key.color }}
          aria-pressed={map}
          onClick={() => setMap((m) => !m)}
        >
          Map
        </button>
        <button type="button" style={key} onClick={onClose}>
          Tracks
        </button>
      </div>
    </div>
  );
}
