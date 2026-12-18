'use client';

/**
 * The Arena (docs/specs/drive-arena.md), at /geometry-field/arena. Asked 2026-12-17: "Make good
 * fighting between them possible and against them", "Melee first".
 *
 * Then "Should be you against different enemies", "As waves": you are Rusty (a Spindle robot) with a sword in a
 * sand ring against waves of goblins, lizardmen, cactus brawlers and robots, all teamed up on you,
 * each wave bigger and tougher. Watch sits you out so the enemy teams fight each other. The room is
 * components/arena/scene.ts, the rules lib/art/melee.ts, the waves lib/art/arena.ts; here: the
 * controls and the panel.
 */

import Link from 'next/link';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { ArenaScene, type ArenaStatus } from '@/components/arena/scene';
import { TEAM_COLOURS, TEAM_NAMES } from '@/lib/art/arena';
import { levelName } from '@/lib/art/levels';
import type { Team } from '@/lib/art/melee';

export const GARAGE_HREF = '/geometry-field/garage';
const ink = 'rgba(255,244,226,';
const GOLD = '#C4A060';
const serif = 'var(--font-serif), Georgia, serif';
const ENEMY_TEAMS: Team[] = ['goblins', 'cacti', 'lizards', 'robots'];

const CONTROLS = [
  ['WASD', 'move'],
  ['J', 'slash'],
  ['K', 'heavy'],
  ['L / Shift', 'block'],
  ['Q / E', 'roll'],
  ['C', 'hop back'],
  ['Space', 'dodge'],
] as const;

const pill = (on = false) => ({
  padding: '8px 16px',
  borderRadius: 999,
  border: `1px solid ${on ? GOLD : 'rgba(196,160,96,0.35)'}`,
  background: on ? 'rgba(196,160,96,0.2)' : 'rgba(28,14,7,0.6)',
  color: `${ink}0.92)`,
  fontFamily: serif,
  fontSize: 14,
  cursor: 'pointer',
});

/** The thumb stick: its radius, and where it rests before a thumb lands, from the bottom left. */
const STICK_R = 64;
const STICK_HOME = { x: 104, y: 112 };

/** A drag of (dx, dy) pixels as a move of length at most 1; a small dead zone in the middle. */
export function stickVector(dx: number, dy: number) {
  const d = Math.hypot(dx, dy);
  if (d < 8) return { x: 0, y: 0 };
  const k = Math.min(1, d / STICK_R) / d;
  return { x: dx * k, y: dy * k };
}

/** The right-thumb buttons, placed from the bottom-right corner of their box. */
const PAD = [
  { id: 'slash', label: 'Slash', short: 'Attack', size: 96, right: 0, bottom: 0 },
  { id: 'heavy', label: 'Heavy', short: 'Heavy', size: 68, right: 112, bottom: 0 },
  { id: 'block', label: 'Block', short: 'Block', size: 68, right: 14, bottom: 112 },
  { id: 'back', label: 'Hop back', short: 'Hop back', size: 60, right: 104, bottom: 88 },
  { id: 'left', label: 'Roll left', short: 'Roll ←', size: 56, right: 172, bottom: 84 },
  { id: 'right', label: 'Roll right', short: 'Roll →', size: 56, right: 104, bottom: 160 },
] as const;

/** The big line in the middle of the ring, and whether the fight is over. */
export function verdict(
  status: ArenaStatus,
  watch: boolean,
): { text: string; over: boolean } | null {
  if (watch)
    return status.winner ? { text: `${TEAM_NAMES[status.winner]} win the ring`, over: true } : null;
  if (status.you && status.you.hp <= 0)
    return { text: `You fell on wave ${status.wave ?? 1}`, over: true };
  if (status.arriving && status.wave) return { text: `Wave ${status.wave}`, over: false };
  if (status.waveComing)
    return {
      text: `Wave ${status.wave} cleared · wave ${(status.wave ?? 0) + 1} coming`,
      over: false,
    };
  return null;
}

