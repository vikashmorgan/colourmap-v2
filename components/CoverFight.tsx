'use client';

/**
 * Shooting your way up to the radio tower (docs/specs/drive-tower-cover.md): the screen over it. The
 * left thumb walks and runs, the right one aims; tap Fire to shoot, hold it for a big ray. Crouch brings you down, behind a
 * stone if there is one; Punch shows itself up close; Freeze stops time to choose where shots go.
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
import { Cross, useAim } from '@/components/combat/Aim';
import LongSecond from '@/components/cover/LongSecond';
import type { CoverOpts, CoverScene, CoverStatus } from '@/components/cover/scene';
import { CoverAudio } from '@/components/cover/sound';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton } from '@/components/keys/SoundButton';
import { NO_SELECT, padOf } from '@/components/Mothership';
import { STICK_REACH, stickOf } from '@/components/SpaceFlight';
import { painted } from '@/components/space/first-picture';
import { inTurns } from '@/components/space/slices';
import { Said } from '@/components/story/hud';
import { useNarrator } from '@/components/story/narrator';
import { TowerMusic } from '@/components/tower/music';
import { GUNS } from '@/lib/art/combat';
import { COVER_STAGES, LONG_SECOND, type Part } from '@/lib/art/cover-fight';
import { coverCue } from '@/lib/art/cover-sound';
import { FIGHTS_HREF } from '@/lib/art/fights';
import { type Line, lineAt } from '@/lib/art/story';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const CREAM = '#F5ECDC';
const type = 'var(--font-cowboy), "Courier New", monospace';
const serif = 'var(--font-serif), Georgia, serif';

const START: CoverStatus = {
  life: 1,
  shots: 1,
  filling: false,
  charge: 1,
  canFreeze: false,
  hidden: false,
  behind: false,
  low: false,
  full: false,
  slides: false,
  cover: false,
  close: false,
  laser: false,
  chest: 'shut',
  second: null,
  over: 'none',
  tower: 'theirs',
};

/** Whether the screen would look any different. */
export function sameLook(a: CoverStatus, b: CoverStatus): boolean {
  const r = (s: CoverStatus) =>
    JSON.stringify(s, (_, v) => (typeof v === 'number' ? Math.round(v * 500) / 500 : v));
  return r(a) === r(b);
}

/** What the few words at the foot of the screen say, the first time each thing matters. */
export function hintOf(s: CoverStatus, on: boolean): string {
  if (s.over !== 'none' || s.second || s.tower === 'wakes') return '';
  if (s.tower === 'yours') return 'Go round the tower to its stair';
  if (s.tower === 'top') return 'Walk out to the end';
  if (s.chest === 'opens') return '';
  if (s.chest === 'hums') return 'Something hums in the iron chest';
  if (!on) return '';
  if (s.hidden)
    return s.charge >= 1
      ? 'Tap Fire, or hold it for a big ray, or freeze time when one shows itself'
      : 'Fire to come out and shoot';
  return s.cover && !s.low ? 'Hide puts you behind this stone' : '';
}
/** The one button for down and up again. */
export const crouchWord = (s: Pick<CoverStatus, 'low' | 'cover' | 'slides'>) =>
  s.low ? 'Stand' : s.cover ? 'Hide' : s.slides ? 'Slide' : 'Crouch';

/** For a story that mounts it; alone it begins where the address says. */
export interface CoverMount {
  /** Who goes up. */
  who?: CoverOpts['who'];
  /** The stretch it begins with; one past the last is the way up the tower itself. */
  stage?: number;
  /** A stretch is won: the next one's number, to keep. */
  onStage?: (stage: number) => void;
  /** Leave, in place of the way back to the fights. */
  onLeave?: () => void;
  /** What is said while the dish plays what it caught; without it you go on straight from the view. */
  heard?: Line[];
  /** You go on from the view at the top. */
  onDone?: () => void;
}

