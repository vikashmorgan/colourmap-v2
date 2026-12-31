'use client';

/*
 * Drive (docs/specs/drive-game.md): the racing game grown from the Speed pieces. Six worlds (Salt
 * Flat, Coast Road, Canyon Race, Night Rain, Chinatown Run, Neon District), the red car or the hover
 * ship, weather. The engine (components/drive/engine.ts) draws and runs it; this is the quiet shell
 * round it: a speed in the corner, the run's time, a menu at the top right that slides a sheet in
 * from the right (components/drive/DriveMenu.tsx: Tracks, Garage, World, Settings), and the keys.
 */

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import DesignHud from '@/components/drive/DesignHud';
import DriveMenu, {
  isMenuTab,
  MENU_TAB_KEY,
  type MenuTab,
  Row,
} from '@/components/drive/DriveMenu';
import { DesignSpace } from '@/components/drive/design-space';
import { DriveEngine, type Hud, type IntroState } from '@/components/drive/engine';
import { PauseMenu, RaceResults, TitleScreen } from '@/components/drive/GameSheets';
import {
  BastardMarker,
  MissionCard,
  MissionLine,
  placeMarker,
  RadioPanel,
} from '@/components/drive/MarsHud';
import {
  AttackStrip,
  ColdFlash,
  Crosshair,
  FoundCard,
  GeigerColumn,
  MarsMap,
  RegionCard,
  Tally,
} from '@/components/drive/MarsWorldHud';
import { KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton, useMuted } from '@/components/keys/SoundButton';
import { useHintLine, useKeyName } from '@/components/keys/use-keys';
import type { AttackId } from '@/lib/art/mars-attacks';
import { MIRROR } from '@/lib/art/mirror';
import { saveMuted } from '@/lib/audio/sound-switch';

/** Mars's attack keys. */
const ATTACK_KEYS: Record<string, AttackId> = { '1': 'shark', '2': 'shot', '3': 'laser' };
const ATTACK_LABELS: Record<AttackId, string> = { shark: '1', shot: '2', laser: '3' };

import { ArsenalHud, EdgeFlash } from '@/components/drive/ArsenalHud';
import { BoostBar } from '@/components/drive/BoostBar';
import { unlockMarsAudio } from '@/components/drive/mars-sound';
import { PowersHud, PowerTree, useShortScreen, useTouchLayout } from '@/components/drive/PowersHud';
import RaceIntro from '@/components/drive/RaceIntro';
import { FutureGauge, TimerGauge } from '@/components/drive/Speedometer';
import TrackRing from '@/components/drive/TrackRing';
import ZoneTitle from '@/components/drive/ZoneTitle';
import { dressingFor, type Pos } from '@/lib/art/design-space';
import {
  controlsFromKeys,
  controlsFromTouches,
  DRIVE_KEYS,
  flightFromKeys,
  mergeControls,
} from '@/lib/art/drive';
import {
  type Design,
  isWorld,
  loadDesign,
  type Store,
  saveDesign,
  WORLDS,
  type WorldId,
} from '@/lib/art/drive-design';
import { WEAPON_NAME, type WeaponId } from '@/lib/art/pickups';
import type { RaceResult } from '@/lib/art/race-result';
import type { RadioMessage } from '@/lib/art/radio';
import {
  type Loadout,
  POWERS_KEY,
  type PowerId,
  parseLoadout,
  raise,
  SLOT_KEYS,
  type Slot,
} from '@/lib/art/ship-powers';
import { WEATHERS } from '@/lib/art/weather';
import { driveSound } from '@/lib/audio/drive-sound';
import { loadSoundPrefs, type SoundPrefs, saveSoundPrefs } from '@/lib/audio/drive-sound-map';

export const BACK_HREF = '/geometry-field?tab=experiment';
/** The track you raced last, so the ring opens on it. */
export const LAST_TRACK_KEY = 'drive.lastTrack';
/** The world the title plays behind its words. */
const TITLE_WORLD: WorldId = 'gold';
const WEATHER_IDS = WEATHERS.map((w) => w.id);

function storage(): Store | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

const quiet = 'rgba(255,248,240,';
const font = 'var(--font-serif), Georgia, serif';
/** The weapon charges' dots in the HUD, as their orbs in the gates (components/drive/gates-view.ts). */
const CHARGE_DOT: Record<WeaponId, string> = {
  shark: 'rgba(110,230,205,0.85)',
  shot: 'rgba(255,225,100,0.85)',
  laser: 'rgba(255,110,90,0.85)',
};