export default function Arena() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<ArenaScene | null>(null);
  const stickRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [status, setStatus] = useState<ArenaStatus>({
    you: null,
    left: {},
    strongest: {},
    counter: false,
    winner: null,
    wave: null,
    waveComing: false,
    arriving: false,
  });
  const [watch, setWatch] = useState(false);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(false);
  const [stick, setStick] = useState<{ cx: number; cy: number; dx: number; dy: number } | null>(
    null,
  );

  useEffect(() => {
    // Phones and tablets get the thumb controls; so does any screen as soon as it is touched.
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    setTouch(coarse || navigator.maxTouchPoints > 0);
    const onTouch = () => setTouch(true);
    window.addEventListener('touchstart', onTouch, { once: true });
    return () => window.removeEventListener('touchstart', onTouch);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let scene: ArenaScene;
    try {
      scene = new ArenaScene(canvas, { autoplay: false });
    } catch {
      setFailed(true);
      return;
    }
    sceneRef.current = scene;
    scene.onStatus = setStatus;
    scene.reset(false);
    const fit = () => scene.resize();
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space') e.preventDefault();
      if (!e.repeat) scene.keyDown(e.code);
    };
    const up = (e: KeyboardEvent) => scene.keyUp(e.code);
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    scene.start();
    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  const restart = (w: boolean) => {
    setWatch(w);
    sceneRef.current?.reset(w);
  };

  // Touch: drag anywhere on the left half to move.
  // The thumb stick: it centres where the thumb lands, and the knob follows the drag.
  const stickDown = (e: PointerEvent<HTMLDivElement>) => {
    stickRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    setStick({ cx: e.clientX - box.left, cy: box.bottom - e.clientY, dx: 0, dy: 0 });
  };
  const stickMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = stickRef.current;
    const scene = sceneRef.current;
    if (!s || !scene || s.id !== e.pointerId) return;
    const v = stickVector(e.clientX - s.x, e.clientY - s.y);
    scene.pad.mx = v.x;
    scene.pad.mz = v.y;
    setStick((old) => (old ? { ...old, dx: v.x, dy: v.y } : old));
  };
  const stickUp = () => {
    stickRef.current = null;
    setStick(null);
    if (sceneRef.current) {
      sceneRef.current.pad.mx = 0;
      sceneRef.current.pad.mz = 0;
    }
  };

  const setBlock = (on: boolean) => {
    if (sceneRef.current) sceneRef.current.pad.block = on;
  };

  const message = verdict(status, watch);
  const you = status.you;

  return (
    <main
      style={{
        position: 'fixed',
        inset: 0,
        background: '#1c0e07',
        fontFamily: serif,
        color: `${ink}0.92)`,
        overflow: 'hidden',
        touchAction: 'none',
        userSelect: 'none',
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      {failed && (
        <p style={{ position: 'absolute', top: '45%', width: '100%', textAlign: 'center' }}>
          The Arena needs WebGL, which this browser does not have.
        </p>
      )}

      <div
        style={{
          position: 'absolute',
          top: 64, // below the app's own bar along the top
          left: 16,
          right: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'grid', gap: 8, pointerEvents: 'auto' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'baseline' }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 600, letterSpacing: '0.04em' }}>
              Arena
            </h1>
            <Link href={GARAGE_HREF} style={{ color: `${ink}0.6)`, fontSize: 14 }}>
              Garage
            </Link>
          </div>
          {you && !watch && (
            <section aria-label="Your health" style={{ display: 'grid', gap: 4, width: 200 }}>
              <div
                style={{
                  height: 12,
                  borderRadius: 999,
                  background: 'rgba(26,14,8,0.8)',
                  border: '1px solid rgba(196,160,96,0.4)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${(100 * you.hp) / you.maxHp}%`,
                    height: '100%',
                    background: TEAM_COLOURS.player,
                    transition: 'width 120ms',
                  }}
                />
              </div>
              <span style={{ fontSize: 13, color: `${ink}0.7)` }}>
                Rusty {Math.round(you.hp)} / {you.maxHp} · {you.kills} down
              </span>
              {status.counter && (
                <span
                  role="note"
                  style={{
                    alignSelf: 'start',
                    padding: '4px 12px',
                    borderRadius: 999,
                    background: '#ffd27a',
                    color: '#5C3018',
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  Counter! Strike now
                </span>
              )}
            </section>
          )}
        </div>
        <ul
          aria-label={watch ? 'Still standing' : 'Enemies left'}
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            display: 'grid',
            gap: 4,
            fontSize: 14,
          }}
        >
          {!watch && <li style={{ fontSize: 20, textAlign: 'right' }}>Wave {status.wave ?? 1}</li>}
          {ENEMY_TEAMS.filter((t) => watch || (status.left[t] ?? 0) > 0).map((t) => (
            <li
              key={t}
              style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'flex-end' }}
            >
              <span>
                {TEAM_NAMES[t]} {status.left[t] ?? 0}
                {(status.strongest[t] ?? 1) > 1 && (
                  <span style={{ color: '#ffd27a' }}>
                    {' '}
                    · Lv {levelName(status.strongest[t] ?? 1)}
                  </span>
                )}
              </span>
              <span
                style={{ width: 10, height: 10, borderRadius: 999, background: TEAM_COLOURS[t] }}
              />
            </li>
          ))}
        </ul>
      </div>

      {/* Fight or Watch, and the keys, top left under the title. */}
      <div
        style={{
          position: 'absolute',
          top: touch ? 144 : 152,
          left: 16,
          display: 'grid',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            aria-pressed={!watch}
            onClick={() => restart(false)}
            style={pill(!watch)}
          >
            Fight
          </button>
          <button
            type="button"
            aria-pressed={watch}
            onClick={() => restart(true)}
            style={pill(watch)}
          >
            Watch
          </button>
        </div>
        {!watch && !touch && (
          <p style={{ margin: 0, fontSize: 13, color: `${ink}0.6)`, maxWidth: 360 }}>
            {CONTROLS.map(([k, what]) => `${k} ${what}`).join(' · ')}
          </p>
        )}
      </div>

      {!watch && touch && (
        <>
          {/* Left thumb: press anywhere on the lower left and drag; the stick follows. */}
          <div
            data-testid="thumb-stick"
            onPointerDown={stickDown}
            onPointerMove={stickMove}
            onPointerUp={stickUp}
            onPointerCancel={stickUp}
            style={{ position: 'absolute', left: 0, bottom: 0, width: '50%', height: '55%' }}
          >
            <div
              style={{
                position: 'absolute',
                left: (stick?.cx ?? STICK_HOME.x) - STICK_R,
                bottom: (stick?.cy ?? STICK_HOME.y) - STICK_R,
                width: STICK_R * 2,
                height: STICK_R * 2,
                borderRadius: 999,
                border: '2px solid rgba(196,160,96,0.45)',
                background: 'rgba(28,14,7,0.35)',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: STICK_R - 28 + (stick?.dx ?? 0) * STICK_R,
                  top: STICK_R - 28 + (stick?.dy ?? 0) * STICK_R,
                  width: 56,
                  height: 56,
                  borderRadius: 999,
                  background: 'rgba(196,160,96,0.55)',
                  border: `2px solid ${GOLD}`,
                }}
              />
            </div>
          </div>

          {/* Right thumb: a big Attack button with the rest round it, all within reach, sitting
          just above the app's own round + button in the corner. */}
          <div
            style={{
              position: 'absolute',
              right: 16,
              bottom: 'calc(120px + env(safe-area-inset-bottom))',
              width: 232,
              height: 232,
            }}
          >
            {PAD.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-label={b.label}
                onPointerDown={(e) => {
                  e.preventDefault();
                  if (b.id === 'block') setBlock(true);
                  else sceneRef.current?.press(b.id);
                }}
                onPointerUp={() => b.id === 'block' && setBlock(false)}
                onPointerLeave={() => b.id === 'block' && setBlock(false)}
                onPointerCancel={() => b.id === 'block' && setBlock(false)}
                style={{
                  position: 'absolute',
                  right: b.right,
                  bottom: b.bottom,
                  width: b.size,
                  height: b.size,
                  borderRadius: 999,
                  border: `2px solid ${b.id === 'slash' ? GOLD : 'rgba(196,160,96,0.5)'}`,
                  background: b.id === 'slash' ? 'rgba(196,160,96,0.35)' : 'rgba(28,14,7,0.55)',
                  color: `${ink}0.95)`,
                  fontFamily: serif,
                  fontSize: b.size > 80 ? 16 : 13,
                  lineHeight: 1.1,
                  touchAction: 'none',
                }}
              >
                {b.short}
              </button>
            ))}
          </div>
        </>
      )}

      {message && (
        <div
          role="status"
          style={{
            position: 'absolute',
            top: '38%',
            left: 0,
            right: 0,
            display: 'grid',
            justifyItems: 'center',
            gap: 16,
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 32,
              letterSpacing: '0.04em',
              textShadow: '0 2px 12px #1c0e07',
            }}
          >
            {message.text}
          </p>
          {message.over && (
            <button type="button" onClick={() => restart(watch)} style={pill(true)}>
              Fight again
            </button>
          )}
        </div>
      )}
    </main>
  );
}
