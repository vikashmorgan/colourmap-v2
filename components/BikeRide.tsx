'use client';

/**
 * Riding the hover bike over the dunes of Mars (docs/specs/drive-bike.md). Left thumb steers and
 * gives gas; on the right the boost and a leap. Along the top, your speed and the way to a town.
 */

import Link from 'next/link';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton } from '@/components/keys/SoundButton';
import { useHintLine } from '@/components/keys/use-keys';
import { NO_SELECT, padOf, walkOf } from '@/components/Mothership';
import BikeGarage from '@/components/ride/BikeGarage';
import type { BikeScene, BikeStatus } from '@/components/ride/bike-scene';
import { landOf } from '@/components/ride/land-of';
import RidePick from '@/components/ride/RidePick';
import type { RideWorld } from '@/components/ride/world';
import { STICK_REACH } from '@/components/SpaceFlight';
import { openPlace } from '@/components/space/first-picture';
import { SpaceSound } from '@/components/space/sound';
import { landingLine } from '@/lib/art/bike-ride';
import { bikeCue, bikeTone } from '@/lib/art/bike-sound';
import { type BikeId, bikeOf, loadBike } from '@/lib/art/bikes';
import type { Begin } from '@/lib/art/lizard-land';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { standStill } from '@/lib/art/stand-still';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';
const SHADE = '0 1px 8px rgba(11,9,7,0.9)';
/** 340 m, or 1.2 km. */
const far = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);
const START: BikeStatus = {
  speed: 0,
  burning: false,
  ready: true,
  way: { name: '', far: 0, turn: 0 },
  door: null,
};

