'use client';

/**
 * The Garage (docs/specs/garage.md), at /geometry-field/garage. Asked for 2026-11-19: "a space to
 * design your car or spaceship, like a dope space garage, with a circle raised in the middle of the
 * room and the spaceship or car or bike on top; you can rotate the circle and check your ride."
 *
 * The room is components/garage/scene.ts. Here: the panel. What you pick is the one ride Drive uses
 * everywhere (the same saved design, lib/art/drive-design.ts): the vehicle in every world, the hull
 * (chrome, gold, rust, red, or your own paint colour), the fire, the speed flames, the speedometer
 * and the driving mode. Hold Rev to see the fire and flames at full. Drive takes it out.
 */

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

import { GarageScene } from '@/components/garage/scene';
import {
  BIKE_LIFTS,
  type BikeLiftId,
  BODIES,
  type BodyId,
  BUBBLES,
  type BubbleId,
  CORES,
  type CoreId,
  DEFAULT_DESIGN,
  type Design,
  DRIVE_MODES,
  type DriveMode,
  FIRES,
  FRAMES,
  type FrameId,
  GAUGES,
  type GaugeId,
  GLASSES,
  type GlassId,
  HULLS,
  loadDesign,
  NEONS,
  type NeonId,
  REACTORS,
  type ReactorId,
  rideEverywhere,
  type Store,
  saveDesign,
  TAILS,
  type TailId,
} from '@/lib/art/drive-design';
import { WEATHERS } from '@/lib/art/weather';

export const DRIVE_HREF = '/geometry-field/drive';
const WEATHER_IDS = WEATHERS.map((w) => w.id);
const ink = 'rgba(255,244,226,';
const GOLD = '#C4A060';
const serif = 'var(--font-serif), Georgia, serif';

