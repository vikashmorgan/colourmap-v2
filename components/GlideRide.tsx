'use client';

/**
 * Flying over Mars on the golden megalodon, on the seahorse, or in your ship
 * (docs/specs/drive-free-roam.md). On the animals the left thumb steers and gives speed; on the right,
 * hold Climb to go up, and Dash. The ship flies by itself, as in the space game: the left thumb turns,
 * climbs and dives; on the right, hold Boost for as long as you like, and Fire.
 */

import Link from 'next/link';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton } from '@/components/keys/SoundButton';
import { useHintLine } from '@/components/keys/use-keys';
import { NO_SELECT, padOf, walkOf } from '@/components/Mothership';
import type { GlideScene, GlideStatus } from '@/components/ride/glide-scene';
import type { FlyerId } from '@/components/ride/gliders';
import { landOf } from '@/components/ride/land-of';
import type { ShipScene, ShipStatus } from '@/components/ride/ship-scene';
import type { RideWorld } from '@/components/ride/world';
import { loadSpaceDesign, STICK_REACH, storage } from '@/components/SpaceFlight';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { openPlace } from '@/components/space/first-picture';
import { SpaceSound } from '@/components/space/sound';
import { loadDesign, shipParts } from '@/lib/art/drive-design';
import { glideCue, shipCue, shipTone } from '@/lib/art/glide-sound';
import type { Begin } from '@/lib/art/lizard-land';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';
const SHADE = '0 1px 8px rgba(11,9,7,0.9)';
/** The button you hold most. */
const BIG = {
  border: '1px solid rgba(242,172,58,0.9)',
  background: 'rgba(120,48,20,0.55)',
  fontSize: 20,
} as const;
const START: GlideStatus = { speed: 0, ready: true, dashing: false };
const START_SHIP: ShipStatus = { speed: 0, height: 0, boosting: false };
const WAIT: Record<FlyerId, string> = {
  megalodon: 'Waking the megalodon',
  seahorse: 'Calling the seahorse',
  ship: 'Warming up your ship',
};

