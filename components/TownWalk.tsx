'use client';

/**
 * Walking through one of the towns (docs/specs/drive-towns.md) or the main city's neon street
 * (docs/specs/drive-neon-street.md). The thumb stick on
 * the left walks, the rest of the picture turns your head; on a keyboard, the arrows or WASD.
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
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { NO_SELECT, padOf, walkOf } from '@/components/Mothership';
import type { NeonScene, StreetStatus } from '@/components/neon/scene';
import { STICK_REACH } from '@/components/SpaceFlight';
import { CapePick, loadMainCape } from '@/components/space/CapePick';
import { CharacterPick, loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import Talk from '@/components/talk/Talk';
import type { TownScene, TownStatus } from '@/components/town/scene';
import WaitLink from '@/components/WaitLink';
import { BIKERS_DOOR, TOWNS, type TownSide } from '@/lib/art/faction-towns';
import { type MainCape, wearsCapes } from '@/lib/art/main-cape';
import type { MainCharacter } from '@/lib/art/main-character';
import { NEON_PLACE, type StreetDoor } from '@/lib/art/neon-people';
import { helperNow } from '@/lib/art/small-robots';
import { BIKER_BAR_HREF, CELLAR_HREF, RESTAURANT_HREF, ROAM_HREF } from '@/lib/art/space-robots';
import { COATS } from '@/lib/art/talk';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';
const pill = {
  border: `1px solid ${ink}0.35)`,
  background: 'rgba(28,20,14,0.6)',
  color: `${ink}0.92)`,
  fontFamily: serif,
  borderRadius: 999,
  padding: '8px 12px',
  fontSize: 14,
  cursor: 'pointer',
  textDecoration: 'none',
} as const;
const PLACES = { ...TOWNS, neon: NEON_PLACE };
/** The doors of the neon street that are open, and what is said at them. */
const DOORS: Partial<Record<StreetDoor, { href: string; line: string }>> = {
  cellar: { href: CELLAR_HREF, line: 'Down to the jazz cellar' },
  restaurant: { href: RESTAURANT_HREF, line: 'Into the restaurant' },
};
const STILL = { x: 0, y: 0, run: false };

interface Hold {
  id: number;
  x: number;
  y: number;
}

/** A line in the middle of the picture. */
const SAID: CSSProperties = {
  position: 'absolute',
  top: '44%',
  width: '100%',
  margin: 0,
  padding: '0 24px',
  textAlign: 'center',
  fontSize: 16,
  pointerEvents: 'none',
  textShadow: '0 1px 8px rgba(28,18,12,0.9)',
};