/** `roam`: over all of Mars, from the spot you chose (docs/specs/drive-free-roam.md). */
export default function BikeRide({ roam }: { roam?: { begin: Begin } }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<BikeScene | null>(null);
  const [status, setStatus] = useState<BikeStatus>(START);
  /** What it says of your last landing, for a moment. */
  const [feat, setFeat] = useState<string | null>(null);
  useEffect(() => {
    if (!feat) return;
    const done = setTimeout(() => setFeat(null), 2200);
    return () => clearTimeout(done);
  }, [feat]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // You begin in the garage, with the one you rode last; the dunes are made when you first ride out.
  const [bike, setBike] = useState<BikeId | null>(null);
  const [choosing, setChoosing] = useState(true);
  const [out, setOut] = useState(false);
  useEffect(() => setBike(loadBike()), []);
  // The ride stands still while you are in the garage.
  useEffect(() => {
    standStill(choosing);
    return () => standStill(false);
  }, [choosing]);
  const ride = (id: BikeId) => {
    setChoosing(false);
    setOut(true);
    setBike(id);
    sceneRef.current?.mount(id);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !out) return;
    let gone = false;
    const keys = new Set<string>();
    const sound = new SpaceSound();
    // Browsers only let sound start on a tap or a key.
    const wake = () => sound.start();
    const steer = () => {
      const s = sceneRef.current;
      if (!s) return;
      const { x, y } = padOf(keys);
      s.pad = { x, y };
    };
    const down = (e: KeyboardEvent) => {
      const s = sceneRef.current;
      const k = e.key.toLowerCase();
      if (!s) return;
      if (!e.repeat) {
        if (k === ' ') s.leap();
        if (k === 'shift') s.fire();
      }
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
    Promise.all([import('@/components/ride/bike-scene'), landOf(!!roam), meetRobot()])
      .then(async ([{ BikeScene }, land]) => {
        const make = (world: RideWorld) =>
          new BikeScene(canvas, { bike: loadBike(), world, begin: roam?.begin, autoplay: false });
        const scene = await openPlace(land, make, () => gone);
        if (!scene) return;
        sceneRef.current = scene;
        scene.onStatus = setStatus;
        scene.onEvents = (events) => {
          for (const e of events) {
            sound.play(bikeCue(e));
            if (e.type === 'landing') setFeat(landingLine(e));
          }
        };
        scene.onRun = (b, gas) => sound.engine(bikeTone(b, gas));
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
  }, [out, roam]);

  const [touch, setTouch] = useState(true);
  const keyLine = useHintLine('bike');
  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  }, []);

  // The thumb stick: put a thumb down anywhere low on the left and roll it.
  const stickRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const push = (x: number, y: number) => {
    if (sceneRef.current) sceneRef.current.pad = { x, y };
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
      {!choosing && <KeyMap game="bike" />}
      <canvas
        ref={canvasRef}
        data-testid="bike-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      {out &&
        (failed ? (
          <p
            role="alert"
            style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
          >
            This needs WebGL, which this browser has turned off.
          </p>
        ) : (
          <AtomWait line="Warming up the jets" done={ready} />
        ))}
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
        <div style={{ display: 'grid', gap: 8 }}>
          <span style={{ fontSize: 12, letterSpacing: '0.3em', color: `${ink}0.7)` }}>
            {bike && bikeOf(bike).name.toUpperCase()}
          </span>
          {roam ? (
            <button
              type="button"
              onClick={() => setChoosing(true)}
              style={{ ...pill, justifySelf: 'start' }}
            >
              Change bike
            </button>
          ) : (
            <RidePick on="bike" change={{ label: 'Change bike', open: () => setChoosing(true) }} />
          )}
          <span
            data-testid="speed"
            style={{ fontSize: 14, textShadow: SHADE, fontVariantNumeric: 'tabular-nums' }}
          >
            <strong style={{ fontSize: 24, fontWeight: 400 }}>{status.speed}</strong> km/h
          </span>
          {status.way.name &&
            (status.door ? (
              <Link
                href={status.door.href}
                data-testid="door"
                style={{
                  ...pill,
                  padding: '12px 24px',
                  fontSize: 16,
                  background: '#F5ECDC',
                  color: '#5C3018',
                  textDecoration: 'none',
                  justifySelf: 'start',
                }}
              >
                Go into {status.door.name.replace(/^The /, 'the ')}
              </Link>
            ) : (
              <span
                data-testid="way"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 14,
                  color: '#F5ECDC',
                  textShadow: SHADE,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  style={{ transform: `rotate(${status.way.turn}deg)` }}
                >
                  <path d="M8 1 L13 14 L8 11 L3 14 Z" fill="#f2ac3a" />
                </svg>
                {`${status.way.name}, ${far(status.way.far)}`}
              </span>
            ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
          <KeysButton style={pill} />
          <SoundButton style={pill} />
          <Link href={ROAM_HREF} style={{ ...pill, textDecoration: 'none', whiteSpace: 'nowrap' }}>
            {roam ? 'Change ride' : 'All places'}
          </Link>
        </div>
      </header>
      <p
        aria-live="polite"
        data-testid="feat"
        style={{
          position: 'absolute',
          top: '30%',
          left: 16,
          right: 16,
          margin: 0,
          textAlign: 'center',
          textWrap: 'balance',
          fontSize: 20,
          color: '#F5ECDC',
          textShadow: SHADE,
          pointerEvents: 'none',
        }}
      >
        {feat}
      </p>
      <div
        data-testid="bike-stick"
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
        // A clicked button would keep the focus, and Space, the leap, would press it again.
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
        <button
          type="button"
          data-testid="leap"
          {...tap(() => sceneRef.current?.leap())}
          style={{ ...round(72), fontSize: 16 }}
        >
          Leap
        </button>
        <button
          type="button"
          data-testid="boost"
          disabled={!status.ready}
          {...tap(() => sceneRef.current?.fire())}
          style={{
            ...round(96),
            border: '1px solid rgba(242,172,58,0.9)',
            background: 'rgba(120,48,20,0.55)',
            fontSize: 20,
            ...(status.burning
              ? { background: '#f2ac3a', color: '#5C3018' }
              : !status.ready && { opacity: 0.5 }),
          }}
        >
          Boost
        </button>
      </nav>
      {choosing && bike && (
        <BikeGarage
          bike={bike}
          go={out ? 'Ride on' : 'Ride'}
          onGo={ride}
          leave={
            <Link href={ROAM_HREF} className="rb-pill">
              {roam ? 'Change ride' : 'All places'}
            </Link>
          }
        />
      )}
    </div>
  );
}
