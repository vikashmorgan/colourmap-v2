'use client';

/**
 * Riding the robot lizard over the dunes of Mars (docs/specs/drive-lizard.md). Left thumb steers,
 * right thumb fires: the gun finds the crabs itself. Leap over what is in the way, change gun, or
 * slow down and get off to walk.
 */

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { BladeAudio } from '@/components/blade/sound';
import { AIM_ZONE, Cross, IDLE, PunchButton, useAim } from '@/components/combat/Aim';
import { KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton } from '@/components/keys/SoundButton';
import { useHintLine } from '@/components/keys/use-keys';
import { NO_SELECT, padOf, sayTime, walkOf } from '@/components/Mothership';
import { landOf } from '@/components/ride/land-of';
import RidePick from '@/components/ride/RidePick';
import type { RideScene, RideStatus } from '@/components/ride/scene';
import { Sting } from '@/components/ride/sting';
import type { RideWorld } from '@/components/ride/world';
import { STICK_REACH } from '@/components/SpaceFlight';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { openPlace } from '@/components/space/first-picture';
import { SpaceSound } from '@/components/space/sound';
import { FIGHTS_HREF } from '@/lib/art/fights';
import type { Begin } from '@/lib/art/lizard-land';
import { rideCue, saberCue } from '@/lib/art/lizard-sound';
import { nextWeapon, type Weapon, weaponName } from '@/lib/art/ride-saber';
import { helperNow } from '@/lib/art/small-robots';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

/** The road to the Rebel town from its beginning, and the town, coming in from it. */
export const TRAIL_HREF = '/geometry-field/ride?trail=1';
export const TOWN_HREF = '/rebel-town?from=trail';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';
// Dalí's throne room loads only when you step into it.
const ThroneRoom = dynamic(() => import('@/components/ThroneRoom'), { ssr: false });
const START: RideStatus = {
  riding: true,
  action: null,
  snail: false,
  gun: 'ray',
  fire: true,
  up: false,
  glide: false,
  ready: true,
  life: 100,
  wave: 0,
  beaten: 0,
  over: false,
  door: false,
  riddle: null,
  crabs: 0,
  boss: null,
  scene: false,
  say: null,
};

/** Emperor Tantrum's life, or the way to him while you hunt. */
function BossLine({ boss }: { boss: NonNullable<RideStatus['boss']> }) {
  const { at, hunt, life, lobster } = boss;
  const way = {
    ahead: 'ahead',
    left: 'to your left',
    right: 'to your right',
    behind: 'behind you',
  };
  if (hunt)
    return (
      <span data-testid="hunt" style={{ fontSize: 16, color: '#F5ECDC' }}>
        {`Emperor Tantrum: ${way[at.way]}, ${at.far} m`}
      </span>
    );
  return (
    <div data-testid="boss" style={{ display: 'grid', gap: 4, marginTop: 4 }}>
      <span style={{ fontSize: 16, color: '#F5ECDC' }}>
        {lobster ? 'Tantrum’s lobster' : 'Emperor Tantrum'}
        {at.way !== 'ahead' && `, ${way[at.way]}`}
      </span>
      <div
        style={{
          width: 'min(44vw, 240px)',
          height: 12,
          padding: 2,
          borderRadius: 999,
          border: `1px solid ${ink}0.45)`,
          background: 'rgba(28,20,14,0.6)',
        }}
      >
        <div
          style={{
            width: `${life * 100}%`,
            height: '100%',
            borderRadius: 999,
            background: '#d8321e',
            transition: 'width 240ms ease-out',
          }}
        />
        <meter
          className="sr-only"
          aria-label={lobster ? 'The lobster’s life' : 'Emperor Tantrum’s life'}
          max={1}
          value={life}
        />
      </div>
    </div>
  );
}

/** What each weapon looks like, on its button. */
const WEAPON_SHAPE: Record<Weapon, string> = {
  machine: 'M3 10h20v3h7M3 15h20v-2M6 15l-2 6h5l2-6M15 15v5',
  ray: 'M4 9h15l3 3-3 3H12l-2 6H5l2-6H4zM25 12h4',
  saber: 'M4 20l7-6M11 14L29 3M9 12l4 4',
};