export default function GlideRide({ on, begin }: { on: FlyerId; begin: Begin }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<GlideScene | ShipScene | null>(null);
  const ship = on === 'ship';
  const [glide, setGlide] = useState<GlideStatus>(START);
  const [flight, setFlight] = useState<ShipStatus>(START_SHIP);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const keys = new Set<string>();
    const sound = new SpaceSound();
    // Browsers only let sound start on a tap or a key.
    const wake = () => sound.start();
    const steer = () => {
      const s = sceneRef.current;
      if (!s) return;
      const { x, y } = padOf(keys);
      if ('dash' in s) s.pad = { x, y, climb: keys.has(' ') };
      else s.pad = { x, y, fire: keys.has(' '), boost: keys.has('shift') };
    };
    const down = (e: KeyboardEvent) => {
      const s = sceneRef.current;
      const k = e.key.toLowerCase();
      if (!s) return;
      if (!e.repeat && k === 'shift' && 'dash' in s) s.dash();
      keys.add(k);
      steer();
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
      steer();
    };
    // Leaving the window lets go of everything held.
    const still = () => {
      keys.clear();
      steer();
    };
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    // three.js is loaded only here, in the browser.
    const open = async () => {
      const [land] = await Promise.all([landOf(true), meetRobot()]);
      const kit = {
        who: loadMainCharacter(),
        cape: loadMainCape(),
        design: loadSpaceDesign(),
        parts: shipParts(loadDesign(storage(), [])),
        begin,
        autoplay: false,
      };
      if (on === 'ship') {
        const { ShipScene } = await import('@/components/ride/ship-scene');
        const make = (world: RideWorld) => new ShipScene(canvas, { ...kit, on, world });
        const scene = await openPlace(land, make, () => gone);
        if (!scene) return null;
        scene.onStatus = setFlight;
        scene.onEvents = (events) => {
          for (const e of events) {
            const cue = shipCue(e);
            if (cue) sound.play(cue);
          }
        };
        scene.onRun = (s) => sound.engine(shipTone(s));
        return scene;
      }
      const { GlideScene } = await import('@/components/ride/glide-scene');
      const make = (world: RideWorld) => new GlideScene(canvas, { ...kit, on, world });
      const scene = await openPlace(land, make, () => gone);
      if (!scene) return null;
      scene.onStatus = setGlide;
      scene.onEvents = (events) => {
        for (const e of events) sound.play(glideCue(e));
      };
      return scene;
    };
    open()
      .then((scene) => {
        if (!scene) return;
        sceneRef.current = scene;
        scene.start();
        setReady(true);
      })
      .catch(() => {
        if (!gone) setFailed(true);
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
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [on, begin]);

  const [touch, setTouch] = useState(true);
  const keyLine = useHintLine(ship ? 'roamShip' : 'glide');
  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  }, []);
  const hold = (what: 'climb' | 'boost' | 'fire') => {
    const press = (held: boolean) => {
      if (sceneRef.current) Object.assign(sceneRef.current.pad, { [what]: held });
    };
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        press(true);
      },
      onPointerUp: () => press(false),
      onPointerCancel: () => press(false),
      onLostPointerCapture: () => press(false),
    };
  };

  // The thumb stick: put a thumb down anywhere low on the left and roll it.
  const stickRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const push = (x: number, y: number) => {
    if (sceneRef.current) Object.assign(sceneRef.current.pad, { x, y });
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
    const p = walkOf(e.clientX - st.x, e.clientY - st.y);
    push(p.x, p.y);
    setStick({ x: st.x, y: st.y, dx: p.x * STICK_REACH, dy: -p.y * STICK_REACH });
  };
  const stickUp = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current?.id !== e.pointerId) return;
    stickRef.current = null;
    setStick(null);
    push(0, 0);
  };

  const pill = {
    border: `1px solid ${ink}0.35)`,
    background: 'rgba(28,20,14,0.6)',
    color: `${ink}0.92)`,
    fontFamily: serif,
    borderRadius: 999,
    padding: '8px 16px',
    fontSize: 14,
    cursor: 'pointer',
    pointerEvents: 'auto',
    touchAction: 'none',
  } as const;
  const round = (size: number) =>
    ({
      ...pill,
      width: size,
      height: size,
      borderRadius: '50%',
      padding: 0,
      color: '#F5ECDC',
    }) as const;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        // Over the site's bars and round button: the game takes the whole screen.
        zIndex: 1300,
        background: '#3b271b',
        fontFamily: serif,
        color: `${ink}0.92)`,
        touchAction: 'none',
        ...NO_SELECT,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <KeyMap game={ship ? 'roamShip' : 'glide'} />
      <canvas
        ref={canvasRef}
        data-testid="glide-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      {failed ? (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      ) : (
        <AtomWait line={WAIT[on]} done={ready} />
      )}
      <header
        style={{
          position: 'absolute',
          top: 'calc(12px + env(safe-area-inset-top))',
          left: 16,
          right: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 8,
        }}
      >
        <span
          data-testid="speed"
          style={{
            fontSize: 14,
            textShadow: SHADE,
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
          }}
        >
          <strong style={{ fontSize: 24, fontWeight: 400 }}>
            {ship ? flight.speed : glide.speed}
          </strong>{' '}
          km/h
          {ship && (
            <span data-testid="height" style={{ marginLeft: 16 }}>
              {flight.height} m up
            </span>
          )}
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
          <KeysButton style={pill} />
          <SoundButton style={pill} />
          <Link href={ROAM_HREF} style={{ ...pill, textDecoration: 'none', whiteSpace: 'nowrap' }}>
            Change ride
          </Link>
        </div>
      </header>
      <div
        data-testid="glide-stick"
        onPointerDown={stickDown}
        onPointerMove={stickMove}
        onPointerUp={stickUp}
        onPointerCancel={stickUp}
        style={{ position: 'absolute', left: 0, top: '40%', bottom: 0, width: '50%' }}
      />
      {(touch || stick) && (
        <div
          aria-hidden
          data-testid={stick ? 'stick' : 'stick-hint'}
          style={{
            position: 'absolute',
            ...(stick
              ? { left: stick.x - STICK_REACH, top: stick.y - STICK_REACH }
              : { left: 32, bottom: 'calc(48px + env(safe-area-inset-bottom))' }),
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
              left: STICK_REACH - 20 + (stick?.dx ?? 0),
              top: STICK_REACH - 20 + (stick?.dy ?? 0),
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: `${ink}0.25)`,
            }}
          />
        </div>
      )}
      {!touch && (
        <p
          data-testid="keys"
          style={{
            position: 'absolute',
            left: 16,
            bottom: 16,
            maxWidth: 'min(48vw, 480px)',
            margin: 0,
            fontSize: 14,
            lineHeight: 1.5,
            color: '#F5ECDC',
            textShadow: SHADE,
            pointerEvents: 'none',
          }}
        >
          {keyLine}
        </p>
      )}
      <nav
        aria-label="Controls"
        // A clicked button would keep the focus, and Space, the climb or the guns, would press it again.
        onClickCapture={() => {
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        }}
        style={{
          position: 'absolute',
          right: 16,
          bottom: 'calc(40px + env(safe-area-inset-bottom))',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 16,
          pointerEvents: 'none',
        }}
      >
        {ship ? (
          <>
            <button
              type="button"
              data-testid="fire"
              {...hold('fire')}
              style={{
                ...round(80),
                border: '1px solid rgba(224,68,42,0.7)',
                background: 'rgba(90,30,16,0.55)',
                fontSize: 16,
              }}
            >
              Fire
            </button>
            <button
              type="button"
              data-testid="boost"
              {...hold('boost')}
              style={{
                ...round(104),
                ...BIG,
                ...(flight.boosting ? { background: '#f2ac3a', color: '#5C3018' } : {}),
              }}
            >
              Boost
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              data-testid="dash"
              disabled={!glide.ready}
              {...tap(() => {
                const s = sceneRef.current;
                if (s && 'dash' in s) s.dash();
              })}
              style={{
                ...round(72),
                fontSize: 16,
                ...(glide.dashing
                  ? { background: '#f2ac3a', color: '#5C3018' }
                  : !glide.ready && { opacity: 0.5 }),
              }}
            >
              Dash
            </button>
            <button
              type="button"
              data-testid="climb"
              {...hold('climb')}
              style={{ ...round(96), ...BIG }}
            >
              Climb
            </button>
          </>
        )}
      </nav>
    </div>
  );
}
