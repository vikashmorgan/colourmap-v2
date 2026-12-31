'use client';

/**
 * Riding the golden megalodon through open space (docs/specs/drive-megalodon.md). Left thumb steers,
 * right thumb holds Fire: its laser eyes find the pirates themselves. Lunge to swallow one.
 */

import Link from 'next/link';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton } from '@/components/keys/SoundButton';
import { NO_SELECT, padOf, sayTime, walkOf } from '@/components/Mothership';
import type { SharkScene, SharkStatus } from '@/components/ride/shark-scene';
import { STICK_REACH } from '@/components/SpaceFlight';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { NO_LAND, openPlace } from '@/components/space/first-picture';
import { SpaceSound } from '@/components/space/sound';
import { sharkCue } from '@/lib/art/megalodon-ride';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { meetRobot } from '@/lib/my-robot';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';
const START: SharkStatus = { pirates: 0, ready: true, say: null };

export default function MegalodonRide() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<SharkScene | null>(null);
  const [status, setStatus] = useState<SharkStatus>(START);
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
      s.pad = { x, y, fire: keys.has(' ') };
    };
    const down = (e: KeyboardEvent) => {
      const s = sceneRef.current;
      const k = e.key.toLowerCase();
      if (!s) return;
      if (!e.repeat && (k === 'j' || k === 'shift')) s.lunge();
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
    // Your robot comes with it, from your account if it is newer there.
    Promise.all([import('@/components/ride/shark-scene'), meetRobot()])
      .then(async ([{ SharkScene }]) => {
        const [who, cape] = [loadMainCharacter(), loadMainCape()];
        const make = () => new SharkScene(canvas, { who, cape, autoplay: false });
        const scene = await openPlace(NO_LAND, make, () => gone);
        if (!scene) return;
        sceneRef.current = scene;
        scene.onStatus = (s) => {
          setStatus(s);
          if (s.say) setSay(s.say);
        };
        scene.onEvents = (events, ear) => {
          for (const e of events) {
            const cue = sharkCue(e, ear);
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
  }, []);

  // What is said fades once there was time to read it.
  useEffect(() => {
    if (!say) return;
    const id = setTimeout(() => setSay(''), sayTime(say));
    return () => clearTimeout(id);
  }, [say]);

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
  const hold = (fire: boolean) => {
    if (sceneRef.current) sceneRef.current.pad = { ...sceneRef.current.pad, fire };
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
        background: '#0b0907',
        fontFamily: serif,
        color: `${ink}0.92)`,
        touchAction: 'none',
        ...NO_SELECT,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <KeyMap game="shark" />
      <canvas
        ref={canvasRef}
        data-testid="ride-canvas"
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
        <AtomWait line="Waking the megalodon" done={ready} />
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
        <div style={{ display: 'grid', gap: 4 }}>
          <span style={{ fontSize: 12, letterSpacing: '0.3em', color: `${ink}0.7)` }}>
            OPEN SPACE
          </span>
          {status.pirates > 0 && (
            <span data-testid="pirates-left" style={{ fontSize: 16, color: '#F5ECDC' }}>
              {status.pirates === 1 ? '1 pirate left' : `${status.pirates} pirates left`}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
          <KeysButton style={pill} />
          <SoundButton style={pill} />
          <Link href={ROAM_HREF} style={{ ...pill, textDecoration: 'none', whiteSpace: 'nowrap' }}>
            All places
          </Link>
        </div>
      </header>
      {say && (
        <p
          data-testid="say"
          style={{
            position: 'absolute',
            top: 'calc(72px + env(safe-area-inset-top))',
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
        data-testid="ride-stick"
        onPointerDown={stickDown}
        onPointerMove={stickMove}
        onPointerUp={stickUp}
        onPointerCancel={stickUp}
        style={{ position: 'absolute', left: 0, top: '40%', bottom: 0, width: '50%' }}
      />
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
      <KeyLine game="shark" />
      <nav
        aria-label="Controls"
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
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
          <button
            type="button"
            data-testid="lunge"
            aria-disabled={!status.ready}
            onPointerDown={() => sceneRef.current?.lunge()}
            style={{ ...round(72), fontSize: 16, opacity: status.ready ? 1 : 0.45 }}
          >
            Lunge
          </button>
          <button
            type="button"
            data-testid="fire"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              hold(true);
            }}
            onPointerUp={() => hold(false)}
            onPointerCancel={() => hold(false)}
            onLostPointerCapture={() => hold(false)}
            style={{
              ...round(96),
              border: '1px solid rgba(242,172,58,0.9)',
              background: 'rgba(120,48,20,0.55)',
              fontSize: 20,
            }}
          >
            Fire
          </button>
        </div>
      </nav>
    </div>
  );
}
