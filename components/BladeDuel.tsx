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
import AtomWait from '@/components/AtomWait';
import { ComboName, CombosCard, FoeBalance } from '@/components/blade/FightMarks';
import { PlaceMenu } from '@/components/blade/PlaceMenu';
import type { DuelScene, DuelStatus } from '@/components/blade/scene';
import { BladeAudio } from '@/components/blade/sound';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton } from '@/components/keys/SoundButton';
import { NO_SELECT, padOf } from '@/components/Mothership';
import RobotBuilder from '@/components/RobotBuilder';
import { STICK_REACH, stickOf } from '@/components/SpaceFlight';
import { openPlace } from '@/components/space/first-picture';
import type { TowerMusic } from '@/components/tower/music';
import { COMBOS, type Combo, SAND } from '@/lib/art/blade-craft';
import { type Command, type FoeKind, type Prompt, STAGES } from '@/lib/art/blade-duel';
import { keepFighter, lastFighter, loadFighter } from '@/lib/art/blade-fighters';
import { PLACES, type PlaceId, placeOf } from '@/lib/art/blade-places';
import { bladeCue } from '@/lib/art/blade-sound';
import { FIGHTS_HREF } from '@/lib/art/fights';
import { HUNT } from '@/lib/art/mound-hunt';
import type { RobotBuild } from '@/lib/art/robot-build';
import { clearMine } from '@/lib/art/small-robots';
import { LAST_FIGHT, moodOf, TOWER_STAGES } from '@/lib/art/tower-fight';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';

const START: DuelStatus = {
  life: 1,
  charge: 0,
  power: '',
  stage: 0,
  rival: null,
  boss: null,
  balance: 1,
  theirs: null,
  sand: null,
  prompt: null,
  special: false,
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
  if (k === 'x') return 'special';
  if (k === 'q') return 'pulse';
  if (k === 'r') return 'sand';
  return null;
}

/** The ring round a call to block or jump begins to close this long before the blow lands (s). */
const CLOSING = 0.6;

/** A thin line of light: how much is left. */
function Line({
  u,
  colour,
  label,
  height = 4,
}: {
  u: number;
  colour: string;
  label: string;
  height?: number;
}) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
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
/** The ones before Eclipse: only their names are needed, over their life. */
const NAMES: Partial<Record<FoeKind, string>> = { hask: 'Captain Hask', regent: 'The Regent' };
const OPERATOR = { name: 'The operator', beaten: 'The tower is yours.' };
/** How long the view is left alone before a way down is offered (ms). */
export const ALONE = 9000;

/**
 * `fights`: opened as Arena Sword Fights (docs/specs/drive-fights.md), so Leave goes back there.
 * `hunt`: opened as the Mound Hunt (docs/specs/drive-mounds.md): one place, its own rooms and queen.
 * `tower`: the radio tower (docs/specs/drive-radio-tower.md); `onDone` when you climb down from the view,
 * for a story that goes on from there.
 */
