'use client';

/**
 * Walking inside the motherships (docs/specs/drive-mothership.md). You are the yellow robot (or the detective, or Lantern); walk the
 * Rebel mothership's hangar, command room, sacred room and temple, or the pirates' ball room.
 * Stand by your ship on the round pod to choose it (each flies a little differently), then board:
 * it lifts, lines up and boosts out through the triangle gate into the Space battle.
 */

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import type { MothershipScene, MothershipStatus } from '@/components/mothership/scene';
import { STICK_REACH, stickOf } from '@/components/SpaceFlight';
import { CapePick, loadMainCape } from '@/components/space/CapePick';
import { CharacterPick, loadMainCharacter } from '@/components/space/CharacterPick';
import { NO_LAND, openPlace } from '@/components/space/first-picture';
import LaunchRush, { beginRush, endRush } from '@/components/space/LaunchRush';
import { ShipPaint } from '@/components/space/ShipPaint';
import { SpaceSound } from '@/components/space/sound';
import { crabCue } from '@/lib/art/crab-sound';
import { type MainCape, wearsCapes } from '@/lib/art/main-cape';
import type { MainCharacter } from '@/lib/art/main-character';
import { ROOM_NAMES, type Side } from '@/lib/art/mothership';
import { robotWithShip } from '@/lib/art/robot-ship';
import { EMBER_KINDS, type EmberKind, SHIP_TRAITS } from '@/lib/art/space';
import { GUNS } from '@/lib/art/space-crabs';
import { SPACE_CATEGORIES } from '@/lib/art/space-design';
import { DEFAULT_SHIP_LOOK, type ShipLook, shipLook } from '@/lib/art/space-paint';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';
import { useHold } from '@/lib/hooks/use-hold';
import { meetRobot } from '@/lib/my-robot';
import { loadSpaceDesign, saveSpaceDesign } from '@/lib/my-ship';

/** Where the triangle gate leads. */
const OUT_TO_SPACE = '/geometry-field/space?from=hangar';

// Dalí's throne room loads only when you step into it.
const ThroneRoom = dynamic(() => import('@/components/ThroneRoom'), { ssr: false });

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';

const START: MothershipStatus = {
  room: 'hangar',
  action: null,
  atPod: false,
  launching: false,
  events: [],
  armed: false,
  gun: 'ray',
  crabs: 0,
};

/** A ship's name as the Space menu says it. */
export function shipName(kind: EmberKind): string {
  const ships = SPACE_CATEGORIES.find((c) => c.id === 'ship')?.options ?? [];
  return ships.find((o) => o.id === kind)?.name ?? kind;
}

/** Keys held now, as a stick: W/S or up/down walk, A/D or left/right turn, Shift runs. */
export function padOf(keys: Set<string>) {
  const on = (...k: string[]) => k.some((x) => keys.has(x));
  return {
    x: (on('d', 'arrowright') ? 1 : 0) - (on('a', 'arrowleft') ? 1 : 0),
    y: (on('w', 'arrowup') ? 1 : 0) - (on('s', 'arrowdown') ? 1 : 0),
    run: on('shift'),
  };
}

/** The thumb stick as a walking pad: push up to walk, sideways to turn, all the way to run. */
export function walkOf(dx: number, dy: number) {
  const p = stickOf(dx, dy);
  return { x: p.turn + 0, y: p.climb + 0, run: Math.hypot(dx, dy) >= STICK_REACH * 0.95 };
}

/** How long a line stays up (ms): short calls go quickly, a briefing has time to be read. */
export const sayTime = (text: string) => Math.max(3000, text.length * 90);

/** No text selection, long-press menu or magnifier anywhere on a game screen. */
export const NO_SELECT = {
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
} as const;