/** `standalone`: the game on its own site (app/play), with no links out to the rest of the app. */
export default function DriveGame({ standalone = false }: { standalone?: boolean } = {}) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<DriveEngine | null>(null);
  const keys = useRef(new Set<string>());
  const touches = useRef(new Map<number, number>());
  // The Handbrake button, held (touch or mouse).
  const handHeld = useRef(false);
  // The Boost button (touch screens), held: drives and boosts.
  const boostHeld = useRef(false);
  const [boosting, setBoosting] = useState(false);
  const [hand, setHand] = useState(false);
  const [world, setWorldState] = useState<WorldId>(WORLDS[0].id);
  const [design, setDesignState] = useState<Design>(() => loadDesign(null, WEATHER_IDS));
  const [panel, setPanel] = useState(false);
  // The menu's category (Tracks, Garage, World, Settings), remembered.
  const [tab, setTab] = useState<MenuTab>('tracks');
  // The track ring (docs/specs/drive-menus.md): the first screen, and from the menu.
  const [ring, setRing] = useState(true);
  // The title comes first, then the ring; the pause and the results are sheets over the game.
  const [title, setTitle] = useState(true);
  /** Opened from a link to a world (?world=…): straight in, past the title. */
  const linkedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const keyLine = useHintLine('drive');
  const nameOf = useKeyName('drive');
  const [results, setResults] = useState<RaceResult | null>(null);
  const sheetRef = useRef(false);
  // The race intro (flyover, grid, click to start, countdown), while it runs.
  const [intro, setIntro] = useState<IntroState | null>(null);
  const introRef = useRef(intro);
  introRef.current = intro;
  const [hud, setHud] = useState<Hud | null>(null);
  // The ship powers' skill tree (docs/specs/drive-powers.md), P or the Tree button.
  const [tree, setTree] = useState(false);
  // On a phone the powers are big round buttons low on the right, for the thumb.
  const touch = useTouchLayout();
  const short = useShortScreen();
  // On a touch screen the less-used controls (Mirror, the skill tree) sit behind one "⋯" button.
  const [more, setMore] = useState(false);
  const treeRef = useRef(tree);
  treeRef.current = tree;
  // Mars: the radio's latest line and the Red Bastard's marker (moved every frame, no render).
  const [radio, setRadio] = useState<RadioMessage | null>(null);
  const [map, setMap] = useState(false);
  // The rear-view mirror (lib/art/mirror.ts), R or the Mirror button.
  const [mirror, setMirror] = useState(false);
  const toggleMirror = useCallback(() => {
    setMirror(engineRef.current?.toggleMirror() ?? false);
  }, []);
  const markerRef = useRef<HTMLDivElement | null>(null);
  const muted = useMuted();
  /** The sound's volume, remembered on the device (lib/audio/drive-sound-map.ts). */
  const [sound, setSound] = useState<SoundPrefs>(() => loadSoundPrefs(null));
  const [hint, setHint] = useState(true);
  const [failed, setFailed] = useState(false);
  /** The design space is open (docs/specs/drive-tracks.md, "Design space"). */
  const [designing, setDesigning] = useState(false);
  const spaceRef = useRef<DesignSpace | null>(null);
  const panelRef = useRef(panel);
  panelRef.current = panel;
  // Sky Canyon flies as the City does (W S climb and dive, always cruising forward).
  const worldRef = useRef(world);
  worldRef.current = world;

  const pushControls = useCallback(() => {
    const w = window.innerWidth || 1;
    const xs = [...touches.current.values()].map((x) => x / w);
    const fromKeys =
      worldRef.current === 'sky' ? flightFromKeys(keys.current) : controlsFromKeys(keys.current);
    const touched = controlsFromTouches(xs);
    const c = mergeControls(
      fromKeys,
      boostHeld.current
        ? { ...touched, throttle: 1, boost: Math.max(touched.boost, 1) as 1 | 2 }
        : touched,
    );
    const handbrake = !!c.handbrake || handHeld.current;
    engineRef.current?.setControls({ ...c, handbrake });
    driveSound.controls({ boost: c.boost, handbrake, steer: c.steer });
  }, []);

  /** Chinatown Run and the Neon District wear their district's pieces (lib/art/design-space.ts). */
  const dress = useCallback((id: WorldId) => {
    const sp = spaceRef.current;
    if (!sp) return;
    const cells = dressingFor(id);
    sp.root.visible = cells.length > 0;
    if (cells.length) sp.setLayers(cells);
  }, []);

  const chooseWorld = useCallback(
    (id: WorldId) => {
      setWorldState(id);
      dress(id);
      if (id === 'sky') setHint(true);
      worldRef.current = id;
      engineRef.current?.setWorld(id);
      try {
        storage()?.setItem(LAST_TRACK_KEY, id);
      } catch {
        // Storage may be blocked: the ring then opens on the top track.
      }
      pushControls();
    },
    [pushControls, dress],
  );

  // The engine's own crossings (the lake's far gate into Nova City) change the world as the ring does.
  const chooseRef = useRef(chooseWorld);
  chooseRef.current = chooseWorld;

  const changeSound = useCallback((p: SoundPrefs) => {
    setSound(p);
    saveSoundPrefs(storage(), p);
    driveSound.setPrefs(p);
  }, []);

  const chooseTab = useCallback((t: MenuTab) => {
    setTab(t);
    try {
      storage()?.setItem(MENU_TAB_KEY, t);
    } catch {
      // Blocked storage: the menu opens on Tracks next time.
    }
  }, []);

  const changeDesign = useCallback((d: Design) => {
    setDesignState(d);
    saveDesign(storage(), d);
    engineRef.current?.setDesign(d);
  }, []);

  // The engine, the remembered design, and the world asked for in the address (?world=coast).
  useEffect(() => {
    const d = loadDesign(storage(), WEATHER_IDS);
    setDesignState(d);
    const prefs = loadSoundPrefs(storage());
    setSound(prefs);
    driveSound.setPrefs(prefs);
    const lastTab = storage()?.getItem(MENU_TAB_KEY);
    if (isMenuTab(lastTab)) setTab(lastTab);
    const asked = new URLSearchParams(window.location.search).get('world') ?? '';
    const last = storage()?.getItem(LAST_TRACK_KEY) ?? '';
    const first: WorldId = isWorld(asked) ? asked : isWorld(last) ? last : WORLDS[0].id;
    setWorldState(first);
    // A link to a world drives straight in; otherwise the ring comes first.
    if (isWorld(asked)) {
      setRing(false);
      setTitle(false);
      // The title's effect still runs once in this first commit (title is true until the next
      // render): it must not put the title's Golden Track on (2026-12-05).
      linkedRef.current = true;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    let engine: DriveEngine;
    let lastPickup: string | null = null;
    let lastPowers = storage()?.getItem(POWERS_KEY) ?? null;
    try {
      engine = new DriveEngine(canvas, {
        world: first,
        design: d,
        store: storage(),
        onHud: (h) => {
          setHud(h);
          driveSound.hud(h);
          // Through a gate: a soft rush of air and a warm swell for what it gave.
          if (h.pickup && !lastPickup) {
            driveSound.whoosh(0.8);
            driveSound.swell();
          }
          lastPickup = h.pickup ?? null;
          // The powers' mastery and ranks, kept on the device as they change.
          if (h.powers) {
            const kept = JSON.stringify(h.powers.loadout);
            if (kept !== lastPowers) {
              lastPowers = kept;
              storage()?.setItem(POWERS_KEY, kept);
            }
          }
        },
        onIntro: (s) => {
          setIntro(s);
          driveSound.intro(s);
        },
        onFinish: (r) => {
          setResults(r);
          driveSound.finish(r);
        },
        onRadio: setRadio,
        onCross: (id) => chooseRef.current(id),
        onMarker: (m) => placeMarker(markerRef.current, m),
        onFrame: (dt) => {
          const sp = spaceRef.current;
          const here = engineRef.current?.where();
          if (sp?.root.visible && here) sp.update(dt, here.track, here.s, here.ox, here.oy);
        },
      });
    } catch {
      setFailed(true);
      return;
    }
    engineRef.current = engine;
    engine.setPowers(parseLoadout(lastPowers));
    const space = new DesignSpace(engine.stage3d);
    space.root.visible = false;
    spaceRef.current = space;
    const cells = dressingFor(first);
    if (cells.length) {
      space.setLayers(cells);
      space.root.visible = true;
    }
    const fit = () => {
      engine.resize(window.innerWidth, window.innerHeight);
      space.setScale(1.5 * window.innerHeight * Math.min(window.devicePixelRatio || 1, 1.5));
    };
    fit();
    engine.start();
    window.addEventListener('resize', fit);
    const stopHint = window.setTimeout(() => setHint(false), 7000);
    return () => {
      window.removeEventListener('resize', fit);
      window.clearTimeout(stopHint);
      space.dispose();
      spaceRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // The title plays the Golden Track in the hover ship, driving itself on boost with fire at the
  // edges (docs/specs/drive-menus.md, "Title"); entering hands back your track and your ride.
  useEffect(() => {
    const e = engineRef.current;
    if (!e || !title) return;
    if (linkedRef.current) {
      linkedRef.current = false;
      return;
    }
    const d = loadDesign(storage(), WEATHER_IDS);
    e.setWorld(TITLE_WORLD);
    dress(TITLE_WORLD);
    e.setDesign({ ...d, flames: true, vehicle: { ...d.vehicle, [TITLE_WORLD]: 'ship' } });
    e.setTitleShot(true);
  }, [title, dress]);

  useEffect(() => {
    engineRef.current?.setPreview(panel || (ring && !title) || paused || results !== null);
  }, [panel, ring, title, paused, results]);

  // The race's sound (engine, wind, hiss) plays while you drive; the menus and sheets duck it.
  useEffect(() => {
    driveSound.setDriving(
      !panel && !ring && !title && !paused && results === null && !designing && !failed,
    );
  }, [panel, ring, title, paused, results, designing, failed]);
  useEffect(() => {
    driveSound.setVehicle(design.vehicle[world]);
  }, [design, world]);
  // The audio sleeps while the page is hidden and when the game is left.
  useEffect(() => {
    const vis = () => {
      if (document.hidden) driveSound.suspend();
      else if (driveSound.ready) driveSound.unlock();
    };
    document.addEventListener('visibilitychange', vis);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      driveSound.setDriving(false);
      driveSound.suspend();
    };
  }, []);
  sheetRef.current = title || paused || results !== null || designing;

  // The Garage category shows your ride on its own turntable: the game rests underneath meanwhile.
  const inGarage = panel && !ring && tab === 'garage';
  useEffect(() => {
    const e = engineRef.current;
    if (!e) return;
    if (inGarage) e.stop();
    else e.start();
  }, [inGarage]);

  const openRing = useCallback(() => {
    driveSound.tick();
    setPaused(false);
    setResults(null);
    setPanel(false);
    setIntro(null);
    setRing(true);
  }, []);

  const restart = useCallback(() => {
    driveSound.swell();
    setPaused(false);
    setResults(null);
    engineRef.current?.startIntro(true);
  }, []);

  /** The design space: the autopilot drives the chosen track while its elements are laid on it. */
  const openDesign = useCallback(() => {
    driveSound.swell();
    setRing(false);
    setPanel(false);
    setHint(false);
    setDesigning(true);
    engineRef.current?.setAutopilot(true);
    if (spaceRef.current) spaceRef.current.root.visible = true;
  }, []);
  const closeDesign = useCallback(() => {
    driveSound.tick();
    setDesigning(false);
    engineRef.current?.setAutopilot(false);
    dress(worldRef.current);
    setRing(true);
  }, [dress]);
  const showDesign = useCallback((p: Pos) => spaceRef.current?.set(p), []);

  const race = useCallback(() => {
    driveSound.swell();
    setRing(false);
    setPanel(false);
    setHint(true);
    engineRef.current?.startIntro();
  }, []);

  /** A key or click during the intro: skip the flyover, or start the countdown. True if used. */
  const introKey = useCallback(() => {
    const p = introRef.current?.phase;
    if (p === 'fly') engineRef.current?.skipIntro();
    else if (p === 'grid' || p === 'ready') engineRef.current?.launch();
    else return false;
    return true;
  }, []);

  // The keys: the City game's (arrows or WASD, Space, Shift), 1–6 for the worlds, R the mirror,
  // Backspace to restart, Esc.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      // A key is a gesture: the audio may start now.
      driveSound.unlock();
      unlockMarsAudio();
      // The title, pause and results sheets take their own keys first.
      if (sheetRef.current) return;
      if (k === 'escape' && treeRef.current) {
        setTree(false);
        return;
      }
      if (k === 'escape') {
        // Esc closes the menu; in the intro it goes back to the ring; driving, it pauses.
        if (panelRef.current) setPanel(false);
        else if (introRef.current) openRing();
        else setPaused(true);
        return;
      }
      if (e.target instanceof HTMLInputElement) return;
      // The open menu takes the arrows (categories and choices).
      if (panelRef.current && k.startsWith('arrow')) return;
      // During the intro any key moves it on; the driving keys are still held for the GO.
      if (introKey() && !DRIVE_KEYS.includes(k)) return;
      // On Mars the number keys 1 2 3 are its attacks, not a change of track.
      if (worldRef.current === 'mars' && ATTACK_KEYS[k]) {
        engineRef.current?.fireAttack(ATTACK_KEYS[k]);
        return;
      }
      const w = WORLDS.find((x) => x.key === k);
      if (w) {
        chooseWorld(w.id);
        return;
      }
      if (k === 'm') {
        // Mars's small map, on and off.
        setMap((v) => !v);
        return;
      }
      // Mars's attacks on the Red Bastard: 1 the Dust Sharks, 2 the shot, 3 the laser.
      const attack = ATTACK_KEYS[k];
      if (attack) {
        engineRef.current?.fireAttack(attack);
        return;
      }
      if (k === 'x') {
        // Fire the power picked (lib/art/arsenal.ts); with no rivals, a gate's weapon charge.
        if (!engineRef.current?.fireArm()) engineRef.current?.fireWeapon();
        return;
      }
      if (k === 'z') {
        engineRef.current?.switchArm();
        return;
      }
      // The ship's powers (lib/art/ship-powers.ts): J K L fire, T switches school, P the tree.
      const slot = SLOT_KEYS.indexOf(k as (typeof SLOT_KEYS)[number]);
      if (slot >= 0) {
        engineRef.current?.firePower(slot as Slot);
        return;
      }
      if (k === 't') {
        engineRef.current?.switchSchool();
        return;
      }
      if (k === 'p') {
        setTree((v) => !v);
        return;
      }
      if ((k === 'q' || k === 'e') && worldRef.current !== 'sky') {
        // The moves (lib/art/drive-moves.ts): Q pushes left, E right; twice quickly, a roll.
        e.preventDefault();
        if (!e.repeat) engineRef.current?.move(k === 'q' ? 1 : -1);
        setHint(false);
        return;
      }
      if (k === 'c') {
        // The camera: chase, high, sky (lib/art/camera-modes.ts).
        engineRef.current?.cycleCamera();
        return;
      }
      if (k === 'r') {
        // The rear-view mirror (2026-12-05: "yes Use R"; restart moved to Backspace).
        if (!e.repeat) toggleMirror();
        return;
      }
      if (k === 'backspace') {
        // A restart goes straight to the grid.
        e.preventDefault();
        restart();
        return;
      }
      if (DRIVE_KEYS.includes(k)) {
        e.preventDefault();
        keys.current.add(k);
        setHint(false);
        pushControls();
      }
    };
    const up = (e: KeyboardEvent) => {
      keys.current.delete(e.key.toLowerCase());
      pushControls();
    };
    const blur = () => {
      keys.current.clear();
      touches.current.clear();
      handHeld.current = false;
      boostHeld.current = false;
      setBoosting(false);
      setHand(false);
      pushControls();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [chooseWorld, pushControls, introKey, openRing, restart, toggleMirror]);

  // Touch: hold the left or right of the screen to steer; any touch drives; two fingers boost.
  const onPointer = (e: React.PointerEvent) => {
    if (e.type === 'pointerdown') unlockMarsAudio();
    if (e.pointerType !== 'touch') return;
    if (e.type === 'pointerdown' || e.type === 'pointermove')
      touches.current.set(e.pointerId, e.clientX);
    else touches.current.delete(e.pointerId);
    setHint(false);
    pushControls();
  };

  const kind = design.vehicle[world];

  return (
    <div
      data-testid="drive"
      style={{
        position: 'fixed',
        inset: 0,
        background: '#08060a',
        overflow: 'hidden',
        touchAction: 'none',
        userSelect: 'none',
      }}
      onPointerDownCapture={() => driveSound.unlock()}
      onPointerDown={onPointer}
      onPointerMove={onPointer}
      onPointerUp={onPointer}
      onPointerCancel={onPointer}
    >
      <KeyMap game="drive" />
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
      />

      {/* The way out is the shared tab in this corner (components/GridMenu.tsx); Esc goes to Art. */}

      {/* The menu (2026-11-19: "the space garage should be accessible below the menu top right where
          the tracks can be chosen … make that menu smarter, open closed column, and the design
          options for racing also there"): one button naming the track; it opens a column with the
          tracks, the Garage and the Design rows. */}
      {!ring && !designing && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            driveSound.tick();
            setPanel((p) => !p);
          }}
          aria-expanded={panel}
          aria-label="Menu"
          style={{
            position: 'absolute',
            zIndex: 3,
            top: 10,
            right: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '7px 14px',
            borderRadius: 999,
            border: `1px solid ${quiet}${panel ? 0.4 : 0.18})`,
            background: panel ? 'rgba(14,10,14,0.78)' : 'rgba(14,10,14,0.35)',
            backdropFilter: 'blur(6px)',
            cursor: 'pointer',
            fontFamily: font,
            fontSize: 12,
            color: `${quiet}0.85)`,
          }}
        >
          <span aria-hidden="true" style={{ display: 'grid', gap: 2.5 }}>
            {[0, 1, 2].map((k) => (
              <span key={k} style={{ width: 12, height: 1.2, background: `${quiet}0.7)` }} />
            ))}
          </span>
          <span>{WORLDS.find((w) => w.id === world)?.name}</span>
          <span
            aria-hidden="true"
            style={{
              fontSize: 9,
              color: `${quiet}0.5)`,
              transform: panel ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.2s',
            }}
          >
            ▼
          </span>
        </button>
      )}

      {hud && !ring && !designing && (
        <div
          data-testid="drive-hud"
          data-layout={touch ? 'touch' : undefined}
          style={{
            position: 'absolute',
            left: 16,
            // On a phone the site's bar covers the bottom 44px; on its side the gauge shrinks.
            bottom: touch ? 52 : 14,
            fontFamily: font,
            color: `${quiet}0.7)`,
            pointerEvents: 'none',
            transform: touch && short ? 'scale(0.8)' : undefined,
            transformOrigin: 'left bottom',
          }}
        >
          {design.gauge === 'future' ? (
            <FutureGauge speed={hud.speed} gear={hud.gear ?? 1} revs={hud.revs ?? 0} />
          ) : design.gauge === 'timer' ? (
            <TimerGauge speed={hud.speed} gear={hud.gear ?? 1} revs={hud.revs ?? 0} />
          ) : (
            <div style={{ fontSize: 22, lineHeight: 1 }}>
              {hud.speed}
              <span style={{ fontSize: 9, marginLeft: 4, color: `${quiet}0.4)` }}>km/h</span>
              {hud.gear !== undefined && (
                <span style={{ fontSize: 10, marginLeft: 8, color: `${quiet}0.5)` }}>
                  gear {hud.gear}
                </span>
              )}
            </div>
          )}
          {!touch && hud.boost && <BoostBar level={hud.boost.level} dry={hud.boost.dry} />}
          {!touch && (hud.time || hud.best) && (
            <div
              style={{
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontVariantNumeric: 'tabular-nums',
                fontSize: 11,
                marginTop: 4,
                color: `${quiet}0.5)`,
              }}
            >
              {hud.time && (
                <span style={{ color: hud.record ? `${quiet}0.9)` : undefined }}>{hud.time}</span>
              )}
              {hud.time && hud.best && !hud.running && <span> · </span>}
              {hud.best && !hud.running && <span>best {hud.best}</span>}
            </div>
          )}
          {hud.place != null && (
            <div
              style={{
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontVariantNumeric: 'tabular-nums',
                fontSize: 11,
                marginTop: 2,
                color: `${quiet}0.5)`,
              }}
            >
              <span style={{ color: hud.place === 1 ? 'rgba(255,200,110,0.95)' : undefined }}>
                P{hud.place}
              </span>{' '}
              / {hud.racers}
            </div>
          )}
          {!touch && hud.streak != null && (
            <div
              data-testid="drive-streak"
              style={{
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontVariantNumeric: 'tabular-nums',
                fontSize: 11,
                marginTop: 2,
                color: `${quiet}0.5)`,
              }}
            >
              close <span style={{ color: 'rgba(255,200,110,0.9)' }}>×{hud.streak}</span>
            </div>
          )}
          {!touch && hud.takedowns != null && (
            <div
              data-testid="drive-takedowns"
              style={{
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontVariantNumeric: 'tabular-nums',
                fontSize: 11,
                marginTop: 2,
                color: `${quiet}0.5)`,
              }}
            >
              takedowns <span style={{ color: 'rgba(255,200,110,0.9)' }}>{hud.takedowns}</span>
            </div>
          )}
          {world === 'mars' && <MissionLine mission={hud.mission ?? null} />}
          {hud.drift != null && (
            <div
              style={{
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontVariantNumeric: 'tabular-nums',
                fontSize: 11,
                marginTop: 2,
                color: `${quiet}0.5)`,
              }}
            >
              drift {hud.drift}
              {hud.combo != null && (
                <span style={{ color: 'rgba(255,200,110,0.9)' }}> ×{hud.combo.toFixed(1)}</span>
              )}
              {hud.combo == null && hud.driftBest != null && <span> · best {hud.driftBest}</span>}
            </div>
          )}
          {((hud.charges?.length ?? 0) > 0 || hud.pickup) && (
            <div
              data-testid="drive-charges"
              style={{
                fontSize: 11,
                marginTop: 4,
                color: `${quiet}0.5)`,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              {hud.charges?.map((c, i) => (
                <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span
                    style={{ width: 6, height: 6, borderRadius: 3, background: CHARGE_DOT[c] }}
                  />
                  {WEAPON_NAME[c]}
                </span>
              ))}
              {(hud.charges?.length ?? 0) > 0 && <span style={{ color: `${quiet}0.3)` }}>x</span>}
              {hud.pickup && (
                <span style={{ color: 'rgba(255,200,110,0.85)' }}>
                  {hud.pickup === 'booster' ? 'booster' : `+ ${WEAPON_NAME[hud.pickup]}`}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {hud?.shocked ? (
        <EdgeFlash count={hud.shocked} colour="rgba(90,190,255,0.6)" testId="drive-shocked" />
      ) : null}

      {hud?.arsenal && !ring && !failed && (
        <ArsenalHud
          {...hud.arsenal}
          onFire={() => engineRef.current?.fireArm()}
          onSwitch={() => engineRef.current?.switchArm()}
          bottom={hud.powers && touch ? (short ? 184 : 344) : 130}
        />
      )}

      {hud?.powers && !ring && !failed && !title && !designing && (
        <PowersHud
          {...hud.powers}
          touch={touch}
          onFire={(slot) => engineRef.current?.firePower(slot)}
          onSwitch={() => engineRef.current?.switchSchool()}
          onTree={() => setTree(true)}
        />
      )}
      {tree && hud?.powers && (
        <PowerTree
          loadout={hud.powers.loadout}
          touch={touch}
          onRaise={(p: PowerId) => {
            const l: Loadout = raise(hud.powers?.loadout ?? parseLoadout(null), p);
            engineRef.current?.setPowers(l);
          }}
          onClose={() => setTree(false)}
        />
      )}

      {world === 'mars' && !ring && !failed && (
        <>
          <BastardMarker ref={markerRef} />
          {!title && !paused && !results && <MissionCard mission={hud?.mission ?? null} />}
          {!title && <RadioPanel message={radio} />}
          {!title && !paused && <RegionCard region={hud?.mars?.region ?? null} />}
          {!title && !paused && <FoundCard name={hud?.mars?.news ?? null} />}
          <ColdFlash cold={hud?.mars?.cold ?? 0} />
          {!title && !paused && <Tally tally={hud?.mars?.tally} />}
          <GeigerColumn rad={hud?.mars?.rad ?? 0} live={!title && !paused} />
          {!title && !paused && hud?.attacks && (
            <>
              <AttackStrip attacks={hud.attacks} keys={ATTACK_LABELS} />
              <Crosshair
                aim={hud.attacks.aim}
                onFire={() => engineRef.current?.fireAttack('laser')}
              />
            </>
          )}
          {map && !title && <MarsMap where={hud?.mars ?? null} />}
        </>
      )}

      {hint && !failed && !ring && !intro && !paused && !results && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 112,
            textAlign: 'center',
            fontFamily: font,
            fontSize: 11,
            color: `${quiet}0.4)`,
            pointerEvents: 'none',
          }}
        >
          {touch
            ? 'Hold anywhere to drive · hold the left or right side to steer · Boost to go faster'
            : world === 'sky'
              ? `${nameOf('up')} ${nameOf('down')} climb and dive · ${nameOf('left')} ${nameOf('right')} turn · ${nameOf('pushRight')} faster · ${nameOf('pushLeft')} slower · ${nameOf('handbrake')} handbrake · ${nameOf('boost')} boost · ${nameOf('mirror')} mirror · ${nameOf('restart')} restart`
              : keyLine}
        </div>
      )}

      {!ring && !intro && !paused && !results && !designing && <ZoneTitle zone={hud?.zone} />}

      {intro && !ring && !failed && <RaceIntro state={intro} world={world} onClick={introKey} />}

      {title && !failed && (
        <TitleScreen
          onEnter={() => {
            driveSound.swell();
            const e = engineRef.current;
            e?.setTitleShot(false);
            e?.setDesign(design);
            chooseWorld(worldRef.current);
            setTitle(false);
          }}
        />
      )}

      {paused && !failed && (
        <PauseMenu
          world={world}
          onResume={() => {
            driveSound.tick();
            setPaused(false);
          }}
          onRestart={restart}
          onTracks={openRing}
          onLeave={() => router.push(BACK_HREF)}
        />
      )}

      {results && !failed && (
        <RaceResults world={world} result={results} onAgain={restart} onTracks={openRing} />
      )}

      {ring && !title && !failed && (
        <TrackRing
          current={world}
          onPick={chooseWorld}
          onRace={race}
          onClose={race}
          onDesign={openDesign}
        />
      )}

      {designing && !failed && (
        <DesignHud
          trackName={WORLDS.find((w) => w.id === world)?.name ?? ''}
          world={world}
          onShow={showDesign}
          onClose={closeDesign}
        />
      )}

      {failed && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            fontFamily: font,
            fontSize: 13,
            color: `${quiet}0.5)`,
          }}
        >
          This game needs WebGL.
        </div>
      )}

      {!ring && !intro && !title && !paused && !results && !designing && (
        <button
          type="button"
          aria-label="Handbrake: hold it and turn to drift"
          aria-pressed={hand}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            handHeld.current = true;
            setHand(true);
            setHint(false);
            pushControls();
          }}
          onPointerUp={() => {
            handHeld.current = false;
            setHand(false);
            pushControls();
          }}
          onPointerCancel={() => {
            handHeld.current = false;
            setHand(false);
            pushControls();
          }}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            bottom: 64,
            padding: '10px 16px',
            borderRadius: 999,
            border: `1px solid ${quiet}${hand ? 0.6 : 0.22})`,
            background: hand ? 'rgba(255,190,100,0.22)' : 'rgba(14,10,14,0.25)',
            cursor: 'pointer',
            fontFamily: font,
            fontSize: 12,
            color: `${quiet}${hand ? 0.95 : 0.6})`,
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
          Handbrake
        </button>
      )}

      {touch && !ring && !intro && !title && !paused && !results && !designing && (
        <button
          type="button"
          aria-label="Boost: hold it to drive faster"
          aria-pressed={boosting}
          data-testid="drive-boost-button"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            boostHeld.current = true;
            setBoosting(true);
            setHint(false);
            pushControls();
          }}
          onPointerUp={() => {
            boostHeld.current = false;
            setBoosting(false);
            pushControls();
          }}
          onPointerCancel={() => {
            boostHeld.current = false;
            setBoosting(false);
            pushControls();
          }}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            position: 'absolute',
            // Under the left thumb: beside the gauge on its side, above it upright.
            left: short ? 140 : 24,
            bottom: short ? 56 : 252,
            overflow: 'hidden',
            padding: 0,
            width: 64,
            height: 64,
            borderRadius: '50%',
            border: `2px solid rgba(255,180,90,${boosting ? 0.95 : 0.6})`,
            background: boosting ? 'rgba(255,150,60,0.35)' : 'rgba(14,10,14,0.45)',
            boxShadow: boosting ? '0 0 20px rgba(255,150,60,0.6)' : 'none',
            cursor: 'pointer',
            fontFamily: font,
            fontSize: 13,
            fontWeight: 700,
            color: 'rgba(255,214,160,0.95)',
            touchAction: 'none',
            userSelect: 'none',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          {/* The tank fills the button from below (on a phone it replaces the bar under the speed). */}
          {hud?.boost && (
            <>
              <meter
                aria-label="Boost"
                min={0}
                max={100}
                value={Math.round(Math.max(0, Math.min(1, hud.boost.level)) * 100)}
                style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
              />
              <span
                aria-hidden
                data-testid="drive-boost-fill"
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: `${Math.max(0, Math.min(1, hud.boost.level)) * 100}%`,
                  background: hud.boost.dry ? 'rgba(255,170,90,0.12)' : 'rgba(255,150,60,0.28)',
                  transition: 'height 0.12s linear',
                }}
              />
            </>
          )}
          <span style={{ position: 'relative', opacity: hud?.boost?.dry ? 0.5 : 1 }}>Boost</span>
        </button>
      )}

      {touch && !ring && !intro && !title && !paused && !results && !designing && (
        <MoreMenu
          open={more}
          onToggle={() => setMore((m) => !m)}
          mirror={mirror}
          onMirror={() => {
            toggleMirror();
            setMore(false);
          }}
          onTree={
            hud?.powers
              ? () => {
                  setTree(true);
                  setMore(false);
                }
              : undefined
          }
        />
      )}

      {!touch && !ring && !intro && !title && !paused && !results && !designing && (
        <button
          type="button"
          aria-label={`Rear-view mirror (${nameOf('mirror')})`}
          aria-pressed={mirror}
          data-testid="drive-mirror-button"
          onPointerDown={(e) => {
            e.stopPropagation();
            toggleMirror();
          }}
          style={{
            position: 'absolute',
            left: 'calc(50% + 70px)',
            bottom: 64,
            padding: '10px 14px',
            borderRadius: 999,
            border: `1px solid ${quiet}${mirror ? 0.5 : 0.22})`,
            background: 'rgba(14,10,14,0.25)',
            cursor: 'pointer',
            fontFamily: font,
            fontSize: 12,
            color: `${quiet}${mirror ? 0.9 : 0.6})`,
            userSelect: 'none',
          }}
        >
          Mirror
        </button>
      )}

      {!touch && !ring && !intro && !title && !paused && !results && !designing && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            left: 'calc(50% + 148px)',
            bottom: 64,
            display: 'flex',
            gap: 8,
          }}
        >
          <KeysButton
            onClick={() => setPaused(true)}
            style={{
              padding: '10px 14px',
              borderRadius: 999,
              border: `1px solid ${quiet}0.22)`,
              background: 'rgba(14,10,14,0.25)',
              cursor: 'pointer',
              fontFamily: font,
              fontSize: 12,
              color: `${quiet}0.6)`,
            }}
          />
          <SoundButton
            style={{
              padding: '10px 14px',
              borderRadius: 999,
              border: `1px solid ${quiet}0.22)`,
              background: 'rgba(14,10,14,0.25)',
              cursor: 'pointer',
              fontFamily: font,
              fontSize: 12,
              color: `${quiet}0.6)`,
            }}
          />
        </div>
      )}

      {mirror && !ring && !title && !paused && !results && (
        <div
          aria-hidden
          data-testid="drive-mirror"
          style={{
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            top: MIRROR.TOP,
            width: `min(${MIRROR.MAX}px, ${MIRROR.SHARE * 100}%)`,
            aspectRatio: String(MIRROR.ASPECT),
            borderRadius: 3,
            border: `1px solid ${quiet}0.35)`,
            boxShadow: '0 10px 28px rgba(0,0,0,0.45), 0 2px 6px rgba(0,0,0,0.35)',
            pointerEvents: 'none',
          }}
        />
      )}

      {panel && !ring && (
        <DriveMenu
          world={world}
          design={design}
          kind={kind}
          tab={tab}
          onTab={chooseTab}
          onChange={changeDesign}
          standalone={standalone}
          onWorld={chooseWorld}
          onRing={() => {
            setPanel(false);
            setRing(true);
          }}
          settingsExtra={
            <>
              <Row
                label="Sound"
                items={[
                  { id: 'on', name: 'Sound on' },
                  { id: 'off', name: 'Muted' },
                ]}
                current={muted ? 'off' : 'on'}
                pick={(id) => saveMuted(id === 'off')}
              />
              <label
                style={{
                  display: 'grid',
                  gap: 8,
                  fontSize: 9,
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  color: `${quiet}0.4)`,
                  opacity: muted ? 0.5 : 1,
                }}
              >
                Volume
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(sound.volume * 100)}
                  aria-label="Volume"
                  onChange={(e) => changeSound({ volume: Number(e.target.value) / 100 })}
                  onPointerUp={() => driveSound.tick()}
                  style={{ width: 180, maxWidth: '100%', accentColor: '#e2b04a' }}
                />
              </label>
            </>
          }
        />
      )}
    </div>
  );
}