export default function TownWalk({
  side,
  fromTrail = false,
  fromBar = false,
  outOf,
}: {
  side: TownSide | 'neon';
  /** You rode here: it opens out of the sand that closed over the trail (docs/specs/drive-trails.md). */
  fromTrail?: boolean;
  /** You come out of the bikers' bar (docs/specs/drive-biker-bar.md). */
  fromBar?: boolean;
  /** You come out into the neon street by one of its doors. */
  outOf?: StreetDoor;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<TownScene | NeonScene | null>(null);
  // Only the towns have a fortune teller to sit down with, not the neon street.
  const sitDown = useCallback(() => {
    const scene = sceneRef.current;
    if (scene && 'sit' in scene) scene.sit();
  }, []);
  // Nor are there Twins at a gate.
  const town = useCallback(() => {
    const scene = sceneRef.current;
    return scene && 'talk' in scene ? scene : null;
  }, []);
  const talk = useCallback(() => town()?.talk(), [town]);
  const goOn = useCallback(() => town()?.goOn(), [town]);
  const answer = useCallback((id: string) => town()?.answer(id), [town]);
  const mouth = useCallback(() => town()?.mouth() ?? null, [town]);
  const [status, setStatus] = useState<TownStatus & Pick<StreetStatus, 'door'>>({
    ready: false,
    part: '',
  });
  const [who, setWho] = useState<MainCharacter>('yellow');
  const [cape, setCape] = useState<MainCape>('none');
  const [failed, setFailed] = useState(false);
  const { name } = PLACES[side];
  const other = TOWNS[side === 'rebel' ? 'pirate' : 'rebel'];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setStatus({ ready: false, part: '' });
    setWho(loadMainCharacter());
    setCape(loadMainCape());
    let gone = false;
    const keys = new Set<string>();
    const walk = () => {
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const down = (e: KeyboardEvent) => {
      if (!e.repeat && e.key.toLowerCase() === 'r') sceneRef.current?.roll();
      if (!e.repeat && e.key.toLowerCase() === 'e') {
        sitDown();
        talk();
      }
      keys.add(e.key.toLowerCase());
      walk();
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
      walk();
    };
    // Leaving the window lets go of everything held.
    const still = () => {
      keys.clear();
      walk();
    };
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    // three.js is loaded only here, in the browser.
    // Your robot comes with it, from your account if it is newer there.
    const open = async () => {
      if (side === 'neon') {
        const { NeonScene } = await import('@/components/neon/scene');
        return () =>
          new NeonScene(canvas, {
            who: loadMainCharacter(),
            cape: loadMainCape(),
            helper: helperNow(),
            outOf,
          });
      }
      const { TownScene } = await import('@/components/town/scene');
      return () =>
        new TownScene(canvas, {
          side,
          who: loadMainCharacter(),
          cape: loadMainCape(),
          helper: helperNow(),
          fromTrail,
          fromBar,
        });
    };
    Promise.all([open(), meetRobot()])
      .then(async ([make]) => {
        await painted();
        if (gone) return;
        setCape(loadMainCape());
        const scene = make();
        scene.onStatus = setStatus;
        sceneRef.current = scene;
        window.addEventListener('resize', fit);
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        window.addEventListener('blur', still);
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [side, fromTrail, fromBar, outOf, sitDown, talk]);

  // The thumb stick: put a thumb down anywhere low on the left and roll it.
  const stickRef = useRef<Hold | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const stickDown = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current) return;
    stickRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const stickMove = (e: PointerEvent<HTMLDivElement>) => {
    const st = stickRef.current;
    if (st?.id !== e.pointerId) return;
    const p = walkOf(e.clientX - st.x, e.clientY - st.y);
    if (sceneRef.current) sceneRef.current.pad = p;
    setStick({ x: st.x, y: st.y, dx: p.x * STICK_REACH, dy: -p.y * STICK_REACH });
  };
  const stickUp = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current?.id !== e.pointerId) return;
    stickRef.current = null;
    setStick(null);
    if (sceneRef.current) sceneRef.current.pad = STILL;
  };

  // Any other finger, or the mouse, turns your head.
  const lookRef = useRef<Hold | null>(null);
  const lookDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (lookRef.current) return;
    lookRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const lookMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const l = lookRef.current;
    if (l?.id !== e.pointerId) return;
    sceneRef.current?.turnHead(e.clientX - l.x, e.clientY - l.y);
    lookRef.current = { id: l.id, x: e.clientX, y: e.clientY };
  };
  const lookUp = (e: PointerEvent<HTMLCanvasElement>) => {
    if (lookRef.current?.id === e.pointerId) lookRef.current = null;
  };

  const teller = status.teller;
  const { twins } = status;
  const door = status.ready && status.door ? DOORS[status.door] : undefined;
  const knob = stick ?? { dx: 0, dy: 0 };
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        // Over the site's bars and round button: the game takes the whole screen.
        zIndex: 1300,
        // The sand of the trail stays, until the town's own picture is there.
        background: fromTrail ? '#8a4320' : '#1c120c',
        fontFamily: serif,
        color: `${ink}0.92)`,
        touchAction: 'none',
        ...NO_SELECT,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <KeyMap game="town" />
      <canvas
        ref={canvasRef}
        data-testid="town-canvas"
        onPointerDown={lookDown}
        onPointerMove={lookMove}
        onPointerUp={lookUp}
        onPointerCancel={lookUp}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
      />
      {failed ? (
        <p role="alert" style={SAID}>
          The town could not open. It needs WebGL, which this browser may have turned off.
        </p>
      ) : fromTrail ? (
        // The sand you came in through hides the town until it stands.
        !status.ready && (
          <p role="status" style={SAID}>
            Walking to the {name}…
          </p>
        )
      ) : (
        <AtomWait line={`Walking to the ${name}…`} done={status.ready} />
      )}
      {twins?.talks && (
        <Talk
          line={twins.line}
          coat={COATS.twins}
          team="rebels"
          choices={twins.choices}
          mouth={mouth}
          onNext={goOn}
          onPick={answer}
        />
      )}
      {twins && !twins.talks && (
        <button
          type="button"
          {...tap(talk)}
          style={{
            ...pill,
            position: 'absolute',
            bottom: 'calc(152px + env(safe-area-inset-bottom))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1,
            fontSize: 16,
            padding: '12px 20px',
          }}
        >
          Talk to the twins
        </button>
      )}
      <header
        style={{
          position: 'absolute',
          top: 'calc(12px + env(safe-area-inset-top))',
          left: 16,
          right: 16,
          display: twins?.talks ? 'none' : 'grid',
          gap: 8,
          pointerEvents: 'none',
          textShadow: '0 1px 8px rgba(28,18,12,0.9)',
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
          <div style={{ display: 'grid', gap: 4, minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 400, lineHeight: 1.2 }}>{name}</h1>
            <span data-testid="part" style={{ fontSize: 14, color: `${ink}0.75)` }}>
              {status.part}
            </span>
          </div>
          <nav
            aria-label="Places"
            style={{ display: 'flex', gap: 8, flexShrink: 0, pointerEvents: 'auto' }}
          >
            <Link href={other.href} style={pill}>
              {other.name}
            </Link>
            <Link href={ROAM_HREF} style={pill}>
              All places
            </Link>
          </nav>
        </div>
        <div
          style={{
            pointerEvents: 'auto',
            justifySelf: 'start',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <CharacterPick
            who={who}
            pill={pill}
            onChange={(next) => {
              setWho(next);
              sceneRef.current?.setWho(next);
            }}
          />
          {side === 'rebel' && (
            <Link href="/robot-builder" style={pill}>
              Build a robot
            </Link>
          )}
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
      </header>
      {teller?.reads && (
        // Under her hands, so that her words never cover the glass.
        <p
          aria-live="polite"
          data-testid="fortune"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            margin: 0,
            padding: '48px 24px calc(32px + env(safe-area-inset-bottom))',
            minHeight: 144,
            boxSizing: 'border-box',
            background: 'linear-gradient(rgba(28,18,12,0), rgba(28,18,12,0.85) 45%)',
            textAlign: 'center',
            textWrap: 'balance',
            fontSize: 20,
            lineHeight: 1.4,
            pointerEvents: 'none',
          }}
        >
          {teller.says}
        </p>
      )}
      {teller && (
        <button
          type="button"
          {...tap(() => sitDown())}
          style={{
            ...pill,
            position: 'absolute',
            bottom: 'calc(152px + env(safe-area-inset-bottom))',
            ...(teller.reads ? { right: 24 } : { left: '50%', transform: 'translateX(-50%)' }),
            zIndex: 1,
            fontSize: 16,
            padding: '12px 20px',
          }}
        >
          {teller.reads ? 'Get up' : 'Read my future'}
        </button>
      )}
      {door && (
        <WaitLink
          href={door.href}
          line={door.line}
          style={{
            ...pill,
            position: 'absolute',
            right: 24,
            bottom: 'calc(136px + env(safe-area-inset-bottom))',
            zIndex: 1,
            fontSize: 16,
            padding: '12px 20px',
          }}
        >
          {door.line}
        </WaitLink>
      )}
      {status.ready && !teller?.reads && !twins?.talks && (
        <button
          type="button"
          {...tap(() => sceneRef.current?.roll())}
          style={{
            ...pill,
            position: 'absolute',
            right: 24,
            bottom: 'calc(48px + env(safe-area-inset-bottom))',
            width: 72,
            height: 72,
            padding: 0,
            borderRadius: '50%',
          }}
        >
          Roll
        </button>
      )}
      {status.part === BIKERS_DOOR && (
        <WaitLink
          href={BIKER_BAR_HREF}
          line="Into the bikers’ bar"
          style={{
            ...pill,
            position: 'absolute',
            right: 16,
            bottom: 'calc(136px + env(safe-area-inset-bottom))',
          }}
        >
          Into the bikers’ bar
        </WaitLink>
      )}
      {!teller?.reads && !twins?.talks && <KeyLine game="town" />}
      {!twins?.talks && (
        <>
          <div
            data-testid="walk-stick"
            onPointerDown={stickDown}
            onPointerMove={stickMove}
            onPointerUp={stickUp}
            onPointerCancel={stickUp}
            style={{ position: 'absolute', left: 0, top: '50%', bottom: 0, width: '50%' }}
          />
          <div
            aria-hidden
            style={{
              position: 'absolute',
              ...(stick
                ? { left: stick.x - STICK_REACH, top: stick.y - STICK_REACH }
                : { left: 32, bottom: 'calc(48px + env(safe-area-inset-bottom))' }),
              width: STICK_REACH * 2,
              height: STICK_REACH * 2,
              borderRadius: '50%',
              border: `1px solid ${ink}${stick ? 0.3 : 0.18})`,
              pointerEvents: 'none',
              // Sitting, it only shows while you push it to get up.
              opacity: teller?.reads && !stick ? 0 : 1,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: STICK_REACH - 20 + knob.dx,
                top: STICK_REACH - 20 + knob.dy,
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: `${ink}${stick ? 0.25 : 0.14})`,
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}