export default function Mothership() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<MothershipScene | null>(null);
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;
  const [side, setSide] = useState<Side>('rebels');
  const [status, setStatus] = useState<MothershipStatus>(START);
  const [say, setSay] = useState('');
  const [kind, setKind] = useState<EmberKind>('manta');
  const [look, setLook] = useState<ShipLook>(DEFAULT_SHIP_LOOK);
  const [who, setWho] = useState<MainCharacter>('lantern');
  const [cape, setCape] = useState<MainCape>('none');
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  /** The light of the tunnel's end is filling the screen: next is space. */
  const [away, setAway] = useState(false);
  const [inRoom, setInRoom] = useState(false);
  const inRoomRef = useRef(false);
  const kindRef = useRef(kind);
  kindRef.current = kind;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const design = loadSpaceDesign();
    const saved = design.ship;
    const paint = shipLook(design);
    const start: EmberKind = saved === 'garage' ? 'manta' : saved;
    setReady(false);
    setKind(start);
    setLook(paint);
    setWho(loadMainCharacter());
    setCape(loadMainCape());
    // Back in the hangar, by any way: no launch is under way.
    endRush();
    setAway(false);
    let gone = false;
    let fit: (() => void) | null = null;
    const keys = new Set<string>();
    const sound = new SpaceSound();
    // Browsers only let sound start on a tap or a key.
    const wake = () => sound.start();
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if (inRoomRef.current && down) return;
      const k = e.key.toLowerCase();
      // Space fires while the gun is out; E or Enter act.
      if (k === ' ' && sceneRef.current && (!down || sceneRef.current.status().armed)) {
        sceneRef.current.fire = down;
        return;
      }
      if (down && k === 'g' && !e.repeat) {
        if (sceneRef.current?.status().armed) sceneRef.current.swapGun();
        return;
      }
      if (down && (k === 'e' || k === 'enter' || k === ' ')) {
        sceneRef.current?.act();
        return;
      }
      if (down && k === 'r') {
        if (!e.repeat) sceneRef.current?.roll();
        return;
      }
      if (down && (k === 'q' || k === 'f')) {
        if (sceneRef.current?.status().atPod) stepRef.current(k === 'q' ? -1 : 1);
        return;
      }
      if (down) keys.add(k);
      else keys.delete(k);
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const down = (e: KeyboardEvent) => onKey(e, true);
    const up = (e: KeyboardEvent) => onKey(e, false);
    // Leaving the window lets go of everything held.
    const still = () => {
      keys.clear();
      if (!sceneRef.current) return;
      sceneRef.current.fire = false;
      sceneRef.current.pad = padOf(keys);
    };
    // three.js is loaded only here, in the browser.
    // Your robot comes with it, from your account if it is newer there.
    Promise.all([import('@/components/mothership/scene'), meetRobot()])
      .then(async ([{ MothershipScene }]) => {
        const make = () =>
          new MothershipScene(canvas, {
            side,
            ship: start,
            look: paint,
            who: loadMainCharacter(),
            cape: loadMainCape(),
            autoplay: false,
          });
        const scene = await openPlace(NO_LAND, make, () => gone);
        if (!scene) return;
        setCape(loadMainCape());
        sceneRef.current = scene;
        scene.onStatus = (s) => {
          setStatus(s);
          for (const e of s.events) {
            if (e.type === 'say') setSay(e.text);
            if (e.type === 'room') setSay('');
            if (e.type === 'door') enterRef.current();
            if (e.type === 'launch') routerRef.current.prefetch(OUT_TO_SPACE);
            if (e.type === 'away') {
              beginRush();
              setAway(true);
            }
            if (e.type === 'launched') {
              saveSpaceDesign({ ...loadSpaceDesign(), ship: kindRef.current });
              routerRef.current.push(OUT_TO_SPACE);
            }
          }
        };
        scene.onCrabs = (events) => {
          const { pos, y, yaw } = scene.ship.you;
          for (const e of events) {
            const cue = crabCue(e, { pos: [pos[0], y, pos[1]], yaw });
            if (cue) sound.play(cue);
          }
        };
        fit = () => scene.resize(canvas.clientWidth, canvas.clientHeight);
        window.addEventListener('resize', fit);
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        window.addEventListener('blur', still);
        window.addEventListener('pointerdown', wake);
        window.addEventListener('keydown', wake);
        scene.start();
        setReady(true);
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
      if (fit) window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      sound.dispose();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [side]);

  /** Through Dalí's golden door: the ship stands still while you are away. */
  const enter = () => {
    const s = sceneRef.current;
    if (!s) return;
    s.pad = { x: 0, y: 0, run: false };
    s.fire = false;
    s.pause();
    inRoomRef.current = true;
    setInRoom(true);
  };
  const enterRef = useRef(enter);
  enterRef.current = enter;
  const leave = () => {
    inRoomRef.current = false;
    setInRoom(false);
    sceneRef.current?.resume();
  };

  // What is said fades once there was time to read it.
  useEffect(() => {
    if (!say) return;
    const id = setTimeout(() => setSay(''), sayTime(say));
    return () => clearTimeout(id);
  }, [say]);

  const step = (dir: number) => {
    const s = sceneRef.current;
    if (!s) return;
    const k = s.stepShip(dir);
    setKind(k);
  };
  /** Paints the ship on the pod, kept on this device like the ship menu's choice. */
  const paint = (next: ShipLook) => {
    setLook(next);
    saveSpaceDesign({ ...loadSpaceDesign(), ...next });
    sceneRef.current?.setLook(next);
  };
  const stepRef = useRef(step);
  stepRef.current = step;

  // The thumb stick, like flying: put a thumb down anywhere low on the left and roll it.
  const stickRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const stickDown = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current) return;
    stickRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const stickMove = (e: PointerEvent<HTMLDivElement>) => {
    const st = stickRef.current;
    if (!st || st.id !== e.pointerId) return;
    const p = walkOf(e.clientX - st.x, e.clientY - st.y);
    if (sceneRef.current) sceneRef.current.pad = p;
    setStick({ x: st.x, y: st.y, dx: p.x * STICK_REACH, dy: -p.y * STICK_REACH });
  };
  const stickUp = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current?.id !== e.pointerId) return;
    stickRef.current = null;
    setStick(null);
    if (sceneRef.current) sceneRef.current.pad = { x: 0, y: 0, run: false };
  };

  const fire = useHold((on) => {
    if (sceneRef.current) sceneRef.current.fire = on;
  });

  // By your ship you choose it or, with crabs about, you fight: never both sets of buttons.
  const choosing = status.atPod && !status.launching && status.crabs === 0;

  const pill = {
    border: `1px solid ${ink}0.35)`,
    background: 'rgba(28,20,14,0.6)',
    color: `${ink}0.92)`,
    fontFamily: serif,
    borderRadius: 999,
    padding: '8px 16px',
    fontSize: 14,
    cursor: 'pointer',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        // Over the site's bars and round button, like the Arena: the game takes the whole screen.
        zIndex: 1300,
        background: '#0b0907',
        fontFamily: serif,
        color: `${ink}0.92)`,
        touchAction: 'none',
        ...NO_SELECT,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <KeyMap game="ship" />
      <canvas
        ref={canvasRef}
        data-testid="mothership-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      {!failed && <AtomWait line="Boarding the mothership" done={ready} />}
      {failed && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      <LaunchRush on={away} />
      <header
        style={{
          position: 'absolute',
          top: 'calc(12px + env(safe-area-inset-top))',
          left: 16,
          right: 16,
          // A launch is a clean shot: nothing to press, nothing to read.
          visibility: status.launching ? 'hidden' : 'visible',
          display: 'grid',
          gap: 8,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 8,
          }}
        >
          {/* The names give way on a small phone, never the buttons beside them. */}
          <div style={{ display: 'grid', gap: 4, minWidth: 0 }}>
            <span
              style={{
                fontSize: 12,
                letterSpacing: 'clamp(0.1em, 2vw - 0.4em, 0.3em)',
                color: `${ink}0.6)`,
              }}
            >
              {side === 'rebels' ? 'REBEL MOTHERSHIP' : 'PIRATE MOTHERSHIP'}
            </span>
            <span data-testid="room" style={{ fontSize: 20 }}>
              {ROOM_NAMES[status.room]}
            </span>
            {status.crabs > 0 && (
              <span data-testid="crabs-left" style={{ fontSize: 14, color: '#f2ac3a' }}>
                {status.crabs === 1 ? '1 crab left' : `${status.crabs} crabs left`}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 'clamp(4px, 2vw - 4px, 8px)', flexShrink: 0 }}>
            {(['rebels', 'pirates'] as Side[]).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={side === s}
                onClick={() => setSide(s)}
                style={{
                  ...pill,
                  padding: '8px 12px',
                  borderColor: side === s ? 'rgba(255,140,60,0.8)' : pill.border,
                }}
              >
                {s === 'rebels' ? 'Rebels' : 'Pirates'}
              </button>
            ))}
            <Link href={ROAM_HREF} style={{ ...pill, padding: '8px 12px', textDecoration: 'none' }}>
              All places
            </Link>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifySelf: 'start' }}>
          <CharacterPick
            who={who}
            pill={pill}
            onChange={(next) => {
              setWho(next);
              sceneRef.current?.setWho(next);
            }}
          />
          {wearsCapes(who) && (
            <CapePick
              cape={cape}
              pill={pill}
              onChange={(next) => {
                setCape(next);
                sceneRef.current?.setCape(next);
              }}
            />
          )}
          <KeysButton style={pill} />
        </div>
        {say && (
          <p
            data-testid="say"
            style={{
              margin: 0,
              textAlign: 'center',
              fontSize: 16,
              lineHeight: 1.5,
              color: '#F5ECDC',
              textShadow: '0 1px 8px rgba(11,9,7,0.9)',
            }}
          >
            {say}
          </p>
        )}
      </header>
      {choosing && (
        <section
          data-testid="pod"
          aria-label="Choose your ship"
          style={{
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'max-content',
            // Above the thumb controls; between them, under the ship, on a phone held sideways.
            bottom: 'calc(clamp(16px, 100vh - 412px, 264px) + env(safe-area-inset-bottom))',
            // Over the walking stick's zone, so a tap on a button is never a step.
            zIndex: 1,
            display: 'grid',
            justifyItems: 'center',
            gap: 8,
            padding: '12px 16px',
            borderRadius: 16,
            background: 'rgba(11,9,7,0.6)',
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, pointerEvents: 'auto' }}>
            <button type="button" aria-label="Previous ship" {...tap(() => step(-1))} style={pill}>
              ←
            </button>
            <span
              data-testid="pod-ship"
              style={{ fontSize: 20, minWidth: 160, textAlign: 'center' }}
            >
              {shipName(kind)}
            </span>
            <button type="button" aria-label="Next ship" {...tap(() => step(1))} style={pill}>
              →
            </button>
          </div>
          <span data-testid="pod-power" style={{ fontSize: 14, color: `${ink}0.7)` }}>
            {SHIP_TRAITS[kind].power} · {EMBER_KINDS.indexOf(kind) + 1} of {EMBER_KINDS.length}
          </span>
          <div style={{ pointerEvents: 'auto' }}>
            <ShipPaint look={look} onChange={paint} robot={robotWithShip('hangar')} />
          </div>
        </section>
      )}
      <div
        data-testid="walk-stick"
        onPointerDown={stickDown}
        onPointerMove={stickMove}
        onPointerUp={stickUp}
        onPointerCancel={stickUp}
        style={{ position: 'absolute', left: 0, top: '45%', bottom: 0, width: '55%' }}
      />
      {stick ? (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            left: stick.x - STICK_REACH,
            top: stick.y - STICK_REACH,
            width: STICK_REACH * 2,
            height: STICK_REACH * 2,
            borderRadius: '50%',
            border: `1px solid ${ink}0.3)`,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: STICK_REACH - 20 + stick.dx,
              top: STICK_REACH - 20 + stick.dy,
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: `${ink}0.25)`,
            }}
          />
        </div>
      ) : (
        <div
          aria-hidden
          data-testid="stick-hint"
          style={{
            visibility: status.launching ? 'hidden' : 'visible',
            position: 'absolute',
            left: 32,
            bottom: 'calc(96px + env(safe-area-inset-bottom))',
            width: STICK_REACH * 2,
            height: STICK_REACH * 2,
            borderRadius: '50%',
            border: `1px solid ${ink}0.18)`,
            display: 'grid',
            placeItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: `${ink}0.14)` }} />
        </div>
      )}
      {!status.launching && <KeyLine game="ship" />}
      <nav
        aria-label="Controls"
        style={{
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: 'calc(72px + env(safe-area-inset-bottom))',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 16,
          // Only the action button takes touches; the rest stays free for the stick.
          pointerEvents: 'none',
        }}
      >
        {side === 'pirates' && status.room === 'ballroom' && !status.action && (
          <Link
            href="/geometry-field/blade?place=ball"
            style={{
              ...pill,
              padding: '12px 24px',
              fontSize: 16,
              textDecoration: 'none',
              pointerEvents: 'auto',
            }}
          >
            Draw your light blade
          </Link>
        )}
        {status.action && (
          <button
            type="button"
            data-testid="action"
            {...tap(() => sceneRef.current?.act())}
            style={{
              ...pill,
              border: '1px solid rgba(255,140,60,0.8)',
              background: 'rgba(120,48,20,0.6)',
              boxShadow: '0 0 16px rgba(255,110,40,0.35)',
              padding: '12px 24px',
              fontSize: 16,
              pointerEvents: 'auto',
            }}
          >
            {status.action}
          </button>
        )}
        {status.armed && !choosing && (
          <button
            type="button"
            data-testid="gun"
            aria-label={`Change gun, now ${GUNS[status.gun].name}`}
            {...tap(() => sceneRef.current?.swapGun())}
            style={{ ...pill, pointerEvents: 'auto' }}
          >
            {GUNS[status.gun].name}
          </button>
        )}
        {!choosing && !status.launching && (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
            <button
              type="button"
              data-testid="roll"
              {...tap(() => sceneRef.current?.roll())}
              style={{
                ...pill,
                width: 72,
                height: 72,
                borderRadius: '50%',
                padding: 0,
                fontSize: 16,
                pointerEvents: 'auto',
              }}
            >
              Roll
            </button>
            {status.armed && (
              <button
                type="button"
                data-testid="fire"
                {...fire}
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: '50%',
                  border: '1px solid rgba(242,172,58,0.9)',
                  background: 'rgba(120,48,20,0.55)',
                  boxShadow: '0 0 24px rgba(255,140,50,0.4)',
                  color: '#F5ECDC',
                  fontFamily: serif,
                  fontSize: 20,
                  cursor: 'pointer',
                  touchAction: 'none',
                  pointerEvents: 'auto',
                }}
              >
                Fire
              </button>
            )}
          </div>
        )}
      </nav>
      {inRoom && <ThroneRoom onLeave={leave} back="Back to the temple" />}
    </div>
  );
}