function storage(): Store | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * The build panel. Wide screens: a card on the right, as it was. Phones (2026-12-17, "the menu
 * blocks the view … push the menu below and the ship a bit above … so that it kind of fits
 * together"): a sheet joined to the bottom bar, one swipeable line of choices per row, rev and
 * Drive always in reach at its foot, and the ride framed in the space above it.
 */
const GARAGE_CSS = `
  .garage-panel {
    position: absolute; top: 60px; right: 16px; width: 280px; max-height: calc(100% - 140px);
    display: grid; gap: 14px; align-content: start; padding: 16px; border-radius: 14px;
    border: 1px solid rgba(196,160,96,0.22); background: rgba(8,8,11,0.72);
    backdrop-filter: blur(8px); box-shadow: 0 18px 44px rgba(0,0,0,0.45); overflow-y: auto;
  }
  .garage-row { display: grid; gap: 6px; }
  .garage-pills { display: flex; flex-wrap: wrap; gap: 6px; }
  .garage-pills > button { flex: none; }
  .garage-grip { display: none; }
  .garage-actions { display: flex; gap: 8px; margin-top: 4px; }
  @media (max-width: 700px) {
    .garage-panel {
      top: auto; left: 0; right: 0; bottom: var(--dock-height, 44px); width: auto;
      max-height: 44%; gap: 12px; padding: 8px 0 0; border-radius: 20px 20px 0 0;
      border-width: 1px 0 0; background: rgba(8,8,11,0.86);
      box-shadow: 0 -28px 48px rgba(5,5,7,0.55);
    }
    .garage-grip {
      display: block; justify-self: center; width: 36px; height: 4px; border-radius: 4px;
      background: rgba(196,160,96,0.4);
    }
    .garage-row { padding-left: 16px; }
    .garage-pills {
      flex-wrap: nowrap; overflow-x: auto; padding-right: 16px; scrollbar-width: none;
    }
    .garage-pills::-webkit-scrollbar { display: none; }
    .garage-actions {
      position: sticky; bottom: 0; margin-top: 0; padding: 12px 72px 12px 16px;
      background: linear-gradient(rgba(8,8,11,0), rgba(8,8,11,0.96) 35%);
    }
    .garage-hint { display: none; }
  }
`;

const RIDES = [
  { id: 'car', name: 'Car' },
  { id: 'ship', name: 'Hover ship' },
];

export default function Garage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<GarageScene | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const [design, setDesign] = useState<Design>(DEFAULT_DESIGN);
  const [failed, setFailed] = useState(false);
  const [rev, setRev] = useState(false);

  useEffect(() => {
    const d = loadDesign(storage(), WEATHER_IDS);
    setDesign(d);
    const canvas = canvasRef.current;
    if (!canvas) return;
    let scene: GarageScene;
    try {
      scene = new GarageScene(canvas, d);
    } catch {
      setFailed(true);
      return;
    }
    sceneRef.current = scene;
    // On a phone the panel is a sheet along the bottom: the ride is framed in the space above it.
    const reframe = () => {
      const h = window.innerHeight;
      const top = panelRef.current?.getBoundingClientRect().top ?? h;
      const sheet = window.matchMedia?.('(max-width: 700px)').matches ?? false;
      scene.resize(window.innerWidth, h, sheet ? Math.max(0, h - top) : 0, sheet ? 100 : 0);
    };
    reframe();
    scene.start();
    window.addEventListener('resize', reframe);
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(reframe);
    if (panelRef.current) watch?.observe(panelRef.current);
    return () => {
      window.removeEventListener('resize', reframe);
      watch?.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  const change = useCallback((d: Design, rebuild = true) => {
    setDesign(d);
    saveDesign(storage(), d);
    if (rebuild) sceneRef.current?.setRide(d);
  }, []);

  const revOn = (on: boolean) => {
    setRev(on);
    sceneRef.current?.setRev(on);
  };

  const row = (
    label: string,
    items: { id: string; name: string }[],
    current: string,
    pick: (id: string) => void,
  ) => (
    <div className="garage-row">
      <span
        style={{
          fontSize: 9,
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: `${ink}0.4)`,
        }}
      >
        {label}
      </span>
      <div className="garage-pills">
        {items.map((it) => {
          const on = it.id === current;
          return (
            <button
              key={it.id}
              type="button"
              aria-pressed={on}
              onClick={() => pick(it.id)}
              style={{
                padding: '5px 10px',
                borderRadius: 999,
                border: `1px solid ${on ? GOLD : 'rgba(196,160,96,0.25)'}`,
                background: on ? 'rgba(196,160,96,0.16)' : 'transparent',
                color: `${ink}${on ? 0.95 : 0.6})`,
                fontFamily: serif,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {it.name}
            </button>
          );
        })}
      </div>
    </div>
  );

  const kind = design.vehicle.salt;

  return (
    <div
      data-testid="garage"
      style={{
        position: 'fixed',
        inset: 0,
        background: '#050507',
        overflow: 'hidden',
        touchAction: 'none',
        userSelect: 'none',
        fontFamily: serif,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-label="Your ride on the turntable: drag to turn it, scroll to zoom"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          sceneRef.current?.pointerDown(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => sceneRef.current?.pointerMove(e.clientX, e.clientY)}
        onPointerUp={() => sceneRef.current?.pointerUp()}
        onPointerCancel={() => sceneRef.current?.pointerUp()}
        onWheel={(e) => sceneRef.current?.wheel(e.deltaY)}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
      />

      {failed && (
        <p
          style={{
            position: 'absolute',
            top: '40%',
            width: '100%',
            textAlign: 'center',
            color: `${ink}0.6)`,
          }}
        >
          This browser cannot draw the Garage (no WebGL).
        </p>
      )}

      <div
        className="garage-title"
        style={{
          position: 'absolute',
          top: 60,
          left: 16,
          pointerEvents: 'none',
          color: `${ink}0.9)`,
        }}
      >
        <div style={{ fontSize: 26, letterSpacing: '0.04em' }}>Garage</div>
        <div className="garage-hint" style={{ fontSize: 12, color: `${ink}0.45)`, marginTop: 2 }}>
          Drag to turn your ride · scroll to look closer
        </div>
      </div>

      <aside aria-label="Build your ride" ref={panelRef} className="garage-panel">
        <style>{GARAGE_CSS}</style>
        <div className="garage-grip" aria-hidden />
        {row('Ride', RIDES, kind, (id) => change(rideEverywhere(design, id as 'car' | 'ship')))}
        {kind === 'car' &&
          row('Body', BODIES, design.body, (id) => change({ ...design, body: id as BodyId }))}
        {kind === 'car' &&
          (design.body === 'bike' || design.body === 'cycle') &&
          row('Hover', BIKE_LIFTS, design.bikeLift, (id) =>
            change({ ...design, bikeLift: id as BikeLiftId }),
          )}
        {kind === 'car' &&
          row('Neon', NEONS, design.neon, (id) => change({ ...design, neon: id as NeonId }))}
        {kind === 'ship' &&
          row('Frame', FRAMES, design.frame, (id) => change({ ...design, frame: id as FrameId }))}
        {kind === 'ship' &&
          design.frame !== 'classic' &&
          row('Tail', TAILS, design.tail, (id) => change({ ...design, tail: id as TailId }))}
        {kind === 'ship' &&
          row('Reactors', REACTORS, design.reactors, (id) =>
            change({ ...design, reactors: id as ReactorId }),
          )}
        {kind === 'ship' &&
          row('Cockpit', BUBBLES, design.bubble, (id) =>
            change({ ...design, bubble: id as BubbleId }),
          )}
        {kind === 'ship' &&
          design.bubble !== 'clean' &&
          design.bubble !== 'pearl' &&
          row('Glass', GLASSES, design.glass, (id) => change({ ...design, glass: id as GlassId }))}
        {kind === 'ship' &&
          row('Core', CORES, design.core, (id) => change({ ...design, core: id as CoreId }))}
        {row('Hull', HULLS, design.hull, (id) => change({ ...design, hull: id as Design['hull'] }))}
        {design.hull === 'paint' && (
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 12,
              color: `${ink}0.7)`,
            }}
          >
            <input
              type="color"
              value={design.paint}
              onChange={(e) => change({ ...design, paint: e.target.value.toLowerCase() })}
              style={{ width: 40, height: 28, border: 0, background: 'none', cursor: 'pointer' }}
            />
            Your colour
          </label>
        )}
        {row('Fire', FIRES, design.fire, (id) => change({ ...design, fire: id as Design['fire'] }))}
        {row(
          'Flames',
          [
            { id: 'on', name: 'At speed' },
            { id: 'off', name: 'Off' },
          ],
          design.flames ? 'on' : 'off',
          (id) => change({ ...design, flames: id === 'on' }, false),
        )}
        {row(
          'Light trail',
          [
            { id: 'on', name: 'On' },
            { id: 'off', name: 'Off' },
          ],
          design.trail ? 'on' : 'off',
          (id) => change({ ...design, trail: id === 'on' }, false),
        )}
        {row('Speedo', GAUGES, design.gauge, (id) =>
          change({ ...design, gauge: id as GaugeId }, false),
        )}
        {row('Mode', DRIVE_MODES, design.mode, (id) =>
          change({ ...design, mode: id as DriveMode }, false),
        )}
        <div className="garage-actions">
          <button
            type="button"
            aria-pressed={rev}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              revOn(true);
            }}
            onPointerUp={() => revOn(false)}
            onPointerCancel={() => revOn(false)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') revOn(true);
            }}
            onKeyUp={() => revOn(false)}
            onContextMenu={(e) => e.preventDefault()}
            style={{
              flex: 1,
              padding: '10px 0',
              borderRadius: 10,
              border: '1px solid rgba(255,120,60,0.5)',
              background: rev ? 'rgba(255,110,50,0.25)' : 'transparent',
              color: `${ink}0.9)`,
              fontFamily: serif,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            Hold to rev
          </button>
          <Link
            href={DRIVE_HREF}
            style={{
              flex: 1,
              display: 'grid',
              placeItems: 'center',
              borderRadius: 10,
              background: GOLD,
              color: '#1a1208',
              fontSize: 13,
              textDecoration: 'none',
            }}
          >
            Drive ›
          </Link>
        </div>
      </aside>
    </div>
  );
}