/** `game`: Lizard Rider (docs/specs/drive-lizard.md), against crabs and termites, with a life bar. */
export default function LizardRide({
  game = false,
  boss = false,
  trail = false,
  roam,
}: {
  game?: boolean;
  /** Starts at the hunt for Emperor Tantrum (docs/specs/drive-tantrum.md). */
  boss?: boolean;
  /** Starts on the road to the Rebel town (docs/specs/drive-trails.md). */
  trail?: boolean;
  /** All of Mars, from the spot and on what you chose (docs/specs/drive-free-roam.md). */
  roam?: { on: 'lizard' | 'snail' | 'foot'; begin: Begin };
}) {
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<RideScene | null>(null);
  const [status, setStatus] = useState<RideStatus>(START);
  const [say, setSay] = useState('');
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hands, setHands] = useState(IDLE);
  const [inRoom, setInRoom] = useState(false);
  const inRoomRef = useRef(false);

  const enterRef = useRef(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setReady(false);
    let gone = false;
    const keys = new Set<string>();
    const sound = new SpaceSound();
    const blade = new BladeAudio();
    const sting = new Sting();
    // Browsers only let sound start on a tap or a key.
    const wake = () => {
      sound.start();
      blade.start();
      sting.start();
    };
    const steer = () => {
      const s = sceneRef.current;
      if (!s) return;
      if (inRoomRef.current) return;
      const { x, y } = padOf(keys);
      s.pad = { x, y, fire: keys.has(' ') };
    };
    const down = (e: KeyboardEvent) => {
      const s = sceneRef.current;
      const k = e.key.toLowerCase();
      if (!s || inRoomRef.current) return;
      if (!e.repeat) {
        if (k === 'f') enterRef.current();
        if (k === 'g') s.swapGun();
        if (k === 'q') s.breathe();
        if ((k === 'e' || k === 'enter') && !s.act() && k === 'e') s.punch();
        if (k === 'r') s[s.status().riding ? 'standUp' : 'roll']();
        if (k === 'j') s.gather();
        if (k === 'k') s.kickflip();
        if (k === 'shift') s.boost();
      }
      keys.add(k);
      steer();
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'j') sceneRef.current?.leap();
      keys.delete(k);
      steer();
    };
    // Leaving the window lets go of everything held.
    const still = () => {
      if (keys.has('j')) sceneRef.current?.leap();
      keys.clear();
      steer();
    };
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    // three.js is loaded only here, in the browser.
    // Your robot comes with it, from your account if it is newer there.
    Promise.all([import('@/components/ride/scene'), landOf(!!roam), meetRobot()])
      .then(async ([{ RideScene }, land]) => {
        const make = (world: RideWorld) =>
          new RideScene(canvas, {
            game,
            boss,
            trail,
            begin: roam?.begin,
            on: roam?.on,
            who: loadMainCharacter(),
            cape: loadMainCape(),
            helper: helperNow(),
            world,
            autoplay: false,
          });
        const scene = await openPlace(land, make, () => gone);
        if (!scene) return;
        sceneRef.current = scene;
        scene.onStatus = (s) => {
          setStatus(s);
          if (s.say) setSay(s.say);
        };
        scene.onHands = setHands;
        scene.onEvents = (events, ear) => {
          for (const e of events) {
            const cue = rideCue(e, ear);
            if (cue) sound.play(cue);
            const swing = saberCue(e);
            if (swing) blade.play(swing);
          }
        };
        scene.onTrail = (e) => {
          if (e === 'near') {
            // The town's code comes while you ride, so the sand need not hide for long.
            sting.fetch();
            routerRef.current.prefetch(TOWN_HREF);
            import('@/components/town/scene').catch(() => {});
          } else if (e === 'sting') sting.play();
          else {
            scene.pause();
            routerRef.current.push(TOWN_HREF);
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
      blade.dispose();
      sting.dispose();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [game, boss, trail, roam]);

  /** Through Dalí's painted door: Mars stands still while you are away. */
  const enter = () => {
    const s = sceneRef.current;
    if (!s?.status().door) return;
    s.pad = { x: 0, y: 0, fire: false };
    s.pause();
    inRoomRef.current = true;
    setInRoom(true);
    setSay('');
  };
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

  const [touch, setTouch] = useState(true);
  const keyLine = useHintLine('ride');
  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  }, []);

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
  const aim = useAim((yaw, pitch) => sceneRef.current?.turn(yaw, pitch), hold);
  const afoot = !status.riding && !status.snail && !status.scene && !status.over;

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

  /** The way to the trail stands under the rides, and what is said goes below it. */
  const pillOut = !game && !trail && !roam && !status.scene;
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
      <KeyMap game="ride" />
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
        <AtomWait
          line={roam && roam.on !== 'lizard' ? 'Landing on Mars' : 'Saddling the lizard'}
          done={ready}
        />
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
            {game ? 'LIZARD RIDER' : roam ? 'FREE ROAM' : 'MARS DUNES'}
          </span>
          {!game && !roam && <RidePick on="lizard" />}
          {pillOut && (
            <Link
              href={TRAIL_HREF}
              style={{ ...pill, justifySelf: 'start', textDecoration: 'none' }}
            >
              Trail to the Rebel town
            </Link>
          )}
          {game && (
            <div
              style={{
                width: 'min(44vw, 240px)',
                height: 12,
                padding: 2,
                borderRadius: 999,
                border: `1px solid ${ink}0.45)`,
                background: 'rgba(28,20,14,0.6)',
              }}
            >
              <div
                style={{
                  width: `${status.life}%`,
                  height: '100%',
                  borderRadius: 999,
                  background: status.life > 30 ? '#f2ac3a' : '#e2562a',
                  transition: 'width 240ms ease-out',
                }}
              />
              <meter className="sr-only" aria-label="Lizard's life" max={100} value={status.life} />
            </div>
          )}
          {status.crabs > 0 && (
            <span data-testid="crabs-left" style={{ fontSize: 16, color: '#F5ECDC' }}>
              {game
                ? `Wave ${status.wave}: ${status.crabs} left`
                : status.crabs === 1
                  ? '1 crab left'
                  : `${status.crabs} crabs left`}
            </span>
          )}
          {status.boss && !status.scene && <BossLine boss={status.boss} />}
          {status.riddle && !status.scene && (
            <p
              data-testid="riddle"
              style={{
                margin: '8px 0 0',
                maxWidth: 'min(56vw, 300px)',
                fontSize: 14,
                lineHeight: 1.5,
                fontStyle: 'italic',
                color: '#F5ECDC',
                textShadow: '0 1px 8px rgba(11,9,7,0.9)',
              }}
            >
              {status.riddle}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
          <KeysButton style={pill} />
          <SoundButton style={pill} />
          <Link
            href={game ? FIGHTS_HREF : ROAM_HREF}
            style={{ ...pill, textDecoration: 'none', whiteSpace: 'nowrap' }}
          >
            {game ? 'Leave' : roam ? 'Change ride' : 'All places'}
          </Link>
        </div>
      </header>
      {say && (
        <p
          data-testid="say"
          style={{
            position: 'absolute',
            // Under his bar and under the riddle, while they are there, which a narrow phone has no
            // room beside. In a film shot it stands low, off his face.
            ...(status.scene
              ? { bottom: 'calc(48px + env(safe-area-inset-bottom))' }
              : {
                  top: `calc(${72 + (status.boss ? 48 : 0) + (status.riddle ? 136 : 0) + (pillOut ? 56 : 0)}px + env(safe-area-inset-top))`,
                }),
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
      {afoot && <div data-testid="aim" {...aim(false)} style={AIM_ZONE} />}
      {afoot && hands.aims && <Cross on={hands.on} full={hands.full} />}
      {(touch || stick) && !status.scene && (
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
      {!touch && !status.scene && (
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
        // A clicked button would keep the focus, and Space, which fires, would press it again.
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
          // Out of the way of the film shots, where Fire still cuts a standoff short.
          opacity: status.scene ? 0 : 1,
        }}
      >
        {status.door && (
          <button
            type="button"
            data-testid="door"
            {...tap(enter)}
            style={{
              ...pill,
              padding: '12px 24px',
              fontSize: 16,
              background: '#f2ac3a',
              color: '#5C3018',
            }}
          >
            Step through the door
          </button>
        )}
        {status.action && (
          <button
            type="button"
            data-testid="action"
            {...tap(() => sceneRef.current?.act())}
            style={{ ...pill, padding: '12px 24px', fontSize: 16 }}
          >
            {status.action.do === 'jump'
              ? `Jump on the ${status.action.to}`
              : status.action.do === 'on'
                ? 'Climb on'
                : 'Get off'}
          </button>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {status.riding && (
            <button
              type="button"
              data-testid="stand"
              {...tap(() => sceneRef.current?.standUp())}
              style={pill}
            >
              {status.up ? 'All fours' : 'Stand up'}
            </button>
          )}
          <button
            type="button"
            data-testid="gun"
            aria-label={`Change weapon, now ${weaponName(status.gun)}, next ${weaponName(nextWeapon(status.gun))}`}
            {...tap(() => sceneRef.current?.swapGun())}
            style={{
              ...pill,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              minWidth: 184,
              height: 56,
              padding: '0 20px',
              fontSize: 16,
              color: '#F5ECDC',
              border: '1px solid rgba(242,172,58,0.9)',
            }}
          >
            <svg aria-hidden width={32} height={24} viewBox="0 0 32 24">
              <path
                d={WEAPON_SHAPE[status.gun]}
                fill="none"
                stroke="#f2ac3a"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {weaponName(status.gun)}
          </button>
        </div>
        {(status.riding || status.snail) && (
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              type="button"
              data-testid="boost"
              {...tap(() => sceneRef.current?.boost())}
              style={{
                ...pill,
                padding: '12px 20px',
                fontSize: 16,
                ...(status.glide
                  ? { background: '#f2ac3a', color: '#5C3018' }
                  : !status.ready && { opacity: 0.7 }),
              }}
            >
              Superboost
            </button>
            {status.riding && (
              <button
                type="button"
                data-testid="flip"
                {...tap(() => sceneRef.current?.kickflip())}
                style={{ ...pill, padding: '12px 20px', fontSize: 16 }}
              >
                Kickflip
              </button>
            )}
          </div>
        )}
        {afoot && hands.close && (
          <PunchButton onPunch={() => sceneRef.current?.punch()} look={{ ...pill, fontSize: 18 }} />
        )}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
          {status.riding && (
            <button
              type="button"
              data-testid="leap"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                sceneRef.current?.gather();
              }}
              onPointerUp={() => sceneRef.current?.leap()}
              onPointerCancel={() => sceneRef.current?.leap()}
              style={{ ...round(72), fontSize: 16 }}
            >
              Leap
            </button>
          )}
          {status.riding && (
            <button
              type="button"
              data-testid="fireball"
              {...tap(() => sceneRef.current?.breathe())}
              style={{
                ...round(72),
                fontSize: 16,
                opacity: status.fire ? 1 : 0.7,
                border: '1px solid rgba(226,86,42,0.9)',
              }}
            >
              Fireball
            </button>
          )}
          {!status.riding && !status.snail && (
            <button
              type="button"
              data-testid="roll"
              {...tap(() => sceneRef.current?.roll())}
              style={{ ...round(72), fontSize: 16 }}
            >
              {hands.slides ? 'Slide' : 'Roll'}
            </button>
          )}
          <button
            type="button"
            data-testid="fire"
            {...aim(true)}
            onLostPointerCapture={() => hold(false)}
            style={{
              ...round(96),
              border: '1px solid rgba(242,172,58,0.9)',
              background: 'rgba(120,48,20,0.55)',
              fontSize: 20,
            }}
          >
            {status.gun === 'saber' ? 'Swing' : 'Fire'}
          </button>
        </div>
      </nav>
      {inRoom && <ThroneRoom onLeave={leave} />}
      {status.over && (
        <div
          role="dialog"
          aria-label="The lizard is down"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeContent: 'center',
            justifyItems: 'center',
            gap: 16,
            padding: 24,
            textAlign: 'center',
            background: 'rgba(28,16,10,0.62)',
          }}
        >
          <span style={{ fontSize: 32, lineHeight: 1.2, color: '#F5ECDC' }}>
            The lizard is down
          </span>
          <span data-testid="tally" style={{ fontSize: 16, lineHeight: 1.5 }}>
            {`Wave ${status.wave}, ${status.beaten} beaten`}
          </span>
          <button
            type="button"
            onClick={() => {
              setSay('');
              sceneRef.current?.again();
            }}
            style={{
              ...pill,
              padding: '16px 32px',
              fontSize: 20,
              color: '#F5ECDC',
              border: '1px solid rgba(242,172,58,0.9)',
              background: 'rgba(120,48,20,0.75)',
            }}
          >
            Ride again
          </button>
        </div>
      )}
    </div>
  );
}