export default function BladeDuel({
  fights = false,
  hunt = false,
  tower = false,
  onDone,
}: {
  fights?: boolean;
  hunt?: boolean;
  tower?: boolean;
  onDone?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<DuelScene | null>(null);
  const promptRef = useRef<HTMLButtonElement>(null);
  const foeRef = useRef<HTMLDivElement>(null);
  /** Where you fight: null while you choose, undefined until the address has been read. */
  const [place, setPlace] = useState<PlaceId | 'mound' | 'tower' | null | undefined>(undefined);
  /** Who you are: null while you choose. */
  const [who, setWho] = useState<RobotBuild | null>(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<DuelStatus>(START);
  const [title, setTitle] = useState('');
  /** The combo going off now, and which one it is in the row: a new one starts its name again. */
  const [combo, setCombo] = useState<{ what: Combo; n: number } | null>(null);
  const [card, setCard] = useState(false);
  const closeCard = useCallback(() => setCard(false), []);
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  /** The tower is won: nothing left to fight, only the way up and the view. */
  const [calm, setCalm] = useState(false);
  /** The miners' pit is cleared: a small robot comes with you, for the first time or again. */
  const [friend, setFriend] = useState<'new' | 'old' | null>(null);
  /** Dark for a moment, on the stair. */
  const [dark, setDark] = useState(false);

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
    const asked = new URLSearchParams(window.location.search).get('place');
    const at = tower ? 'tower' : hunt ? 'mound' : placeOf(asked);
    setPlace(at);
    // Sent straight to a place, you go as the one you were last.
    if (at) setWho(loadFighter());
  }, [hunt, tower]);

  useEffect(() => {
    const canvas = canvasRef.current;
    setReady(false);
    setStatus(START);
    setCalm(false);
    if (!canvas || !place || !who) return;
    let scene: DuelScene | null = null;
    let gone = false;
    const sound = new BladeAudio();
    const keys = new Set<string>();
    let music: TowerMusic | null = null;
    let touched = false;
    const wake = () => {
      touched = true;
      sound.start();
      music?.start();
    };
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
      place === 'ball' || place === 'mound' || place === 'tower'
        ? null
        : import('@/components/blade/arena-place'),
      place === 'mound' ? import('@/components/mound/place') : null,
      place === 'tower'
        ? Promise.all([import('@/components/tower/place'), import('@/components/tower/music')])
        : null,
    ])
      .then(async ([{ DuelScene }, arenas, mound, radio]) => {
        const from = Number(new URLSearchParams(window.location.search).get('stage') ?? 0);
        const stage = Number.isInteger(from)
          ? Math.max(0, Math.min((radio ? TOWER_STAGES : mound ? HUNT : STAGES).length - 1, from))
          : 0;
        // The mound is made a little at a time, before the rest of the fight.
        const land = () => mound?.moundPlace(phone) ?? null;
        const make = (built: ReturnType<typeof land>) =>
          new DuelScene(canvas, {
            stage,
            you: who,
            fine: !phone,
            autoplay: false,
            place: radio
              ? (r) => radio[0].towerPlace(r, phone)
              : built
                ? () => built
                : arenas && place !== 'ball' && place !== 'mound' && place !== 'tower'
                  ? (r) => arenas.arenaPlace(place, r, phone)
                  : undefined,
          });
        const opened = await openPlace(land, make, () => gone);
        if (!opened) return;
        scene = opened;
        sceneRef.current = scene;
        if (radio) {
          music = new radio[1].TowerMusic();
          if (touched) music.start();
        }
        scene.onStatus = (s) => {
          setStatus(s);
          if (!radio || !scene) return;
          const mood = moodOf(scene.duel);
          setCalm(mood.won);
          music?.follow(mood);
          // At the end of the gangway you only look.
          if (s.over === 'won') scene.pad = { ...scene.pad, x: 0, y: 0, guard: false };
        };
        scene.onHum = (mine, theirs) => sound.hum(mine, theirs);
        scene.onEvents = (events, ear) => {
          for (const e of events) {
            const cue = bladeCue(e, ear);
            if (cue) sound.play(cue);
            if (e.type === 'stage') setTitle(e.name);
            if (e.type === 'open' && !(radio && scene && moodOf(scene.duel).won))
              setTitle('The way is open');
            else if (e.type === 'open' && scene?.duel.stage === LAST_FIGHT)
              setTitle('The tower is yours');
            if (e.type === 'combo') {
              const what = COMBOS.find((c) => c.id === e.combo);
              if (what) setCombo((was) => ({ what, n: (was?.n ?? 0) + 1 }));
            }
            if (e.type === 'rise') {
              setDark(true);
              setTimeout(() => setDark(false), 180);
            }
          }
        };
        scene.onFoe = (at) => {
          const el = foeRef.current;
          if (!el) return;
          el.style.visibility = at ? 'visible' : 'hidden';
          if (!at) return;
          el.style.left = `${at.x * 100}%`;
          el.style.top = `${at.y * 100}%`;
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
        scene.start();
        setReady(true);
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
      music?.dispose();
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [guard, place, who]);

  useEffect(() => {
    if (!title) return;
    const id = setTimeout(() => setTitle(''), 2200);
    return () => clearTimeout(id);
  }, [title]);

  useEffect(() => {
    if (status.over !== 'won' || place !== 'mine') setFriend(null);
    else setFriend(clearMine() ? 'new' : 'old');
  }, [status.over, place]);

  useEffect(() => {
    if (!combo) return;
    const id = setTimeout(() => setCombo(null), 1500);
    return () => clearTimeout(id);
  }, [combo]);

  // The last cut is worth seeing: the words wait until it has landed and settled.
  useEffect(() => {
    if (status.over === 'none') {
      setEnded(false);
      return;
    }
    const id = setTimeout(
      () => setEnded(true),
      status.over === 'won' ? (tower ? ALONE : 3000) : 1400,
    );
    return () => clearTimeout(id);
  }, [status.over, tower]);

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

  /** Turning your head at the view: a finger or the mouse, anywhere. */
  const headRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const head = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      headRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const at = headRef.current;
      const scene = sceneRef.current;
      if (at?.id !== e.pointerId || !scene) return;
      const [round, up] = scene.gaze;
      scene.gaze = [
        round - (e.clientX - at.x) * 0.004,
        Math.max(-0.3, Math.min(0.6, up + (e.clientY - at.y) * 0.003)),
      ];
      headRef.current = { id: at.id, x: e.clientX, y: e.clientY };
    },
    onPointerUp: () => {
      headRef.current = null;
    },
    onPointerCancel: () => {
      headRef.current = null;
    },
  };
  const again = () => {
    if (sceneRef.current) sceneRef.current.gaze = [0, 0];
    sceneRef.current?.again();
  };

  const home = fights || hunt || tower ? FIGHTS_HREF : '/geometry-field/mothership';
  const last = tower ? OPERATOR : hunt ? QUEEN : ECLIPSE;
  const boss = (status.boss && NAMES[status.boss]) ?? last.name;
  const viewing = tower && status.over === 'won';
  const prompt = status.prompt;
  const calls = prompt?.kind;
  const large = calls === 'finish' || calls === 'lock';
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

  // The robot builder is the choice itself: it has the page to itself until you go on.
  if (place === null && !who)
    return (
      <RobotBuilder
        fight={{
          label: 'Choose your arena',
          build: lastFighter(),
          leave: home,
          onDone: (build) => {
            keepFighter(build);
            setWho(build);
          },
        }}
      />
    );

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
      {place && !failed && (
        <AtomWait
          line={
            tower
              ? 'The radio tower'
              : hunt
                ? 'The mounds'
                : (PLACES.find((p) => p.id === place)?.name ?? '')
          }
          done={ready}
        />
      )}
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
            visibility: ready && !calm ? 'visible' : 'hidden',
          }}
        >
          <div style={{ display: 'grid', gap: 4 }}>
            <Line u={status.life} colour="#f2ac3a" label="Your life" />
            <Line u={status.balance} colour="#ffe2a8" label="Your balance" height={2} />
          </div>
          {status.rival !== null && (
            <div style={{ display: 'grid', gap: 4 }}>
              <span style={{ fontSize: 14, letterSpacing: '0.24em' }}>{boss.toUpperCase()}</span>
              <Line u={status.rival} colour="#ff3a24" label={boss} />
              {status.theirs !== null && (
                <Line u={status.theirs} colour="#ffe2a8" label={`Balance of ${boss}`} height={2} />
              )}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
          {ready && !calm && status.over === 'none' && (
            <button type="button" onClick={() => setCard(true)} style={pill}>
              Combos
            </button>
          )}
          <KeysButton style={pill} />
          {place !== null && <SoundButton style={pill} />}
          <Link href={home} style={pill}>
            Leave
          </Link>
        </div>
      </header>
      {combo && <ComboName key={combo.n} combo={combo.what} />}
      {title && !combo && status.over === 'none' && (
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
          ...(viewing && { opacity: 0 }),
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
      {ready && !calm && status.over === 'none' && <KeyLine game="blade" />}
      {ready && !calm && status.over === 'none' && (
        <nav
          aria-label="Fight"
          style={{
            position: 'absolute',
            right: 16,
            bottom: 'calc(40px + env(safe-area-inset-bottom))',
            width: 204,
            height: status.sand === null ? 220 : 292,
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
          {status.sand !== null &&
            (
              [
                ['pulse', 'Pulse', { right: 8, bottom: 204 }],
                ['sand', 'Sand', { right: 80, bottom: 180 }],
              ] as const
            ).map(([what, word, at]) => (
              <button
                key={what}
                type="button"
                aria-label={`${word}, ${status.sand} of ${SAND.most} handfuls`}
                onPointerDown={act(what)}
                style={{ ...round(60, false), ...at, opacity: status.sand ? 1 : 0.45 }}
              >
                {word}
                {/* What you have in your hand. */}
                <span
                  aria-hidden
                  style={{ display: 'flex', justifyContent: 'center', gap: 4, marginTop: 4 }}
                >
                  {Array.from({ length: SAND.most }, (_, i) => (
                    <span
                      key={i}
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        background: i < (status.sand ?? 0) ? '#ffcf7a' : 'rgba(245,236,220,0.25)',
                      }}
                    />
                  ))}
                </span>
              </button>
            ))}
        </nav>
      )}
      {!status.boss && status.theirs !== null && status.over === 'none' && (
        <FoeBalance u={status.theirs} at={foeRef} />
      )}
      {/* Beside the other buttons on a wide screen, above them on an upright phone. */}
      <style>{`.blade-special { right: 236px; bottom: calc(40px + env(safe-area-inset-bottom)) }
        @media (orientation: portrait) {
          .blade-special { right: 24px; bottom: calc(${status.sand === null ? 268 : 316}px + env(safe-area-inset-bottom)) }
        }
        @keyframes blade-special { from { opacity: 0; scale: 0.7 } }`}</style>
      {ready && !calm && !locked && status.special && status.over === 'none' && (
        <button
          type="button"
          className="blade-special"
          onPointerDown={act('special')}
          style={{
            ...round(100, true),
            border: '2px solid #ffd58a',
            boxShadow: '0 0 36px rgba(255,170,70,0.75), inset 0 0 16px rgba(255,190,100,0.4)',
            // It comes up softly: there is time.
            animation: 'blade-special 420ms ease-out',
          }}
        >
          Special
        </button>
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
                  prompt.kind === 'jump' || prompt.kind === 'push' ? prompt.kind : 'strike',
                ),
              })}
          style={{
            position: 'absolute',
            left: '50%',
            top: '35%',
            transform: 'translate(-50%, -50%)',
            width: large ? 92 : 68,
            height: large ? 92 : 68,
            borderRadius: '50%',
            border: '2px solid #ffd58a',
            background: 'rgba(110,48,14,0.62)',
            boxShadow: '0 0 36px rgba(255,170,70,0.75), inset 0 0 16px rgba(255,190,100,0.4)',
            color: '#F5ECDC',
            fontFamily: serif,
            fontSize: large ? 20 : 16,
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
          {prompt.left !== undefined && (
            // When the ring is closed, the blow is there.
            <span
              aria-hidden
              data-testid="closing"
              style={{
                position: 'absolute',
                inset: -4,
                borderRadius: '50%',
                border: `2px solid ${prompt.kind === 'jump' ? '#ff5a38' : '#ffe2a8'}`,
                transform: `scale(${1 + 1.1 * Math.min(1, prompt.left / CLOSING)})`,
                transition: 'transform 70ms linear',
                pointerEvents: 'none',
              }}
            />
          )}
        </button>
      )}
      {card && <CombosCard onClose={closeCard} />}
      {place === null && <PlaceMenu onPick={setPlace} />}
      {tower && (
        <div
          aria-hidden
          data-testid="dark"
          style={{
            position: 'absolute',
            inset: 0,
            background: '#070505',
            opacity: dark ? 1 : 0,
            transition: dark ? 'none' : 'opacity 1800ms ease-out',
            pointerEvents: 'none',
          }}
        />
      )}
      {viewing && (
        <div
          data-testid="view"
          {...head}
          style={{ position: 'absolute', inset: 0, zIndex: 1, cursor: 'grab' }}
        />
      )}
      {viewing && ended && (
        <div
          data-testid="over"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 'calc(32px + env(safe-area-inset-bottom))',
            display: 'flex',
            justifyContent: 'center',
            gap: 16,
            zIndex: 2,
            pointerEvents: 'none',
          }}
        >
          {onDone ? (
            <button type="button" onClick={onDone} style={{ ...pill, pointerEvents: 'auto' }}>
              Climb down
            </button>
          ) : (
            <button type="button" onClick={again} style={{ ...pill, pointerEvents: 'auto' }}>
              From the start
            </button>
          )}
        </div>
      )}
      {ended && !viewing && (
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
          {friend === 'new' && (
            <p style={{ margin: 0, fontSize: 20, textShadow: '0 1px 12px rgba(7,5,5,0.9)' }}>
              The mine is clear. A small robot comes with you now.
            </p>
          )}
          {friend && (
            <Link href="/small-robots" style={pill}>
              {friend === 'new' ? 'Meet your small robot' : 'Your small robot'}
            </Link>
          )}
          <button
            type="button"
            onClick={again}
            style={{ ...pill, fontSize: 20, padding: '12px 32px', borderColor: '#f2ac3a' }}
          >
            {status.over === 'won' ? 'Fight again' : 'Get up'}
          </button>
          {!hunt && !tower && (
            <div style={{ display: 'flex', gap: 16 }}>
              <button type="button" onClick={() => setPlace(null)} style={pill}>
                Another place
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlace(null);
                  setWho(null);
                }}
                style={pill}
              >
                Another robot
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
