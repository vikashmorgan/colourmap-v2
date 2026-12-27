'use client';

/**
 * The light blade fight (docs/specs/drive-blade.md): the screen over it. One thumb walks, the other
 * strikes, jumps, guards and pushes; at the big moments a button comes up over whoever it is about.
 */

import Link from 'next/link';
import {
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { DuelScene, DuelStatus } from '@/components/blade/scene';
import { BladeAudio } from '@/components/blade/sound';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { NO_SELECT, padOf } from '@/components/Mothership';
import { STICK_REACH, stickOf } from '@/components/SpaceFlight';
import { CharacterPick, loadMainCharacter } from '@/components/space/CharacterPick';
import { type Command, type Prompt, STAGES } from '@/lib/art/blade-duel';
import { PLACES, type PlaceId, placeOf } from '@/lib/art/blade-places';
import { bladeCue } from '@/lib/art/blade-sound';
import { FIGHTS_HREF } from '@/lib/art/fights';
import { FENCERS, fencer, type MainCharacter } from '@/lib/art/main-character';
import { HUNT } from '@/lib/art/mound-hunt';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';

const START: DuelStatus = {
  life: 1,
  charge: 0,
  power: '',
  stage: 0,
  rival: null,
  prompt: null,
  lock: 0,
  hung: 0,
  over: 'none',
};

/** The word on the button that comes up. */
export const PROMPTS: Record<NonNullable<Prompt>['kind'], string> = {
  finish: 'Finish',
  lock: 'Tap tap',
  jump: 'Jump',
  guard: 'Guard',
  push: 'Push',
};

/** What a key does, or null. */
export function keyOf(key: string): Command | 'guard' | null {
  const k = key.toLowerCase();
  if (k === 'j' || k === 'enter') return 'strike';
  if (k === ' ') return 'jump';
  if (k === 'k' || k === 'shift') return 'guard';
  if (k === 'l' || k === 'f') return 'push';
  return null;
}

/** A thin line of light: how much is left. */
function Line({ u, colour, label }: { u: number; colour: string; label: string }) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: 4,
        borderRadius: 4,
        background: 'rgba(28,16,10,0.6)',
      }}
    >
      <meter
        aria-label={label}
        min={0}
        max={1}
        value={u}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0 }}
      />
      <div
        style={{
          width: `${Math.max(0, u) * 100}%`,
          height: '100%',
          borderRadius: 4,
          background: colour,
          boxShadow: `0 0 12px ${colour}`,
          transition: 'width 160ms ease-out',
        }}
      />
    </div>
  );
}

/** What is said of the last one standing in your way. */
const ECLIPSE = { name: 'Eclipse', beaten: 'Eclipse is broken.' };
const QUEEN = { name: 'The queen', beaten: 'The queen is gone.' };

/**
 * `fights`: opened as Arena Sword Fights (docs/specs/drive-fights.md), so Leave goes back there.
 * `hunt`: opened as the Mound Hunt (docs/specs/drive-mounds.md): one place, its own rooms and queen.
 */