export default function CoverFight({
  who,
  stage: begin,
  heard,
  onStage,
  onLeave,
  onDone,
}: CoverMount) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<CoverScene | null>(null);
  const [status, setStatus] = useState<CoverStatus>(START);
  const [size, setSize] = useState({ w: 1, h: 1 });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [title, setTitle] = useState('');
  const [awake, setAwake] = useState(false);
  const [struck, setStruck] = useState(0);
  /** The furthest stretch kept: running past somebody and beating him later keeps it once. */
  const kept = useRef(0);
  const keys = useRef(new Set<string>());
  const walkPad = useRef({ x: 0, y: 0 });
  /** As it was mounted: a step kept on the way does not begin it again. */
  const first = useRef({ who, begin, dish: heard !== undefined });
  const musicRef = useRef<TowerMusic | null>(null);
  /** Seconds since the dish began to play, or null before that. */
  const [listened, setListened] = useState<number | null>(null);
  const won = useRef(onStage);
  won.current = onStage;

  const fire = useCallback((on: boolean) => {
    if (sceneRef.current) sceneRef.current.pad = { ...sceneRef.current.pad, fire: on };
  }, []);
  const steer = useCallback((x: number, y: number) => {
    walkPad.current = { x, y };
    if (sceneRef.current) sceneRef.current.pad = { ...sceneRef.current.pad, x, y };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    let scene: CoverScene | null = null;
    let shown = START;
    const held = keys.current;
    const audio = new CoverAudio();
    const music = new TowerMusic(undefined, first.current.dish);
    musicRef.current = music;
    const wake = () => {
      audio.start();
      music.start();
    };
    const phone = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const keep = (stage: number) => {
      if (stage <= kept.current) return;
      kept.current = stage;
      won.current?.(stage);
    };
    const measure = () => {
      setSize({ w: canvas.clientWidth, h: canvas.clientHeight });
      scene?.resize(canvas.clientWidth, canvas.clientHeight);
    };
    measure();
    const onKey = (e: KeyboardEvent, down: boolean) => {
      const k = e.key.toLowerCase();
      const s = sceneRef.current;
      if (!s) return;
      if (s.status().second) {
        if (!down) {
          // Let go while time stands still, a key must not walk on by itself afterwards.
          held.delete(k);
          const { x, y } = padOf(held);
          steer(x, y);
        }
        if (!down || e.repeat) return;
        if (k === 'escape' || k === 'backspace') s.back();
        else if (k === 'enter' || k === ' ') s.go();
        else if (k === 'arrowright' || k === 'd') s.other(1);
        else if (k === 'arrowleft' || k === 'a') s.other(-1);
        else if ('1234'.includes(k)) s.choose((['head', 'heart', 'arm', 'legs'] as Part[])[+k - 1]);
        else return;
        e.preventDefault();
        return;
      }
      if (k === ' ' || k === 'f') {
        fire(down);
        e.preventDefault();
      } else if (k === 'c' || k === 'e') {
        if (!down || e.repeat) return;
        if (k === 'c') s.crouch();
        else s.punch();
      } else if ((k === 'q' || k === 'v') && down && !e.repeat) s.freeze();
      else {
        if (down) held.add(k);
        else held.delete(k);
        const { x, y } = padOf(held);
        steer(x, y);
      }
    };
    const down = (e: KeyboardEvent) => onKey(e, true);
    const up = (e: KeyboardEvent) => onKey(e, false);
    const still = () => {
      held.clear();
      steer(0, 0);
      fire(false);
    };
    // three.js is loaded only here, in the browser.
    // The robot you built may be newer in your account than on this device.
    Promise.all([
      import('@/components/cover/scene'),
      first.current.who === 'yellow' ? meetRobot() : null,
    ])
      .then(async ([{ CoverScene, coverLand }]) => {
        await painted();
        const land = await inTurns(coverLand, () => gone);
        if (!land) return;
        const from = Number(new URLSearchParams(window.location.search).get('stage') ?? 0);
        const { begin } = first.current;
        const stage =
          begin ??
          (Number.isInteger(from) ? Math.max(0, Math.min(COVER_STAGES.length - 1, from)) : 0);
        kept.current = stage;
        scene = new CoverScene(canvas, { stage, light: phone, who: first.current.who, land });
        sceneRef.current = scene;
        scene.onStatus = (s) => {
          audio.still(s.second?.mode === 'choose');
          music.follow({
            fighting: scene?.fight.on ?? false,
            won: s.tower !== 'theirs',
            out: s.over === 'won',
          });
          if (sameLook(s, shown)) return;
          // Time stands still: nothing is held any more.
          if (s.second && !shown.second && scene) scene.pad = { x: 0, y: 0, fire: false };
          shown = s;
          setStatus(s);
        };
        scene.onEvents = (events) => {
          for (const e of events) {
            const cue = scene && coverCue(e, scene.fight);
            if (cue) audio.play(cue);
            if (e.type === 'stage') {
              setTitle(e.name);
              setAwake(true);
            }
            if (e.type === 'clear') {
              if (scene && scene.fight.yours >= 0) setTitle('The tower is yours');
              setAwake(false);
              if (scene) keep(scene.fight.stage + 1);
            }
            if (e.type === 'reach') {
              setAwake(false);
              keep(e.stage);
            }
            if (e.type === 'armed') setTitle('The ray gun');
            if (e.type === 'hurt') setStruck((n) => n + 1);
          }
        };
        return scene.ready.then(() => {
          if (!gone) setReady(true);
        });
      })
      .catch((err) => {
        console.error('The way up to the tower could not start', err);
        setFailed(true);
      });
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    window.addEventListener('resize', measure);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    return () => {
      gone = true;
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      audio.dispose();
      music.dispose();
      window.removeEventListener('resize', measure);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [fire, steer]);

  useEffect(() => {
    if (!title) return;
    const id = setTimeout(() => setTitle(''), 2600);
    return () => clearTimeout(id);
  }, [title]);

  const narrator = useNarrator();
  useEffect(() => narrator?.whileSpeaking((on) => musicRef.current?.duck(on)), [narrator]);
  const listening = listened !== null;
  useEffect(() => {
    if (!listening) return;
    const from = performance.now();
    const id = setInterval(() => setListened((performance.now() - from) / 1000), 200);
    return () => clearInterval(id);
  }, [listening]);
  const goOn = () => {
    if (!onDone) sceneRef.current?.again();
    else if (heard && !listening) {
      musicRef.current?.listen();
      setListened(0);
    } else onDone();
  };
  const said = listening ? lineAt(heard, listened) : null;

  /* ── Thumbs ─────────────────────────────────────────────── */

  const stickRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const stickHand = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (stickRef.current) return;
      stickRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const st = stickRef.current;
      if (st?.id !== e.pointerId) return;
      const p = stickOf(e.clientX - st.x, e.clientY - st.y);
      steer(p.turn, p.climb);
      setStick({ x: st.x, y: st.y, dx: p.turn * STICK_REACH, dy: -p.climb * STICK_REACH });
    },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => stickUp(e),
    onPointerCancel: (e: PointerEvent<HTMLDivElement>) => stickUp(e),
  };
  const stickUp = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current?.id !== e.pointerId) return;
    stickRef.current = null;
    setStick(null);
    steer(0, 0);
  };

  const aimHand = useAim((yaw, pitch) => sceneRef.current?.turn(yaw, pitch), fire);

  const { second } = status;
  const playing = ready && !second && status.over === 'none';
  const opens = status.chest === 'opens';
  const armed = playing && status.tower === 'theirs' && !opens;
  const view = status.over === 'won';
  const full = Math.floor(status.charge * LONG_SECOND.shots + 1e-6);
  const round = (wide: number, lit: boolean): CSSProperties => ({
    position: 'absolute',
    width: wide,
    height: wide,
    borderRadius: '50%',
    border: `1px solid ${lit ? 'rgba(255,214,140,1)' : 'rgba(224,179,92,0.6)'}`,
    background: lit ? 'rgba(150,78,24,0.78)' : 'rgba(34,18,10,0.66)',
    color: CREAM,
    fontFamily: type,
    fontSize: 16,
    fontWeight: 700,
    touchAction: 'none',
    cursor: 'pointer',
  });
  const hint = hintOf(status, awake);
  const leave: CSSProperties = {
    pointerEvents: 'auto',
    border: '1px solid rgba(245,236,220,0.35)',
    background: 'rgba(34,18,10,0.66)',
    color: CREAM,
    borderRadius: 999,
    padding: '8px 16px',
    fontFamily: type,
    fontSize: 16,
    textDecoration: 'none',
    cursor: 'pointer',
  };

  const fullGun = GUNS.pistol.holds;
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: '#1c100a',
        color: CREAM,
        fontFamily: serif,
        overflow: 'hidden',
        touchAction: 'none',
        ...NO_SELECT,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        data-testid="cover-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      <KeyMap game="cover" />
      {failed && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line="Up the mountain" done={ready} />}
      {struck > 0 && (
        // Struck: the edges go red for a moment.
        <div
          key={struck}
          aria-hidden
          className="cover-struck"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        />
      )}
      <style>{`@keyframes cover-struck { from { opacity: 1 } to { opacity: 0 } }
        .cover-struck { background: radial-gradient(ellipse at center, rgba(150,30,10,0) 45%, rgba(170,34,12,0.65)); animation: cover-struck 700ms ease-out forwards; }
        @keyframes cover-view { from { opacity: 0; visibility: hidden } to { opacity: 1; visibility: visible } }
        .cover-view { position: absolute; left: 0; right: 0; bottom: calc(32px + env(safe-area-inset-bottom)); display: grid; justify-items: center; gap: 16px; text-shadow: 0 1px 8px rgba(28,14,8,0.9); animation: cover-view 1500ms ease-out 8s both; }`}</style>
      {(playing || view) && (
        <>
          <div
            {...stickHand}
            style={{ position: 'absolute', inset: '0 55% 0 0', touchAction: 'none' }}
          />
          <div
            {...aimHand(false)}
            data-testid="aim"
            style={{ position: 'absolute', inset: '0 0 0 45%', touchAction: 'none' }}
          />
          {stick && (
            <div
              aria-hidden
              style={{
                position: 'absolute',
                left: stick.x - STICK_REACH,
                top: stick.y - STICK_REACH,
                width: STICK_REACH * 2,
                height: STICK_REACH * 2,
                borderRadius: '50%',
                border: '1px solid rgba(245,236,220,0.35)',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: STICK_REACH - 24 + stick.dx,
                  top: STICK_REACH - 24 + stick.dy,
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: 'rgba(224,179,92,0.5)',
                }}
              />
            </div>
          )}
        </>
      )}
      {armed && (
        <>
          <Cross wide={status.hidden} full={status.full} />
          <button
            type="button"
            {...aimHand(true)}
            style={{
              ...round(104, false),
              right: 24,
              bottom: 'calc(48px + env(safe-area-inset-bottom))',
              fontSize: 20,
            }}
          >
            {status.filling ? 'Loading' : 'Fire'}
          </button>
          <button
            type="button"
            {...tap(() => sceneRef.current?.crouch())}
            style={{
              ...round(80, status.low),
              right: 144,
              bottom: 'calc(40px + env(safe-area-inset-bottom))',
            }}
          >
            {crouchWord(status)}
          </button>
          {status.close && (
            <button
              type="button"
              {...tap(() => sceneRef.current?.punch())}
              style={{
                ...round(88, true),
                right: 24,
                bottom: 'calc(168px + env(safe-area-inset-bottom))',
              }}
            >
              Punch
            </button>
          )}
          <button
            type="button"
            disabled={!status.canFreeze}
            {...tap(() => status.canFreeze && sceneRef.current?.freeze())}
            style={{
              ...round(80, status.canFreeze),
              right: 128,
              bottom: 'calc(144px + env(safe-area-inset-bottom))',
              opacity: status.canFreeze ? 1 : 0.7,
            }}
          >
            Freeze
            <span
              aria-hidden
              style={{ display: 'flex', gap: 4, justifyContent: 'center', marginTop: 4 }}
            >
              {Array.from({ length: LONG_SECOND.shots }, (_, i) => (
                <span
                  key={`ready-${i + 1}`}
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    border: '1px solid #E0B35C',
                    background: i < full ? '#E0B35C' : 'transparent',
                  }}
                />
              ))}
            </span>
          </button>
        </>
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
          pointerEvents: 'none',
          zIndex: 4,
        }}
      >
        <div style={{ visibility: armed ? 'visible' : 'hidden', width: 'min(40vw, 208px)' }}>
          <div style={{ height: 6, borderRadius: 4, background: 'rgba(28,14,8,0.7)' }}>
            <meter
              aria-label="Your life"
              min={0}
              max={1}
              value={status.life}
              style={{ position: 'absolute', opacity: 0, width: 1 }}
            />
            <div
              style={{
                width: `${status.life * 100}%`,
                height: 6,
                borderRadius: 4,
                background: status.life < 0.35 ? '#D8583A' : '#E0B35C',
              }}
            />
          </div>
          {status.laser ? (
            // The ray gun's glass, as full of light as it still is.
            <div
              role="img"
              aria-label={`Ray gun ${Math.round(status.shots * 100)} percent`}
              style={{
                marginTop: 12,
                height: 12,
                padding: 2,
                borderRadius: 999,
                border: '1px solid rgba(245,236,220,0.7)',
                background: 'rgba(28,14,8,0.6)',
              }}
            >
              <div
                style={{
                  width: `${status.shots * 100}%`,
                  height: '100%',
                  borderRadius: 999,
                  background: '#F2AC3A',
                }}
              />
            </div>
          ) : (
            // Seven shots, as many as the rings of the old clocks.
            <div
              role="img"
              aria-label={`${Math.round(status.shots * fullGun)} shots`}
              style={{ display: 'flex', gap: 8, marginTop: 12 }}
            >
              {Array.from({ length: fullGun }, (_, i) => (
                <span
                  key={`round-${i + 1}`}
                  style={{
                    width: 6,
                    height: 16,
                    borderRadius: 3,
                    border: '1px solid rgba(245,236,220,0.7)',
                    background:
                      i < Math.round(status.shots * fullGun) ? CREAM : 'rgba(28,14,8,0.6)',
                  }}
                />
              ))}
            </div>
          )}
        </div>
        {!second && (
          <div style={{ display: 'flex', gap: 8 }}>
            <KeysButton style={leave} />
            <SoundButton style={leave} />
            {onLeave ? (
              <button type="button" onClick={onLeave} style={leave}>
                Leave
              </button>
            ) : (
              <Link href={FIGHTS_HREF} style={leave}>
                Leave
              </Link>
            )}
          </div>
        )}
      </header>
      {view && (
        // The view is the prize: one word and one button, low down, once it has had its time.
        <div className="cover-view">
          {said && <Said text={said.text} film />}
          {!listening && (
            <p style={{ margin: 0, fontFamily: 'var(--font-handwritten), cursive', fontSize: 40 }}>
              All of Mars
            </p>
          )}
          <button
            type="button"
            style={{
              minHeight: 48,
              padding: '8px 24px',
              borderRadius: 999,
              border: '1px solid rgba(245,236,220,0.5)',
              background: 'rgba(34,18,10,0.66)',
              color: CREAM,
              fontFamily: type,
              fontSize: 16,
              cursor: 'pointer',
            }}
            onClick={goOn}
          >
            {onDone ? 'Go on' : 'Fight for it again'}
          </button>
        </div>
      )}
      {armed && <KeyLine game="cover" />}
      {title && !second && (
        <p
          data-testid="stage"
          style={{
            position: 'absolute',
            top: '18%',
            width: '100%',
            margin: 0,
            textAlign: 'center',
            fontFamily: 'var(--font-handwritten), cursive',
            fontSize: 40,
            pointerEvents: 'none',
            textShadow: '0 1px 8px rgba(28,14,8,0.9)',
          }}
        >
          {title}
        </p>
      )}
      {playing && hint && !title && (
        <p
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            top: '22%',
            margin: 0,
            textAlign: 'center',
            fontFamily: type,
            fontSize: 16,
            pointerEvents: 'none',
            textShadow: '0 1px 6px rgba(28,14,8,0.95)',
          }}
        >
          {hint}
        </p>
      )}
      {second && (
        <LongSecond
          second={second}
          size={size}
          onPick={(p) => sceneRef.current?.choose(p)}
          onOther={(way) => sceneRef.current?.other(way)}
          onBack={() => sceneRef.current?.back()}
          onGo={() => sceneRef.current?.go()}
        />
      )}
      {status.over === 'lost' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeContent: 'center',
            justifyItems: 'center',
            gap: 24,
            background: 'rgba(28,14,8,0.45)',
          }}
        >
          <p style={{ margin: 0, fontSize: 32 }}>They switched you off.</p>
          <button
            type="button"
            style={{
              minHeight: 48,
              padding: '8px 24px',
              borderRadius: 999,
              border: 0,
              background: '#E0B35C',
              color: '#3A1C0E',
              fontFamily: type,
              fontWeight: 700,
              fontSize: 16,
              cursor: 'pointer',
            }}
            onClick={() => sceneRef.current?.again()}
          >
            Again from here
          </button>
        </div>
      )}
    </div>
  );
}
