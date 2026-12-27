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
import { Showcase } from '@/components/arena/showcase';
import { KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { useHintLine } from '@/components/keys/use-keys';
import {
  cleanOpponents,
  DEFAULT_OPPONENTS,
  ENEMY_GROUPS,
  type EnemyGroup,
  type Opponents,
  TEAM_COLOURS,
  TEAM_NAMES,
} from '@/lib/art/arena';
import { DELTA, type DeltaId, lineFor } from '@/lib/art/delta';
import { levelName } from '@/lib/art/levels';
import type { Team } from '@/lib/art/melee';
import { stacks, upgradeById } from '@/lib/art/upgrades';

export const GARAGE_HREF = '/geometry-field/garage';
const ink = 'rgba(255,244,226,';
const GOLD = '#C4A060';
const serif = 'var(--font-serif), Georgia, serif';
const ENEMY_TEAMS: Team[] = ['delta', 'crabs', 'goblins', 'cacti', 'lizards', 'robots'];
/** Where the chosen opponents are kept on this device. */
export const OPPONENTS_KEY = 'drive.arena.opponents';
/** The line when you fall (asked 2026-12-18). */
export const LOSE_LINE = "Tu t'es fait martyriser.";
/** The line when your whole lineup is beaten. */
export const CHAMPION_LINE = 'Champion de Delta Clash !';
/** The line when Rusty earns his red crest (two fights won in a row). */
export const CREST_LINE = 'Crête de gladiateur !';

/** The chosen opponents saved on this device, or everyone. */
export function loadOpponents(): Opponents {
  try {
    const raw = window.localStorage.getItem(OPPONENTS_KEY);
    return raw ? cleanOpponents(JSON.parse(raw)) : DEFAULT_OPPONENTS;
  } catch {
    return DEFAULT_OPPONENTS;
  }
}

/** Turns one enemy kind on or off; at least one kind always stays on. */
export function toggleKind(opp: Opponents, g: EnemyGroup): Opponents {
  const on = opp.kinds.includes(g);
  if (on && opp.kinds.length === 1) return opp;
  const kinds = on
    ? opp.kinds.filter((k) => k !== g)
    : ENEMY_GROUPS.filter((k) => k === g || opp.kinds.includes(k));
  return { ...opp, kinds };
}

/** Adds a Delta Hero to the end of your lineup, or takes him out (the rest close up). */
export function toggleLineup(opp: Opponents, id: DeltaId): Opponents {
  const lineup = opp.lineup.includes(id) ? opp.lineup.filter((b) => b !== id) : [...opp.lineup, id];
  return { ...opp, lineup };
}

/** Where each Delta Hero's portrait is (public/delta-clash). */
export const portraitOf = (id: DeltaId) => `/delta-clash/${id}.webp`;

const titleOf = (id: DeltaId) => DELTA.find((d) => d.id === id)?.title ?? id;

const GROUP_NAMES: Record<EnemyGroup, string> = {
  goblins: 'Goblins',
  cacti: 'Cactus brawlers',
  lizards: 'Lizardmen',
  robots: 'Robots',
};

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

/** The big line over the ring, and whether the fight is over. (Stories stay in the menu.) */
export function verdict(
  status: ArenaStatus,
  watch: boolean,
): { text: string; sub?: string; over: boolean } | null {
  if (watch)
    return status.winner ? { text: `${TEAM_NAMES[status.winner]} win the ring`, over: true } : null;
  const line = status.lineup;
  const current = line ? (line.ids[line.at - 1] ?? null) : null;
  if (status.you && status.you.hp <= 0)
    return {
      text: LOSE_LINE,
      sub: current ? `Beaten by ${titleOf(current)}` : `You fell on wave ${status.wave ?? 1}`,
      over: true,
    };
  if (status.offer) return null;
  const crest = status.crest === 'new' ? CREST_LINE : undefined;
  if (status.bossBeaten && status.waveComing)
    return {
      text: line && line.ids.length > 1 ? CHAMPION_LINE : `${status.bossBeaten} is down!`,
      sub: crest ? `${crest} · Now the waves!` : 'Now the waves!',
      over: false,
    };
  if (status.arriving && current)
    return {
      text:
        line && line.ids.length > 1 ? `Opponent ${line.at}: ${titleOf(current)}` : titleOf(current),
      over: false,
    };
  if (status.arriving && status.wave) return { text: `Wave ${status.wave}`, over: false };
  if (status.waveComing && line) {
    const next = line.ids[line.at];
    return next ? { text: `${titleOf(next)} is coming`, sub: crest, over: false } : null;
  }
  if (status.waveComing)
    return {
      text: `Wave ${status.wave} cleared · wave ${(status.wave ?? 0) + 1} coming`,
      sub: crest,
      over: false,
    };
  return null;
}

export default function Arena({ site = false }: { site?: boolean } = {}) {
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
    boss: null,
    bossBeaten: null,
    offer: null,
    upgrades: [],
    storm: false,
    matrix: false,
    soaked: false,
    lineup: null,
  });
  const [opponents, setOpponents] = useState<Opponents>(DEFAULT_OPPONENTS);
  /** Choose your opponents: open when the game opens, until you press Fight. */
  const [sheet, setSheet] = useState(true);
  /** Whether a fight has started (the menu then has a Done to go back to it). */
  const [started, setStarted] = useState(false);
  const [watch, setWatch] = useState(false);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(false);
  const keyLine = useHintLine('arena');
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
    const opp = loadOpponents();
    setOpponents(opp);
    scene.setOpponents(opp);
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
    setSheet(false);
    setStarted(true);
    sceneRef.current?.reset(w);
  };

  const choose = (next: Opponents) => {
    setOpponents(next);
    sceneRef.current?.setOpponents(next);
    try {
      window.localStorage.setItem(OPPONENTS_KEY, JSON.stringify(next));
    } catch {
      // Private mode: the choice lasts until the page closes.
    }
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

  const message = sheet ? null : verdict(status, watch);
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
        // Over the site's own bars and its round + button: the game has the whole screen.
        zIndex: 1300,
      }}
    >
      <KeyMap game="arena" />
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      {failed && (
        <p style={{ position: 'absolute', top: '45%', width: '100%', textAlign: 'center' }}>
          The Arena needs WebGL, which this browser does not have.
        </p>
      )}

      <div
        style={{
          position: 'absolute',
          top: 16,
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
            {/* On a phone the name goes once the fight is on: less on screen (asked 2026-12-18). */}
            <h1
              style={{
                margin: 0,
                fontSize: 24,
                fontWeight: 600,
                letterSpacing: '0.04em',
                display: touch && started ? 'none' : undefined,
              }}
            >
              Delta Clash
            </h1>
            {!site && (
              <Link href={GARAGE_HREF} style={{ color: `${ink}0.6)`, fontSize: 14 }}>
                Garage
              </Link>
            )}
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
              <Chips status={status} />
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
            fontSize: 13,
          }}
        >
          {!watch && started && (
            <li style={{ fontSize: 16, textAlign: 'right' }}>
              {status.lineup
                ? `Opponent ${status.lineup.at} / ${status.lineup.ids.length}`
                : `Wave ${status.wave ?? 1}`}
            </li>
          )}
          {/* Fighting your lineup, the boss bar says it all; the team counts are for the waves. */}
          {ENEMY_TEAMS.filter((t) => watch || (!status.lineup && (status.left[t] ?? 0) > 0)).map(
            (t) => (
              <li
                key={t}
                style={{
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                }}
              >
                <span>
                  {TEAM_NAMES[t]} {status.left[t] ?? 0}
                  {t !== 'delta' && (status.strongest[t] ?? 1) > 1 && (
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
            ),
          )}
        </ul>
      </div>

      {/* The keys, low on the left, on a keyboard screen only (the fight screen keeps no buttons
      up top: asked 2026-12-18, "Fight, Watch, Opponents etc... not needed"). */}
      {!watch && !touch && started && !sheet && (
        <div
          style={{
            position: 'absolute',
            left: 16,
            bottom: 16,
            display: 'grid',
            justifyItems: 'start',
            gap: 8,
            maxWidth: 360,
            fontSize: 13,
            color: `${ink}0.6)`,
          }}
        >
          <span>{keyLine} · 1 2 3 pick upgrade</span>
          <KeysButton style={pill()} />
        </div>
      )}

      {!watch && touch && !message?.over && (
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

          {/* Right thumb: a big Attack button with the rest round it, all within reach, low in the
          corner now that the site's own + button is hidden under the game. */}
          <div
            style={{
              position: 'absolute',
              right: 16,
              bottom: 'calc(40px + env(safe-area-inset-bottom))',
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

      {status.boss && !watch && <BossBar boss={status.boss} low={touch} />}

      {status.offer && !watch && (
        <section
          aria-label="Pick an upgrade"
          style={{
            position: 'absolute',
            top: '22%',
            left: 0,
            right: 0,
            display: 'grid',
            justifyItems: 'center',
            gap: 12,
            padding: '0 16px',
          }}
        >
          <p style={{ margin: 0, fontSize: 20, textShadow: '0 2px 12px #1c0e07' }}>
            {status.bossBeaten
              ? status.lineup && status.lineup.ids.length > 1
                ? CHAMPION_LINE
                : `${status.bossBeaten} is down!`
              : status.lineup
                ? `Opponent ${status.lineup.at} down`
                : `Wave ${status.wave} cleared`}{' '}
            · pick an upgrade
          </p>
          {status.crest === 'new' && (
            <p
              style={{
                margin: 0,
                fontSize: 20,
                color: '#ff8a50',
                textShadow: '0 2px 12px #1c0e07',
              }}
            >
              {CREST_LINE}
            </p>
          )}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            {status.offer.map((id, i) => {
              const u = upgradeById(id);
              const have = stacks(status.upgrades)[id] ?? 0;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => sceneRef.current?.pick(id)}
                  style={{
                    width: 168,
                    minHeight: 112,
                    padding: 12,
                    display: 'grid',
                    gap: 4,
                    alignContent: 'start',
                    textAlign: 'left',
                    borderRadius: 12,
                    border: `2px solid ${GOLD}`,
                    background: 'rgba(28,14,7,0.85)',
                    color: `${ink}0.95)`,
                    fontFamily: serif,
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ fontSize: 13, color: '#ffd27a' }}>
                    {touch ? '' : `${i + 1} · `}
                    {have ? `Taken ${have}×` : 'New'}
                  </span>
                  <span style={{ fontSize: 16, fontWeight: 600 }}>{u.name}</span>
                  <span style={{ fontSize: 13, color: `${ink}0.75)` }}>{u.text}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {sheet && (
        <OpponentsMenu
          opponents={opponents}
          onChange={choose}
          onFight={() => restart(false)}
          onWatch={() => restart(true)}
          onClose={started ? () => setSheet(false) : null}
        />
      )}

      {message && !sheet && (
        <div
          role="status"
          style={{
            position: 'absolute',
            // A line during the fight sits high, clear of Rusty and the thumb controls.
            top: message.over ? '38%' : '22%',
            left: 16,
            right: 16,
            display: 'grid',
            justifyItems: 'center',
            textAlign: 'center',
            gap: 16,
            pointerEvents: message.over ? 'auto' : 'none',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: message.over ? 32 : 24,
              letterSpacing: '0.04em',
              textShadow: '0 2px 12px #1c0e07',
            }}
          >
            {message.text}
          </p>
          {message.sub && <p style={{ margin: 0, fontSize: 16 }}>{message.sub}</p>}
          {message.over && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => restart(watch)} style={pill(true)}>
                Fight again
              </button>
              <button type="button" onClick={() => setSheet(true)} style={pill()}>
                Choose opponents
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}

/** Sandstorm, Matrix and Soaked, while they last, and the upgrades you have. */
function Chips({ status }: { status: ArenaStatus }) {
  const on = [
    status.storm && 'Sandstorm',
    status.matrix && 'Matrix',
    status.soaked && 'Soaked',
  ].filter(Boolean) as string[];
  const n = stacks(status.upgrades);
  const ups = Object.entries(n).map(
    ([id, k]) => `${upgradeById(id as never).name}${(k ?? 0) > 1 ? ` ×${k}` : ''}`,
  );
  if (!on.length && !ups.length) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 240 }}>
      {on.map((c) => (
        <span
          key={c}
          role="note"
          style={{
            padding: '4px 8px',
            borderRadius: 999,
            background: 'rgba(196,160,96,0.25)',
            border: '1px solid rgba(196,160,96,0.6)',
            fontSize: 13,
          }}
        >
          {c}
        </span>
      ))}
      {ups.length > 0 && (
        <span title="Your upgrades" style={{ fontSize: 13, color: '#ffd27a' }}>
          {ups.join(' · ')}
        </span>
      )}
    </div>
  );
}

/** The boss's big bar along the top, red-hot when he rages. */
function BossBar({ boss, low }: { boss: NonNullable<ArenaStatus['boss']>; low: boolean }) {
  return (
    <section
      aria-label="Boss"
      style={{
        position: 'absolute',
        // On a phone the top corners are full (your health, the enemies left): it goes under them.
        top: low ? 112 : 16,
        left: '50%',
        transform: 'translateX(-50%)',
        width: low ? 'min(360px, 80vw)' : 'min(360px, 40vw)',
        display: 'grid',
        gap: 4,
        justifyItems: 'center',
        pointerEvents: 'none',
      }}
    >
      <span
        style={{
          fontSize: low ? 14 : 16,
          fontWeight: 600,
          textShadow: '0 2px 8px #1c0e07',
          color: boss.rage ? '#ff8a50' : undefined,
        }}
      >
        {low ? boss.title.split(',')[0] : boss.title}
      </span>
      <div
        style={{
          width: '100%',
          height: 12,
          borderRadius: 999,
          background: 'rgba(26,14,8,0.8)',
          border: `1px solid ${boss.rage ? '#ff8a50' : 'rgba(196,160,96,0.6)'}`,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${(100 * Math.max(0, boss.hp)) / boss.maxHp}%`,
            height: '100%',
            background: boss.rage ? '#e0603a' : TEAM_COLOURS.delta,
            transition: 'width 120ms',
          }}
        />
      </div>
    </section>
  );
}

/**
 * The stage over the menu: every Delta Hero in a torch-lit half circle, the one you tapped forward
 * doing his introduction, his quote in a bubble.
 */
function OpponentStage({ focus, quote }: { focus: DeltaId; quote: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const showRef = useRef<Showcase | null>(null);
  const firstFocus = useRef(focus);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let show: Showcase;
    try {
      show = new Showcase(canvas, firstFocus.current);
    } catch {
      // No WebGL (an old phone, a test): the cards below still work.
      return;
    }
    showRef.current = show;
    const resize = () => show.resize(canvas.clientWidth, canvas.clientHeight);
    resize();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    ro?.observe(canvas);
    show.start();
    return () => {
      ro?.disconnect();
      show.dispose();
      showRef.current = null;
    };
  }, []);
  useEffect(() => {
    showRef.current?.focus(focus);
  }, [focus]);
  return (
    <div
      style={{
        position: 'relative',
        flex: '1 1 360px',
        height: 'min(52vh, 420px)',
        minHeight: 200,
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid rgba(196,160,96,0.45)',
      }}
    >
      <canvas
        ref={canvasRef}
        aria-label={`${titleOf(focus)} on the stage`}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      <p
        role="status"
        style={{
          position: 'absolute',
          top: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          margin: 0,
          maxWidth: '72%',
          padding: '4px 16px',
          borderRadius: 16,
          background: 'rgba(245,236,220,0.94)',
          color: '#5C3018',
          fontSize: 14,
          fontWeight: 600,
          fontStyle: 'italic',
          textAlign: 'center',
        }}
      >
        <span style={{ display: 'block', fontSize: 13, fontStyle: 'normal' }}>
          {titleOf(focus)}
        </span>
        « {quote} »
      </p>
    </div>
  );
}

/**
 * Choose your opponents (docs/specs/drive-arena.md): a card per Delta Hero, tapped in the order
 * you will fight them, your lineup with each one's story, the kinds for the waves and helpers,
 * and Fight.
 */
function OpponentsMenu({
  opponents,
  onChange,
  onFight,
  onWatch,
  onClose,
}: {
  opponents: Opponents;
  onChange: (o: Opponents) => void;
  onFight: () => void;
  /** Sits you out to watch the enemy teams fight each other. */
  onWatch: () => void;
  onClose: (() => void) | null;
}) {
  const head = { margin: 0, fontSize: 14, color: '#ffd27a' } as const;
  const { lineup } = opponents;
  const [focus, setFocus] = useState<DeltaId>(lineup[0] ?? 'krabir');
  const [said, setSaid] = useState(0);
  return (
    <section
      role="dialog"
      aria-label="Choose your opponents"
      style={{
        position: 'absolute',
        inset: 0,
        overflowY: 'auto',
        padding: 16,
        display: 'grid',
        gap: 16,
        alignContent: 'start',
        justifyItems: 'center',
        background: 'rgba(20,10,5,0.9)',
        touchAction: 'pan-y',
      }}
    >
      <div
        style={{
          width: 'min(880px, 100%)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 24, letterSpacing: '0.04em' }}>Choose your opponents</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          {onClose && (
            <button type="button" onClick={onClose} style={pill()}>
              Back
            </button>
          )}
          <button type="button" onClick={onWatch} style={pill()}>
            Watch
          </button>
          <button type="button" onClick={onFight} style={pill(true)}>
            Fight
          </button>
        </div>
      </div>
      <div
        style={{
          width: 'min(880px, 100%)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 16,
          alignItems: 'flex-start',
        }}
      >
        <OpponentStage focus={focus} quote={lineFor(focus, said, 'enter')} />
        <div style={{ flex: '1 1 360px', display: 'grid', gap: 16, minWidth: 0 }}>
          <p style={head}>
            Tap them in the order you want to fight them: one at a time, from the first wave.
          </p>
          <ul
            aria-label="Delta Heroes"
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
              gap: 12,
            }}
          >
            {DELTA.map((d) => {
              const n = lineup.indexOf(d.id) + 1;
              return (
                <li key={d.id}>
                  <button
                    type="button"
                    aria-pressed={n > 0}
                    aria-label={n ? `${d.title}, opponent ${n}` : d.title}
                    onClick={() => {
                      setFocus(d.id);
                      setSaid((k) => k + 1);
                      onChange(toggleLineup(opponents, d.id));
                    }}
                    style={{
                      position: 'relative',
                      width: '100%',
                      padding: 0,
                      display: 'grid',
                      borderRadius: 12,
                      overflow: 'hidden',
                      border: `2px solid ${n ? GOLD : 'rgba(196,160,96,0.3)'}`,
                      background: '#2a160c',
                      color: `${ink}0.95)`,
                      fontFamily: serif,
                      cursor: 'pointer',
                      textAlign: 'left',
                      opacity: n ? 1 : 0.8,
                    }}
                  >
                    <img
                      src={portraitOf(d.id)}
                      alt=""
                      width={240}
                      height={300}
                      style={{
                        width: '100%',
                        height: 'auto',
                        display: 'block',
                        aspectRatio: '4 / 5',
                      }}
                    />
                    <span style={{ padding: '8px 8px 0', fontSize: 16, fontWeight: 600 }}>
                      {d.name}
                    </span>
                    <span style={{ padding: '0 8px 8px', fontSize: 13, color: `${ink}0.7)` }}>
                      {d.title === d.name
                        ? ' '
                        : d.title.replace(`${d.name}, `, '').replace(`${d.name} `, '')}
                    </span>
                    {n > 0 && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 8,
                          left: 8,
                          width: 32,
                          height: 32,
                          borderRadius: 999,
                          display: 'grid',
                          placeItems: 'center',
                          background: GOLD,
                          color: '#5C3018',
                          fontSize: 16,
                          fontWeight: 700,
                        }}
                      >
                        {n}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <section aria-label="Your lineup" style={{ display: 'grid', gap: 8 }}>
            <p style={head}>Your lineup</p>
            {lineup.length === 0 && (
              <p style={{ margin: 0, fontSize: 14, color: `${ink}0.75)` }}>
                No one picked: Fight is the endless waves of goblins, cacti, lizardmen and robots.
              </p>
            )}
            <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
              {lineup.map((id, i) => {
                const d = DELTA.find((x) => x.id === id);
                if (!d) return null;
                return (
                  <li
                    key={id}
                    style={{
                      display: 'grid',
                      gap: 4,
                      padding: 12,
                      borderRadius: 12,
                      border: '1px solid rgba(196,160,96,0.45)',
                      background: 'rgba(42,22,12,0.85)',
                    }}
                  >
                    <span style={{ fontSize: 16, fontWeight: 600 }}>
                      {i + 1}. {d.title}
                    </span>
                    <span style={{ fontSize: 14, lineHeight: 1.5, fontStyle: 'italic' }}>
                      {d.story}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
          <section style={{ display: 'grid', gap: 8 }}>
            <p style={head}>Helpers and waves</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {ENEMY_GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={opponents.kinds.includes(g)}
                  onClick={() => onChange(toggleKind(opponents, g))}
                  style={pill(opponents.kinds.includes(g))}
                >
                  {GROUP_NAMES[g]}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
