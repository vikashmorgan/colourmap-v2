'use client';

/**
 * Flying low over Mars on the golden megalodon, on the seahorse, or in your ship
 * (docs/specs/drive-free-roam.md). Left thumb steers and gives speed; on the right, hold Climb to go
 * up, and Dash.
 */

import Link from 'next/link';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { useHintLine } from '@/components/keys/use-keys';
import { NO_SELECT, padOf, walkOf } from '@/components/Mothership';
import type { GlideScene, GlideStatus } from '@/components/ride/glide-scene';
import { landOf } from '@/components/ride/land-of';
import type { RideWorld } from '@/components/ride/world';
import { loadSpaceDesign, STICK_REACH, storage } from '@/components/SpaceFlight';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { openPlace } from '@/components/space/first-picture';
import { SpaceSound } from '@/components/space/sound';
import { loadDesign, shipParts } from '@/lib/art/drive-design';
import type { GliderId } from '@/lib/art/glide';
import { glideCue, glideTone } from '@/lib/art/glide-sound';
import type { Begin } from '@/lib/art/lizard-land';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';
const SHADE = '0 1px 8px rgba(11,9,7,0.9)';
const START: GlideStatus = { speed: 0, ready: true, dashing: false };
const WAIT: Record<GliderId, string> = {
  megalodon: 'Waking the megalodon',
  seahorse: 'Calling the seahorse',
  ship: 'Warming up your ship',
};

export default function GlideRide({ on, begin }: { on: GliderId; begin: Begin }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<GlideScene | null>(null);
  const [status, setStatus] = useState<GlideStatus>(START);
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
      s.pad = { x, y, climb: keys.has(' ') };
    };
    const down = (e: KeyboardEvent) => {
      const s = sceneRef.current;
      const k = e.key.toLowerCase();
      if (!s) return;
      if (!e.repeat && k === 'shift') s.dash();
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
    Promise.all([import('@/components/ride/glide-scene'), landOf(true), meetRobot()])
      .then(async ([{ GlideScene }, land]) => {
        const kit = {
          who: loadMainCharacter(),
          cape: loadMainCape(),
          design: loadSpaceDesign(),
          parts: shipParts(loadDesign(storage(), [])),
        };
        const make = (world: RideWorld) =>
          new GlideScene(canvas, { ...kit, on, begin, world, autoplay: false });
        const scene = await openPlace(land, make, () => gone);
        if (!scene) return;
        sceneRef.current = scene;
        scene.onStatus = setStatus;
        scene.onEvents = (events) => {
          for (const e of events) sound.play(glideCue(e));
        };
        if (on === 'ship') scene.onRun = (g) => sound.engine(glideTone(g));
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
  const keyLine = useHintLine('glide');
  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  }, []);
  const climb = (held: boolean) => {
    if (sceneRef.current) sceneRef.current.pad = { ...sceneRef.current.pad, climb: held };
  };

  // The thumb stick: put a thumb down anywhere low on the left and roll it.
  const stickRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const push = (x: number, y: number) => {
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
      <KeyMap game="glide" />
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
          style={{ fontSize: 14, textShadow: SHADE, fontVariantNumeric: 'tabular-nums' }}
        >
          <strong style={{ fontSize: 24, fontWeight: 400 }}>{status.speed}</strong> km/h
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <KeysButton style={pill} />
          <Link href={ROAM_HREF} style={{ ...pill, textDecoration: 'none' }}>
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
        // A clicked button would keep the focus, and Space, the climb, would press it again.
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
          data-testid="dash"
          disabled={!status.ready}
          {...tap(() => sceneRef.current?.dash())}
          style={{
            ...round(72),
            fontSize: 16,
            ...(status.dashing
              ? { background: '#f2ac3a', color: '#5C3018' }
              : !status.ready && { opacity: 0.5 }),
          }}
        >
          Dash
        </button>
        <button
          type="button"
          data-testid="climb"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            climb(true);
          }}
          onPointerUp={() => climb(false)}
          onPointerCancel={() => climb(false)}
          onLostPointerCapture={() => climb(false)}
          style={{
            ...round(96),
            border: '1px solid rgba(242,172,58,0.9)',
            background: 'rgba(120,48,20,0.55)',
            fontSize: 20,
          }}
        >
          Climb
        </button>
      </nav>
    </div>
  );
}