/** On a touch screen: one quiet "⋯" button beside the Handbrake, opening the less-used controls
 * (the rear-view mirror and the skill tree) so the road stays calm. Taps here never steer. */
function MoreMenu({
  open,
  onToggle,
  mirror,
  onMirror,
  onTree,
}: {
  open: boolean;
  onToggle: () => void;
  mirror: boolean;
  onMirror: () => void;
  onTree?: () => void;
}) {
  const item = {
    display: 'block',
    width: '100%',
    padding: '8px 16px',
    border: 'none',
    background: 'transparent',
    textAlign: 'left' as const,
    whiteSpace: 'nowrap' as const,
    cursor: 'pointer',
    fontFamily: font,
    fontSize: 14,
    color: `${quiet}0.85)`,
  };
  const stop = (fn: () => void) => (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    fn();
  };
  return (
    <div
      data-testid="drive-more"
      style={{ position: 'absolute', left: 'calc(50% + 70px)', bottom: 64 }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {open && (
        <div
          role="menu"
          style={{
            position: 'absolute',
            left: 0,
            bottom: 48,
            padding: '4px 0',
            borderRadius: 12,
            border: `1px solid ${quiet}0.22)`,
            background: 'rgba(14,10,14,0.82)',
            backdropFilter: 'blur(6px)',
          }}
        >
          {onTree && (
            <button
              type="button"
              role="menuitem"
              data-testid="drive-more-tree"
              onPointerDown={stop(onTree)}
              style={item}
            >
              Skill tree
            </button>
          )}
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={mirror}
            data-testid="drive-mirror-button"
            onPointerDown={stop(onMirror)}
            style={item}
          >
            Mirror {mirror ? '· on' : ''}
          </button>
          <SoundButton style={item} />
        </div>
      )}
      <button
        type="button"
        aria-label="More controls"
        aria-expanded={open}
        data-testid="drive-more-button"
        onPointerDown={stop(onToggle)}
        style={{
          padding: '10px 14px',
          borderRadius: 999,
          border: `1px solid ${quiet}${open ? 0.5 : 0.22})`,
          background: 'rgba(14,10,14,0.25)',
          cursor: 'pointer',
          fontFamily: font,
          fontSize: 12,
          lineHeight: 1,
          color: `${quiet}0.6)`,
          touchAction: 'none',
          userSelect: 'none',
        }}
      >
        ⋯
      </button>
    </div>
  );
}