export default function BladeDuel({
  fights = false,
  hunt = false,
}: {
  fights?: boolean;
  hunt?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<DuelScene | null>(null);
  const promptRef = useRef<HTMLButtonElement>(null);
  /** Where you fight: null while you choose, undefined until the address has been read. */
  const [place, setPlace] = useState<PlaceId | 'mound' | null | undefined>(undefined);
  const [who, setWho] = useState<MainCharacter>('lantern');
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<DuelStatus>(START);
  const [title, setTitle] = useState('');
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);

  const guard = useCallback((on: boolean) => {
    if (sceneRef.current) sceneRef.current.pad = { ...sceneRef.current.pad, guard: on };
  }, []);
  /** The Guard button a thumb holds. */
  const heldRef = useRef<Element | null>(null);
  // A button that leaves the page under the thumb never says it was let go.
  useEffect(() => {
    if (!heldRef.current || heldRef.current.isConnected) return;
    heldRef.current = null;
    guard(false);
  });
  const press = (what: Command) => sceneRef.current?.press(what);

  useEffect(() => {
    setWho(loadMainCharacter());
    setPlace(hunt ? 'mound' : placeOf(new URLSearchParams(window.location.search).get('place')));
  }, [hunt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    setReady(false);
    setStatus(START);
    if (!canvas || !place) return;
    let scene: DuelScene | null = null;
    let gone = false;
    const sound = new BladeAudio();
    const keys = new Set<string>();
    const wake = () => sound.start();
    const walk = () => {
      const { x, y } = padOf(keys);
      if (sceneRef.current) sceneRef.current.pad = { ...sceneRef.current.pad, x, y };
    };
    const onKey = (e: KeyboardEvent, down: boolean) => {
      const what = keyOf(e.key);
      if (what === 'guard') guard(down);
      else if (what) {
        if (down && !e.repeat) sceneRef.current?.press(what);
        if (e.key === ' ') e.preventDefault();
      } else {
        const k = e.key.toLowerCase();
        if (down) keys.add(k);
        else keys.delete(k);
        walk();
      }
    };
    const down = (e: KeyboardEvent) => onKey(e, true);
    const up = (e: KeyboardEvent) => onKey(e, false);
    const still = () => {
      keys.clear();
      walk();
      guard(false);
    };
    const fit = () => scene?.resize(canvas.clientWidth, canvas.clientHeight);
    // three.js is loaded only here, in the browser.
    const phone = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    Promise.all([
      import('@/components/blade/scene'),
      // The arenas bring the jungle, the mine and Dalí's room with them: only when one is chosen.
      place === 'ball' || place === 'mound' ? null : import('@/components/blade/arena-place'),
      place === 'mound' ? import('@/components/mound/place') : null,
    ])
      .then(([{ DuelScene }, arenas, mound]) => {
        if (gone) return;
        const from = Number(new URLSearchParams(window.location.search).get('stage') ?? 0);
        const stage = Number.isInteger(from)
          ? Math.max(0, Math.min((mound ? HUNT : STAGES).length - 1, from))
          : 0;
        scene = new DuelScene(canvas, {
          stage,
          who: fencer(loadMainCharacter()),
          place: mound
            ? () => mound.moundPlace(phone)
            : arenas && place !== 'ball' && place !== 'mound'
              ? (r) => arenas.arenaPlace(place, r, phone)
              : undefined,
        });
        setReady(true);
        sceneRef.current = scene;
        scene.onStatus = setStatus;
        scene.onHum = (mine, theirs) => sound.hum(mine, theirs);
        scene.onEvents = (events, ear) => {
          for (const e of events) {
            const cue = bladeCue(e, ear);
            if (cue) sound.play(cue);
            if (e.type === 'stage') setTitle(e.name);
            if (e.type === 'open') setTitle('The way is open');
          }
        };
        scene.onPrompt = (at) => {
          const el = promptRef.current;
          // While blades are locked it has its own place.
          if (!el || !at || scene?.duel.lock) return;
          // Kept clear of the edges and of the thumbs.
          const x = Math.max(0.16, Math.min(0.84, at.x));
          const y = Math.max(0.2, Math.min(0.55, at.y));
          el.style.left = `${x * 100}%`;
          el.style.top = `${y * 100}%`;
        };
      })
      .catch((err) => {
        console.error('The blade fight could not start', err);
        setFailed(true);
      });
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      sound.dispose();
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [guard, place]);

  useEffect(() => {
    if (!title) return;
    const id = setTimeout(() => setTitle(''), 2200);
    return () => clearTimeout(id);
  }, [title]);

  // The last cut is worth seeing: the words wait until it has landed and settled.
  useEffect(() => {
    if (status.over === 'none') {
      setEnded(false);
      return;
    }
    const id = setTimeout(() => setEnded(true), status.over === 'won' ? 3000 : 1400);
    return () => clearTimeout(id);
  }, [status.over]);

  const stickRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const steer = (x: number, y: number) => {
    if (sceneRef.current) sceneRef.current.pad = { ...sceneRef.current.pad, x, y };
  };
  const stickDown = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current) return;
    stickRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const stickMove = (e: PointerEvent<HTMLDivElement>) => {
    const st = stickRef.current;
    if (!st || st.id !== e.pointerId) return;
    const p = stickOf(e.clientX - st.x, e.clientY - st.y);
    steer(p.turn, p.climb);
    setStick({ x: st.x, y: st.y, dx: p.turn * STICK_REACH, dy: -p.climb * STICK_REACH });
  };
  const stickUp = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current?.id !== e.pointerId) return;
    stickRef.current = null;
    setStick(null);
    steer(0, 0);
  };

  const last = hunt ? QUEEN : ECLIPSE;
  const prompt = status.prompt;
  const calls = prompt?.kind;
  // Blade on blade: the view is what matters, so everything but the one button steps back.
  const locked = status.over === 'none' && calls === 'lock';
  const quiet: CSSProperties = { opacity: locked ? 0.18 : 1, transition: 'opacity 240ms' };
  const round = (size: number, lit: boolean): CSSProperties => ({
    width: size,
    height: size,
    borderRadius: '50%',
    border: `1px solid ${lit ? 'rgba(255,214,140,1)' : 'rgba(242,172,58,0.55)'}`,
    background: lit ? 'rgba(190,100,30,0.7)' : 'rgba(46,22,12,0.66)',
    boxShadow: lit ? '0 0 32px rgba(255,170,70,0.8)' : 'none',
    color: '#F5ECDC',
    fontFamily: serif,
    fontSize: size > 80 ? 20 : 16,
    cursor: 'pointer',
    touchAction: 'none',
    pointerEvents: 'auto',
    position: 'absolute',
    transition: 'background 120ms, box-shadow 120ms',
  });
  const act = (what: Command) => (e: PointerEvent) => {
    e.preventDefault();
    press(what);
  };
  const letGo = () => {
    heldRef.current = null;
    guard(false);
  };
  const holdGuard = {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      heldRef.current = e.currentTarget;
      guard(true);
    },
    onPointerUp: letGo,
    onPointerCancel: letGo,
    onLostPointerCapture: letGo,
  };
  const full = status.charge >= 1;
  const core = full ? 'rgb(150,78,24)' : 'rgb(48,24,13)';
  const pill: CSSProperties = {
    border: `1px solid ${ink}0.35)`,
    background: 'rgba(28,20,14,0.6)',
    color: `${ink}0.92)`,
    fontFamily: serif,
    borderRadius: 999,
    padding: '8px 16px',
    fontSize: 14,
    cursor: 'pointer',
    textDecoration: 'none',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: '#070505',
        fontFamily: serif,
        color: `${ink}0.92)`,
        touchAction: 'none',
        overflow: 'hidden',
        ...NO_SELECT,
      }}
      onContextMenu={(e) => e.preventDefault()}
      // A tap anywhere pushes; the buttons speak for themselves.
      onPointerDownCapture={(e) => {
        if (locked && !(e.target as Element).closest('button, a')) press('strike');
      }}
    >
      <KeyMap game="blade" />
      <canvas
        key={place ?? 'none'}
        ref={canvasRef}
        data-testid="blade-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      {failed && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {/* A little dusk at the top, so the words read against a bright sky. */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: '0 0 auto',
          height: 160,
          background: 'linear-gradient(rgba(16,8,5,0.6), rgba(16,8,5,0))',
          pointerEvents: 'none',
        }}
      />
      <header
        style={{
          position: 'absolute',
          top: 'calc(16px + env(safe-area-inset-top))',
          left: 16,
          right: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 24,
          zIndex: 2,
        }}
      >
        <div
          style={{
            width: 'min(44vw, 260px)',
            display: 'grid',
            gap: 16,
            paddingTop: 12,
            visibility: ready ? 'visible' : 'hidden',
          }}
        >
          <Line u={status.life} colour="#f2ac3a" label="Your life" />
          {status.rival !== null && (
            <div style={{ display: 'grid', gap: 4 }}>
              <span style={{ fontSize: 14, letterSpacing: '0.24em' }}>
                {last.name.toUpperCase()}
              </span>
              <Line u={status.rival} colour="#ff3a24" label={last.name} />
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <KeysButton style={pill} />
          <Link href={fights || hunt ? FIGHTS_HREF : '/geometry-field/mothership'} style={pill}>
            Leave
          </Link>
        </div>
      </header>
      {title && status.over === 'none' && (
        <p
          data-testid="stage"
          style={{
            position: 'absolute',
            top: '22%',
            width: '100%',
            margin: 0,
            textAlign: 'center',
            fontSize: 24,
            letterSpacing: '0.2em',
            color: '#F5ECDC',
            textShadow: '0 0 24px rgba(255,140,50,0.7), 0 1px 8px rgba(7,5,5,0.9)',
            pointerEvents: 'none',
          }}
        >
          {title}
        </p>
      )}
      {/* The left thumb's half: put it down anywhere and roll it. */}
      <div
        data-testid="stick"
        onPointerDown={stickDown}
        onPointerMove={stickMove}
        onPointerUp={stickUp}
        onPointerCancel={stickUp}
        style={{ position: 'absolute', left: 0, bottom: 0, width: '50%', height: '60%' }}
      />
      <div
        aria-hidden
        style={{
          position: 'absolute',
          left: stick ? stick.x - STICK_REACH : 32,
          ...(stick
            ? { top: stick.y - STICK_REACH }
            : { bottom: 'calc(56px + env(safe-area-inset-bottom))' }),
          width: STICK_REACH * 2,
          height: STICK_REACH * 2,
          borderRadius: '50%',
          border: `1px solid ${ink}${stick ? 0.5 : 0.35})`,
          background: 'rgba(28,16,10,0.22)',
          pointerEvents: 'none',
          ...quiet,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: STICK_REACH - 20 + (stick?.dx ?? 0),
            top: STICK_REACH - 20 + (stick?.dy ?? 0),
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: `${ink}${stick ? 0.45 : 0.3})`,
          }}
        />
      </div>
      {ready && status.over === 'none' && <KeyLine game="blade" />}
      {ready && status.over === 'none' && (
        <nav
          aria-label="Fight"
          style={{
            position: 'absolute',
            right: 16,
            bottom: 'calc(40px + env(safe-area-inset-bottom))',
            width: 204,
            height: 220,
            pointerEvents: 'none',
            ...quiet,
          }}
        >
          <button
            type="button"
            onPointerDown={act('strike')}
            style={{
              ...round(100, calls === 'finish' || calls === 'lock'),
              right: 0,
              bottom: 0,
            }}
          >
            Strike
          </button>
          <button
            type="button"
            onPointerDown={act('jump')}
            style={{ ...round(76, calls === 'jump'), right: 112, bottom: 4 }}
          >
            Jump
          </button>
          <button
            type="button"
            {...holdGuard}
            style={{ ...round(76, calls === 'guard'), right: 84, bottom: 92 }}
          >
            Guard
          </button>
          <button
            type="button"
            aria-label={full ? `Force, ${status.power} ready` : 'Force'}
            onPointerDown={act('push')}
            style={{
              ...round(76, calls === 'push' || full),
              right: 0,
              bottom: 116,
              // The ring round it fills as your blows land.
              border: '3px solid transparent',
              background: `linear-gradient(${core}, ${core}) padding-box, conic-gradient(#ffcf7a ${status.charge * 360}deg, rgba(242,172,58,0.25) 0deg) border-box`,
            }}
          >
            Force
          </button>
        </nav>
      )}
      {prompt && status.over === 'none' && (
        <button
          ref={promptRef}
          type="button"
          data-testid="prompt"
          key={prompt.kind}
          {...(prompt.kind === 'guard'
            ? holdGuard
            : {
                onPointerDown: act(
                  prompt.kind === 'jump' ? 'jump' : prompt.kind === 'push' ? 'push' : 'strike',
                ),
              })}
          style={{
            position: 'absolute',
            left: '50%',
            top: '35%',
            transform: 'translate(-50%, -50%)',
            width: prompt.kind === 'finish' || prompt.kind === 'lock' ? 92 : 68,
            height: prompt.kind === 'finish' || prompt.kind === 'lock' ? 92 : 68,
            borderRadius: '50%',
            border: '2px solid #ffd58a',
            background: 'rgba(110,48,14,0.62)',
            boxShadow: '0 0 36px rgba(255,170,70,0.75), inset 0 0 16px rgba(255,190,100,0.4)',
            color: '#F5ECDC',
            fontFamily: serif,
            fontSize: prompt.kind === 'finish' || prompt.kind === 'lock' ? 20 : 16,
            cursor: 'pointer',
            touchAction: 'none',
            zIndex: 1,
            ...(locked && {
              // Low in the middle, off the two of them; its ring is how far you have pushed.
              left: '50%',
              top: 'auto',
              bottom: 'calc(72px + env(safe-area-inset-bottom))',
              transform: 'translateX(-50%)',
              width: 116,
              height: 116,
              border: '5px solid transparent',
              background: `linear-gradient(#5a2a10, #5a2a10) padding-box, conic-gradient(#ffcf7a ${Math.round((status.lock + 1) * 180)}deg, rgba(255,70,40,0.75) 0deg) border-box`,
            }),
          }}
        >
          {PROMPTS[prompt.kind]}
        </button>
      )}
      {place === null && (
        <section
          aria-label="Where to fight"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 1,
            display: 'grid',
            placeContent: 'safe center',
            overflowY: 'auto',
            gap: 12,
            padding: '64px 24px 24px',
            background: 'radial-gradient(circle at 50% 40%, #2a130a, #070505 70%)',
          }}
        >
          <h1
            style={{
              margin: '0 0 16px',
              textAlign: 'center',
              fontSize: 24,
              fontWeight: 400,
              letterSpacing: '0.2em',
            }}
          >
            Light blade
          </h1>
          {PLACES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPlace(p.id)}
              style={{
                ...pill,
                display: 'grid',
                gap: 4,
                width: 'min(80vw, 320px)',
                padding: '12px 24px',
                textAlign: 'center',
              }}
            >
              <span style={{ fontSize: 20 }}>{p.name}</span>
              <span style={{ fontSize: 14, color: `${ink}0.72)` }}>{p.power}</span>
            </button>
          ))}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16 }}>
            <CharacterPick who={fencer(who)} onChange={setWho} pill={pill} from={FENCERS} />
          </div>
        </section>
      )}
      {place && !ready && !failed && (
        <p
          role="status"
          style={{
            position: 'absolute',
            top: '44%',
            width: '100%',
            margin: 0,
            textAlign: 'center',
            fontSize: 20,
            letterSpacing: '0.12em',
          }}
        >
          {hunt ? 'The mounds' : PLACES.find((p) => p.id === place)?.name}
        </p>
      )}
      {ended && (
        <section
          data-testid="over"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeContent: 'start center',
            paddingTop: '24vh',
            justifyItems: 'center',
            gap: 24,
            zIndex: 3,
            background: 'radial-gradient(rgba(7,5,5,0.1), rgba(7,5,5,0.55))',
          }}
        >
          <p style={{ margin: 0, fontSize: 32, textShadow: '0 1px 12px rgba(7,5,5,0.9)' }}>
            {status.over === 'won' ? last.beaten : 'You are down.'}
          </p>
          <button
            type="button"
            onClick={() => sceneRef.current?.again()}
            style={{ ...pill, fontSize: 20, padding: '12px 32px', borderColor: '#f2ac3a' }}
          >
            {status.over === 'won' ? 'Fight again' : 'Get up'}
          </button>
          {!hunt && (
            <button type="button" onClick={() => setPlace(null)} style={pill}>
              Another place
            </button>
          )}
        </section>
      )}
    </div>
  );
}
