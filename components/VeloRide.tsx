'use client';

/**
 * Riding the petit vélo over the dunes of Mars (docs/specs/drive-velo.md). Left thumb steers and
 * pedals; on the right the bell, which sends space crabs flying, a hop, and the bottle rockets.
 */

import Link from 'next/link';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton } from '@/components/keys/SoundButton';
import { useHintLine } from '@/components/keys/use-keys';
import { NO_SELECT, padOf, sayTime, walkOf } from '@/components/Mothership';
import { landOf } from '@/components/ride/land-of';
import RidePick from '@/components/ride/RidePick';
import type { VeloScene, VeloStatus } from '@/components/ride/velo-scene';
import type { RideWorld } from '@/components/ride/world';
import { STICK_REACH } from '@/components/SpaceFlight';
import { openPlace } from '@/components/space/first-picture';
import { SpaceSound } from '@/components/space/sound';
import type { Begin } from '@/lib/art/lizard-land';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { veloCue } from '@/lib/art/velo-sound';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';
const START: VeloStatus = {
  wave: 0,
  crabs: 0,
  flown: 0,
  burning: false,
  ready: true,
  say: null,
};

/** `roam`: your robot rides it over all of Mars (docs/specs/drive-free-roam.md). */
export default function VeloRide({ roam }: { roam?: { begin: Begin } }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<VeloScene | null>(null);
  const [status, setStatus] = useState<VeloStatus>(START);
  const [say, setSay] = useState('');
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
      s.pad = { x, y };
    };
    const down = (e: KeyboardEvent) => {
      const s = sceneRef.current;
      const k = e.key.toLowerCase();
      if (!s) return;
      if (!e.repeat) {
        if (k === ' ') s.bell();
        if (k === 'j') s.hop();
        if (k === 'shift') s.rockets();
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
    Promise.all([import('@/components/ride/velo-scene'), landOf(!!roam), roam && meetRobot()])
      .then(async ([{ VeloScene }, land]) => {
        const make = (world: RideWorld) =>
          new VeloScene(canvas, { world, begin: roam?.begin, robot: !!roam, autoplay: false });
        const scene = await openPlace(land, make, () => gone);
        if (!scene) return;
        sceneRef.current = scene;
        scene.onStatus = (s) => {
          setStatus(s);
          if (s.say) setSay(s.say);
        };
        scene.onEvents = (events, ear) => {
          for (const e of events) {
            const cue = veloCue(e, ear);
            if (cue) sound.play(cue);
          }
        };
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
  }, [roam]);

  // What is said fades once there was time to read it.
  useEffect(() => {
    if (!say) return;
    const id = setTimeout(() => setSay(''), sayTime(say));
    return () => clearTimeout(id);
  }, [say]);

  const [touch, setTouch] = useState(true);
  const keyLine = useHintLine('velo');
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
      <KeyMap game="velo" />
      <canvas
        ref={canvasRef}
        data-testid="velo-canvas"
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
        <AtomWait line="Pumping up the tyres" done={ready} />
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
        <div style={{ display: 'grid', gap: 8 }}>
          <span style={{ fontSize: 12, letterSpacing: '0.3em', color: `${ink}0.7)` }}>
            PETIT VÉLO
          </span>
          {!roam && <RidePick on="velo" />}
          {status.crabs > 0 ? (
            <span data-testid="crabs-left" style={{ fontSize: 16, color: '#F5ECDC' }}>
              {status.crabs === 1 ? '1 crab left' : `${status.crabs} crabs left`}
            </span>
          ) : (
            status.flown > 0 && (
              <span data-testid="flown" style={{ fontSize: 16, color: '#F5ECDC' }}>
                {`${status.flown} sent flying`}
              </span>
            )
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
          <KeysButton style={pill} />
          <SoundButton style={pill} />
          <Link href={ROAM_HREF} style={{ ...pill, textDecoration: 'none', whiteSpace: 'nowrap' }}>
            {roam ? 'Change ride' : 'All places'}
          </Link>
        </div>
      </header>
      {say && (
        <p
          data-testid="say"
          style={{
            position: 'absolute',
            top: 'calc(136px + env(safe-area-inset-top))',
            left: 16,
            right: 16,
            margin: 0,
            textAlign: 'center',
            fontSize: 16,
            lineHeight: 1.5,
            color: '#F5ECDC',
            textShadow: '0 1px 8px rgba(11,9,7,0.9)',
            pointerEvents: 'none',
          }}
        >
          {say}
        </p>
      )}
      <div
        data-testid="velo-stick"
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
            textShadow: '0 1px 8px rgba(11,9,7,0.9)',
            pointerEvents: 'none',
          }}
        >
          {keyLine}
        </p>
      )}
      <nav
        aria-label="Controls"
        // A clicked button would keep the focus, and Space, the bell, would press it again.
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
          data-testid="rockets"
          disabled={!status.ready}
          {...tap(() => sceneRef.current?.rockets())}
          style={{
            ...pill,
            padding: '12px 20px',
            fontSize: 16,
            ...(status.burning
              ? { background: '#f2ac3a', color: '#5C3018' }
              : !status.ready && { opacity: 0.5 }),
          }}
        >
          Rockets
        </button>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
          <button
            type="button"
            data-testid="hop"
            {...tap(() => sceneRef.current?.hop())}
            style={{ ...round(72), fontSize: 16 }}
          >
            Hop
          </button>
          <button
            type="button"
            data-testid="bell"
            {...tap(() => sceneRef.current?.bell())}
            style={{
              ...round(96),
              border: '1px solid rgba(242,172,58,0.9)',
              background: 'rgba(120,48,20,0.55)',
              fontSize: 20,
            }}
          >
            Bell
          </button>
        </div>
      </nav>
    </div>
  );
}
