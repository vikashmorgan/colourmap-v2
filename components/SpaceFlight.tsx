'use client';

/**
 * Space, the fleet battle (docs/specs/drive-space.md), at /geometry-field/space. Asked
 * 2026-12-19: "a sky in the night with like asteroid fields, maybe 2 big motherships and different
 * ships doing a battle", "the ability to lock on the target or not, maybe that's one of the key
 * elements". The scene is components/space/scene.ts, the rules lib/art/space.ts; here: the
 * controls (keys, the thumb stick, Fire, Boost, Lock), the small panel, the lock marker and the
 * design space (right and left: the categories; up and down: their variations).
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { useHintLine, useKeyName } from '@/components/keys/use-keys';
import BikeGarage from '@/components/ride/BikeGarage';
import RacerChoice from '@/components/ride/RacerChoice';
import RideChoice from '@/components/ride/RideChoice';
import { Cockpit } from '@/components/space/Cockpit';
import { IntelReticle } from '@/components/space/IntelReticle';
import LaunchRush, { endRush, rushing } from '@/components/space/LaunchRush';
import PitStop from '@/components/space/PitStop';
import type { PitLook } from '@/components/space/pit-view';
import { FlameTank, RallyBar, RallyCard, RallyFilm, SHADE } from '@/components/space/RallyHud';
import { ShipPaint, type ShipPart } from '@/components/space/ShipPaint';
import { type LockMark, SpaceScene, type SpaceStatus } from '@/components/space/scene';
import { loadMusic, loadMuted, type MusicChoice, nextMusic } from '@/components/space/sound';
import { WeaponRings } from '@/components/space/WeaponRings';
import { useHere } from '@/components/WaitFor';
import type { Tune } from '@/lib/art/bike-tune';
import { loadDesign, shipParts } from '@/lib/art/drive-design';
import { FIGHTS_HREF } from '@/lib/art/fights';
import { teamOf } from '@/lib/art/race-teams';
import { type RaceTrack, TRACKS } from '@/lib/art/race-track';
import { bikeFor, loadRacer, type RacerId, rideOf } from '@/lib/art/racers';
import {
  type BattleEvent,
  type CrewId,
  eventNote,
  type ModId,
  PARTS,
  type PartId,
  PLAYER_HP,
  traitsOf,
  type WeaponId,
} from '@/lib/art/space';
import { DEFAULT_MODS, SHIELD_MAX, validMods, wreckLine } from '@/lib/art/space-arms';
import {
  moveCategory,
  moveOption,
  optionIndex,
  optionName,
  parseSpaceDesign,
  SPACE_CATEGORIES,
  SPACE_DESIGN_KEY,
  type SpaceDesign,
} from '@/lib/art/space-design';
import { CREW } from '@/lib/art/space-mission';
import { type ShipLook, shipLook } from '@/lib/art/space-paint';
import { RALLY_RIDES, type RallyRide, type RallyStatus } from '@/lib/art/space-rally';
import { MARS_ASK, RACES_HREF, ROAM_HREF } from '@/lib/art/space-robots';
import { standStill } from '@/lib/art/stand-still';
import { WEATHERS } from '@/lib/art/weather';
import { tap } from '@/lib/hooks/tap';
import { useHold } from '@/lib/hooks/use-hold';

export const DRIVE_HREF = '/geometry-field/drive';
const ink = 'rgba(245,236,220,';
const RED = '#e0442a';
const GOLD = '#C4A060';
/** The aim's light red: the reticle and its marks run from RED to this (asked 2026-12-21: "all in
 * red or light dégradé"). */
const LIGHT_RED = '#ff9a80';
/** The lock while your stasis holds the pirate in it: the pale violet of the lightning. */
const STRUCK = '#e0d4ff';
/** The shield bar's pale amber (the shell round your ship is the same amber). */
const SHIELD_TONE = '#f6c978';
/** Within this many metres of a mission target the ship's reticle closes round it. */
const GOAL_NEAR = 700;
const serif = 'var(--font-serif), Georgia, serif';

/** What the Music switch says for each choice. */
const MUSIC_LABEL: Record<MusicChoice, string> = {
  pulse: 'Music: Pulse',
  drift: 'Music: Drift',
  off: 'Music off',
};
/** How far the thumb moves for a full turn (px). */
export const STICK_REACH = 56;
/** How far the lock marker stays from the screen's edges (px). */
export const MARK_EDGE = 64;

const START: SpaceStatus = {
  hp: PLAYER_HP,
  shield: SHIELD_MAX,
  kills: 0,
  phase: 'fight',
  lockOn: true,
  allies: 0,
  pirates: 0,
  ember: 1,
  raider: 1,
  weapon: 'lasers',
  chasers: 0,
  stage: 'escorts',
  left: 9,
  parts: { engine: true, wings: true, guns: true },
  heat: 0,
  overcharge: 0,
  docked: false,
  mods: { ...DEFAULT_MODS },
  view: 'chase',
  jammed: false,
  drive: false,
  wing: 0,
  wingCool: 0,
  speed: 0,
  race: null,
  film: null,
  finale: null,
  falling: false,
  leaving: false,
  landing: false,
  charge: 0,
  inWave: 0,
  boarders: 0,
};

/** Where your gun choices are kept on this device. */
export const MODS_KEY = 'drive.space.mods';

/** Your gun choices saved on this device (the defaults when none or broken). */
export function loadMods(): Record<WeaponId, ModId> {
  try {
    const raw = storage()?.getItem(MODS_KEY);
    const x = raw ? JSON.parse(raw) : null;
    return validMods(x) ? x : { ...DEFAULT_MODS };
  } catch {
    return { ...DEFAULT_MODS };
  }
}

/** The ship menu's choices: the Your ship category's variations. */
export const SHIP_CHOICES = SPACE_CATEGORIES.find((c) => c.id === 'ship')?.options ?? [];

/** How long one radio line stays, and how many may wait behind it. */
export const RADIO_MS = 4500;
export const RADIO_QUEUE = 3;

/** The panel's line for the mission's step. */
export function stageLine(s: Pick<SpaceStatus, 'stage' | 'left'>): string {
  if (s.stage === 'escorts') return `Escort guns and towers left: ${s.left}`;
  if (s.stage === 'turrets') return `Destroyer guns and towers left: ${s.left}`;
  if (s.stage === 'core') return 'Core open: hit the pirate mothership';
  return 'Pirate mothership down';
}

/** A button that would help you right now: aliens are on your hull (lib/art/boarders.ts). */
export const CALLED: CSSProperties = {
  border: '1px solid #ffd58a',
  background: 'rgba(190,100,30,0.7)',
  boxShadow: '0 0 28px rgba(255,170,70,0.75)',
  fontWeight: 700,
};
/** Two taps of the same turn key within this many ms make a barrel roll. */
export const DOUBLE_TAP_MS = 260;

/** How a note looks: a plain line, a kill streak, a warning, or a race's big count. */
export type NoteTone = 'plain' | 'streak' | 'warn' | 'count';
export const toneOf = (e: BattleEvent): NoteTone =>
  e.type === 'streak'
    ? 'streak'
    : e.type === 'chased' || (e.type === 'mine' && e.you)
      ? 'warn'
      : e.type === 'rally' && (e.what === 'count' || e.what === 'go')
        ? 'count'
        : 'plain';

/** The thumb's offset from where it went down, as a stick: -1..1 each way (up is +climb). */
export function stickOf(dx: number, dy: number, reach = STICK_REACH) {
  const clamp = (v: number) => Math.max(-1, Math.min(1, v / reach));
  return { turn: clamp(dx), climb: clamp(-dy) };
}

/** The line over the battle when it is over, or null while it runs; `downs` picks the wreck line
 * (a different one each time you are down). */
export function verdict(s: SpaceStatus, downs = 0): string | null {
  if (s.phase === 'won') return 'The pirate mothership is down. Victory.';
  if (s.phase === 'down') return s.hp <= 0 ? wreckLine(downs) : 'The Ember carrier is lost.';
  return null;
}

/** Which keys steer, fire and boost. */
const KEYS: Record<string, 'left' | 'right' | 'up' | 'down' | 'fire' | 'boost'> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'fire',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
};

export function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Keeps your gun choices on this device. */
export function saveMods(m: Record<WeaponId, ModId>) {
  try {
    storage()?.setItem(MODS_KEY, JSON.stringify(m));
  } catch {
    // Storage full or off: the choices last for this visit only.
  }
}

/** The space design saved on this device. */
export function loadSpaceDesign(): SpaceDesign {
  try {
    const raw = storage()?.getItem(SPACE_DESIGN_KEY);
    return parseSpaceDesign(raw ? JSON.parse(raw) : null);
  } catch {
    return parseSpaceDesign(null);
  }
}

export function saveSpaceDesign(d: SpaceDesign) {
  try {
    storage()?.setItem(SPACE_DESIGN_KEY, JSON.stringify(d));
  } catch {
    // Storage blocked: the design lasts this visit.
  }
}

/** `fights`: opened as Space Combat (docs/specs/drive-fights.md), straight into the battle. */
export default function SpaceFlight({ fights = false }: { fights?: boolean }) {
  const here = useHere();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SpaceScene | null>(null);
  const held = useRef(new Set<string>());
  const lastTap = useRef({ key: '', at: 0 });
  const stickRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const [status, setStatus] = useState<SpaceStatus>(START);
  const [mark, setMark] = useState<Pick<LockMark, 'name' | 'range' | 'hull' | 'id' | 'stun'>>({
    name: '',
    range: 0,
    hull: 1,
    id: -1,
    stun: null,
  });
  const [touch, setTouch] = useState(false);
  const keyLine = useHintLine('space');
  const nameOf = useKeyName('space');
  /** Times you have been wrecked (each picks the next wreck line). */
  const [downs, setDowns] = useState(0);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState<{ text: string; n: number; tone: NoteTone } | null>(null);
  const clearNote = useCallback(() => setNote(null), []);
  const goalRef = useRef<HTMLDivElement>(null);
  const [goal, setGoal] = useState({ name: '', range: 0, near: false });
  const radioQueue = useRef<RadioLine[]>([]);
  const [radio, setRadio] = useState<RadioLine | null>(null);
  const nextRadio = useCallback(() => setRadio(radioQueue.current.shift() ?? null), []);
  /** The launch menu, open before you fly (asked 2026-12-19: "choose your ship in the little
   * menu"). */
  const [launching, setLaunching] = useState(!fights);
  /** Coming out of the mothership: the tunnel's light is still over everything. */
  const [rush, setRush] = useState(rushing);
  const launchingRef = useRef(launching);
  launchingRef.current = launching;
  /** The design space: open or not, the category shown, and the design. */
  const [designing, setDesigning] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [menu, setMenu] = useState(false);
  /** Turns the game's sound on or off, kept on this device (key M). */
  const toggleSound = () => {
    const s = sceneRef.current;
    if (!s) return;
    s.sound.start();
    s.sound.setMuted(!s.sound.muted);
    setSoundOn(!s.sound.muted);
  };
  const [music, setMusic] = useState<MusicChoice>('pulse');
  /** Steps the soundtrack: Pulse, Drift, off (its own switch: the effects stay as they are). */
  const stepMusic = () => {
    const s = sceneRef.current;
    if (!s) return;
    s.sound.start();
    const next = nextMusic(s.sound.musicChoice);
    s.sound.setMusic(next);
    setMusic(next);
  };
  const toggleSoundRef = useRef(toggleSound);
  toggleSoundRef.current = toggleSound;
  // Browsers only let sound start after a tap or a key: the first one starts it.
  useEffect(() => {
    setSoundOn(!loadMuted());
    setMusic(loadMusic());
    const wake = () => sceneRef.current?.sound.start();
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    return () => {
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, []);
  const [cat, setCat] = useState(0);
  const [design, setDesign] = useState<SpaceDesign>(() => parseSpaceDesign(null));
  const designRef = useRef({ designing, cat, design });
  designRef.current = { designing, cat, design };

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const query = new URLSearchParams(window.location.search);
    const asked = query.get(MARS_ASK);
    let scene: SpaceScene;
    try {
      const garage = loadDesign(
        storage(),
        WEATHERS.map((w) => w.id),
      );
      const saved = loadSpaceDesign();
      setDesign(saved);
      scene = new SpaceScene(canvas, {
        parts: shipParts(garage),
        design: saved,
        mods: loadMods(),
        straight: asked !== null,
      });
    } catch {
      setFailed(true);
      return;
    }
    sceneRef.current = scene;
    scene.onStatus = setStatus;
    // Launched from the mothership's pod: the ship is chosen, straight out of its gate.
    const out = rushing() || query.get('from') === 'hangar';
    if (out) {
      launchingRef.current = false;
      setLaunching(false);
      // Once the tunnel is on the screen, the light over it thins.
      scene.depart(() => {
        endRush();
        setRush(false);
      });
    }
    // A menu sent you straight to Mars: to one of its races, or to the fight over it.
    if (asked !== null) {
      launchingRef.current = false;
      setLaunching(false);
      const race = Object.values(TRACKS).find((t) => t.id === asked);
      if (race) {
        setStraight(true);
        setTrack(race.id);
        setRiding('choice');
        // At once: one picture of the fight in space would hold up the choice for as long as it takes.
        scene.cover(race.id);
      } else scene.flyMars();
      here();
    }
    if (launchingRef.current) scene.show('ship', true);
    let notes = 0;
    scene.onEvent = (e) => {
      if (e.type === 'wreck' && e.player) setDowns((n) => n + 1);
      const text = eventNote(e);
      if (text) setNote({ text, n: ++notes, tone: toneOf(e) });
      if (e.type === 'radio') {
        const line = { who: e.who, text: e.text, n: ++notes };
        setRadio((now) => {
          if (!now) return line;
          if (radioQueue.current.length < RADIO_QUEUE) radioQueue.current.push(line);
          return now;
        });
      }
    };
    let goalName = '';
    let goalRange = -1;
    scene.onGoal = (m) => {
      const el = goalRef.current;
      if (el) {
        el.style.display = m.visible ? 'block' : 'none';
        const x = Math.max(MARK_EDGE, Math.min(window.innerWidth - MARK_EDGE, m.x));
        const y = Math.max(MARK_EDGE + 60, Math.min(window.innerHeight - MARK_EDGE, m.y));
        el.style.transform = `translate(${x}px, ${y}px)`;
        el.style.opacity = m.edge ? '0.75' : '1';
      }
      const range = Math.round(m.range / 10) * 10;
      if (m.visible && (m.name !== goalName || range !== goalRange)) {
        goalName = m.name;
        goalRange = range;
        // Close to a target on a big ship, the ship's intelligence closes round it.
        setGoal({ name: m.name, range, near: !m.edge && m.range < GOAL_NEAR });
      }
    };
    let lastName = '';
    let lastRange = -1;
    let lastId = -1;
    let lastStun: LockMark['stun'] = null;
    scene.onMark = (m) => {
      const el = markRef.current;
      if (el) {
        el.style.display = m.visible ? 'block' : 'none';
        // Kept clear of the screen's edges so its label always reads.
        const x = Math.max(MARK_EDGE, Math.min(window.innerWidth - MARK_EDGE, m.x));
        const y = Math.max(MARK_EDGE + 60, Math.min(window.innerHeight - MARK_EDGE, m.y));
        el.style.transform = `translate(${x}px, ${y}px)`;
      }
      // Re-render the label only when what it says changes.
      const range = Math.round(m.range / 10) * 10;
      if (
        m.visible &&
        (m.name !== lastName || range !== lastRange || m.id !== lastId || m.stun !== lastStun)
      ) {
        lastName = m.name;
        lastRange = range;
        lastId = m.id;
        lastStun = m.stun;
        setMark({ name: m.name, range, hull: m.hull, id: m.id, stun: m.stun });
      }
    };
    const onResize = () => scene.resize(canvas.clientWidth, canvas.clientHeight);
    onResize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      scene.dispose();
      sceneRef.current = null;
    };
  }, [here]);

  useEffect(() => {
    const apply = () => {
      const s = sceneRef.current;
      if (!s) return;
      const h = held.current;
      s.pad.turn = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0);
      s.pad.climb = (h.has('up') ? 1 : 0) - (h.has('down') ? 1 : 0);
      // Racing, Down brakes as well as Space.
      s.pad.fire = h.has('fire') || (racingRef.current !== null && h.has('down'));
      s.pad.boost = h.has('boost');
    };
    const down = (e: KeyboardEvent) => {
      if (launchingRef.current) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          launchRef.current();
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') pickShipRef.current(1);
        else if (e.code === 'ArrowLeft' || e.code === 'KeyA') pickShipRef.current(-1);
        return;
      }
      const s = sceneRef.current;
      if (!s || landingRef.current) return;
      if (filmRef.current && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        s.endFilm();
        return;
      }
      if (finaleRef.current && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        s.endFinale();
        return;
      }
      if (racingRef.current) {
        // In the race only the wheel, the flame, the brake, the view and the sound answer.
        if (e.code === 'Escape') {
          s.endRally();
          return;
        }
        if (e.code === 'Enter' && racingRef.current === 'done') {
          s.startRally();
          return;
        }
        if (!KEYS[e.code] && e.code !== 'KeyV' && e.code !== 'KeyM') return;
      }
      if (designRef.current.designing) {
        const moves: Record<string, [number, number]> = {
          ArrowRight: [1, 0],
          ArrowLeft: [-1, 0],
          ArrowUp: [0, 1],
          ArrowDown: [0, -1],
        };
        const m = moves[e.code];
        if (m) {
          e.preventDefault();
          designMoveRef.current(...m);
        } else if (e.code === 'Escape' || e.code === 'KeyE') openDesignRef.current(false);
        return;
      }
      if (e.code === 'KeyE') {
        openDesignRef.current(true);
        return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        s.nextLock();
        return;
      }
      if (e.code === 'KeyL') {
        s.setLockOn(!s.battle.lockOn);
        return;
      }
      if (e.code === 'KeyR') {
        rollRef.current();
        return;
      }
      if (e.code === 'KeyQ') {
        s.nextWeapon();
        return;
      }
      if (e.code === 'KeyX') {
        s.nextMod();
        saveMods(s.battle.mods);
        return;
      }
      if (e.code === 'KeyF') {
        s.shockwave();
        return;
      }
      if (e.code === 'KeyV') {
        s.nextView();
        return;
      }
      if (e.code === 'KeyC') {
        s.callWing();
        return;
      }
      if (e.code === 'KeyM') {
        toggleSoundRef.current();
        return;
      }
      if ((e.code === 'Enter' || e.code === 'Backspace') && s.battle.phase !== 'fight') {
        s.reset();
        return;
      }
      const k = KEYS[e.code];
      if (!k) return;
      e.preventDefault();
      // A quick double tap left or right rolls that way.
      if ((k === 'left' || k === 'right') && !e.repeat && !racingRef.current) {
        const now = performance.now();
        const last = lastTap.current;
        if (last.key === k && now - last.at < DOUBLE_TAP_MS) {
          s.roll(k === 'right' ? 1 : -1);
          lastTap.current = { key: '', at: 0 };
        } else lastTap.current = { key: k, at: now };
      }
      held.current.add(k);
      apply();
    };
    const up = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (!k) return;
      held.current.delete(k);
      apply();
    };
    // Leaving the window lets go of every key: their keyup goes to the other window.
    const still = () => {
      held.current.clear();
      apply();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
    };
  }, []);

  /** Picks a ship in the launch menu: shown at once on the turntable, kept on this device. */
  const pickShip = (dir: number) => {
    const c = SPACE_CATEGORIES.findIndex((x) => x.id === 'ship');
    const next = moveOption(designRef.current.design, c, dir);
    setDesign(next);
    saveSpaceDesign(next);
    sceneRef.current?.setDesign(next);
    sceneRef.current?.show('ship', true);
  };
  /** Your ship's paint in the launch menu: shown at once, kept on this device. */
  const paintShip = (look: ShipLook) => {
    const next = { ...designRef.current.design, ...look };
    setDesign(next);
    saveSpaceDesign(next);
    sceneRef.current?.setDesign(next);
    sceneRef.current?.show('ship', true);
  };
  const closeMenu = () => {
    setLaunching(false);
    sceneRef.current?.show(null);
  };
  /** Out through the triangle gate, and into the fight. */
  const launch = () => {
    closeMenu();
    sceneRef.current?.depart();
  };
  /** The race begins with a choice: your ship or a hover bike, and who you are on it. */
  const [ride, setRide] = useState<RallyRide>('ship');
  const [riding, setRiding] = useState<'choice' | 'racer' | 'garage' | null>(null);
  const [racer, setRacer] = useState<RacerId>('you');
  const [track, setTrack] = useState<RaceTrack['id']>('rally');
  /** Sent here for a race: there is no fight behind the choice of your ride to go back to. */
  const [straight, setStraight] = useState(false);
  const router = useRouter();
  // While you choose, nothing of the game is seen: it makes Mars ready with all it has.
  useEffect(() => {
    if (!riding) return;
    sceneRef.current?.cover(track);
    return () => sceneRef.current?.cover(null);
  }, [riding, track]);
  // The battle stands still while you choose your racer and are in the garage.
  const parked = riding === 'racer' || riding === 'garage';
  useEffect(() => {
    if (!parked) return;
    standStill(true);
    return () => standStill(false);
  }, [parked]);
  const chooseRide = (which: RaceTrack['id']) => {
    setMenu(false);
    setTrack(which);
    setRiding('choice');
  };
  /** Down to Mars and onto the grid, from the launch menu or in the middle of a fight. */
  const race = (on: RallyRide = ride, which?: RaceTrack['id'], as = racer) => {
    setRiding(null);
    setStraight(false);
    setRide(on);
    setRacer(as);
    if (launchingRef.current) closeMenu();
    sceneRef.current?.startRally(on, which, as);
  };
  const pitMouth = useCallback(() => sceneRef.current?.pitMouth() ?? null, []);
  const tunePit = useCallback((tune: Tune) => sceneRef.current?.tunePit(tune), []);
  const lookPit = useCallback((look: PitLook) => sceneRef.current?.lookPit(look), []);
  const goOn = useCallback(() => sceneRef.current?.goOn(), []);
  const leaveRace = () => {
    setMenu(false);
    setNote(null);
    sceneRef.current?.endRally();
  };
  /** The fight over Mars, from the launch menu. */
  const flyMars = () => {
    closeMenu();
    sceneRef.current?.flyMars();
  };
  const pickShipRef = useRef(pickShip);
  pickShipRef.current = pickShip;
  const launchRef = useRef(launch);
  launchRef.current = launch;

  const openDesign = (on: boolean) => {
    // The stick's zone goes away while you design: a thumb still on it must not be waited for.
    stickRef.current = null;
    setStick(null);
    if (sceneRef.current) Object.assign(sceneRef.current.pad, { turn: 0, climb: 0 });
    setDesigning(on);
    sceneRef.current?.show(on ? SPACE_CATEGORIES[designRef.current.cat].id : null);
  };
  /** Right and left: the next category; up and down: its next variation (applied and kept). */
  const designMove = (dx: number, dy: number) => {
    const s = sceneRef.current;
    const { cat: c, design: d } = designRef.current;
    if (dx) {
      const next = moveCategory(c, dx);
      setCat(next);
      s?.show(SPACE_CATEGORIES[next].id);
    }
    if (dy) {
      const next = moveOption(d, c, dy);
      setDesign(next);
      saveSpaceDesign(next);
      s?.setDesign(next);
      s?.show(SPACE_CATEGORIES[c].id);
    }
  };

  const rollRef = useRef(() => {});
  const lastRoll = useRef(-1);
  const designMoveRef = useRef(designMove);
  designMoveRef.current = designMove;
  const openDesignRef = useRef(openDesign);
  openDesignRef.current = openDesign;

  const stickDown = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current) return;
    stickRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const stickMove = (e: PointerEvent<HTMLDivElement>) => {
    const st = stickRef.current;
    const s = sceneRef.current;
    if (!st || st.id !== e.pointerId || !s) return;
    const dx = e.clientX - st.x;
    const dy = e.clientY - st.y;
    const p = stickOf(dx, dy);
    s.pad.turn = p.turn;
    s.pad.climb = p.climb;
    setStick({ x: st.x, y: st.y, dx: p.turn * STICK_REACH, dy: -p.climb * STICK_REACH });
  };
  const stickUp = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current?.id !== e.pointerId) return;
    stickRef.current = null;
    setStick(null);
    if (sceneRef.current) {
      sceneRef.current.pad.turn = 0;
      sceneRef.current.pad.climb = 0;
    }
  };
  const fire = useHold((on) => {
    if (sceneRef.current) sceneRef.current.pad.fire = on;
  });
  const boost = useHold((on) => {
    if (sceneRef.current) sceneRef.current.pad.boost = on;
  });
  /** The Roll button and R: the way you are steering, else the other way from last time. */
  const roll = () => {
    const s = sceneRef.current;
    if (!s) return;
    const dir = s.pad.turn > 0.1 ? 1 : s.pad.turn < -0.1 ? -1 : -lastRoll.current;
    if (s.roll(dir)) lastRoll.current = dir;
  };
  rollRef.current = roll;

  const rally = status.race;
  const landingRef = useRef(false);
  landingRef.current = status.landing;
  const racingRef = useRef<RallyStatus['phase'] | null>(null);
  racingRef.current = rally?.phase ?? null;
  const filmRef = useRef(false);
  filmRef.current = !!status.film;
  const finaleRef = useRef(false);
  finaleRef.current = !!status.finale;
  const message = verdict(status, Math.max(0, downs - 1));
  // You are going down (or down): the screen is the fall, no buttons.
  const downed = status.hp <= 0 || status.phase === 'down';
  // Each ship has a hull of its own: full is full, for the light ones too.
  const hpN = Math.max(
    0,
    status.hp / (PLAYER_HP * traitsOf(design.ship === 'garage' ? 'manta' : design.ship).hull),
  );
  const pill = {
    border: `1px solid ${ink}0.35)`,
    background: 'rgba(28,20,14,0.55)',
    color: `${ink}0.92)`,
    fontFamily: serif,
    borderRadius: 999,
    cursor: 'pointer',
    touchAction: 'none' as const,
  };

  return (
    <main
      style={{
        position: 'fixed',
        inset: 0,
        background: '#0b0907',
        fontFamily: serif,
        color: `${ink}0.92)`,
        overflow: 'hidden',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        // Over the site's own bars and its round + button: the game has the whole screen.
        zIndex: 1300,
      }}
      // A long press never opens the phone's Copy / Select all menu over the controls.
      onContextMenu={(e) => e.preventDefault()}
    >
      <KeyMap game="space" />
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      <LaunchRush on={rush} arriving />
      {failed && (
        <p style={{ position: 'absolute', top: '45%', width: '100%', textAlign: 'center' }}>
          Space needs WebGL, which this browser does not have.
        </p>
      )}

      {/* Everything you steer and read by, hidden while you go down so the fall is a clean shot
          (asked 2026-12-21: "when it explodes … you don't need the buttons"), and while you choose
          your ship so nothing shows through the menu. */}
      <div
        data-testid="hud"
        style={{
          display:
            downed ||
            launching ||
            rush ||
            status.leaving ||
            status.landing ||
            status.film ||
            status.finale
              ? 'none'
              : 'contents',
        }}
      >
        {/* First, so the panel, the buttons and the menu all lie over its frame. */}
        {status.view === 'cockpit' && !designing && !message && (
          <Cockpit speed={status.speed} hull={hpN} jammed={status.jammed} />
        )}
        {/* The thumb stick: the left of the screen. */}
        {!designing && (
          <div
            data-testid="stick-zone"
            onPointerDown={stickDown}
            onPointerMove={stickMove}
            onPointerUp={stickUp}
            onPointerCancel={stickUp}
            style={{ position: 'absolute', left: 0, top: 64, bottom: 0, width: '58%' }}
          />
        )}
        {stick && (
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
        )}

        {note && rally?.phase !== 'done' && (
          <Note key={note.n} text={note.text} tone={note.tone} onDone={clearNote} />
        )}

        {/* The lock marker over the locked pirate (moved by the scene each frame). */}
        <div
          ref={markRef}
          data-testid="lock-mark"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            display: 'none',
            pointerEvents: 'none',
            willChange: 'transform',
          }}
        >
          <IntelReticle size={124} color={LIGHT_RED} lockKey={mark.id} />
          <div
            style={{
              position: 'absolute',
              left: -18,
              top: -18,
              width: 36,
              height: 36,
              // The diamond itself lights up while your stasis holds what is in it.
              border: `2px solid ${mark.stun ? STRUCK : RED}`,
              transform: 'rotate(45deg)',
              boxShadow: mark.stun
                ? `0 0 18px ${STRUCK}, inset 0 0 14px ${STRUCK}`
                : `0 0 8px ${RED}, inset 0 0 10px ${LIGHT_RED}66`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: -60,
              width: 120,
              bottom: 34,
              textAlign: 'center',
              lineHeight: 1.2,
              textShadow: '0 1px 3px rgba(11,9,7,0.9)',
            }}
          >
            <div style={{ fontSize: 12, letterSpacing: 2, color: LIGHT_RED }}>{mark.name}</div>
            {mark.stun && (
              <div data-testid="lock-stun" style={{ fontSize: 14, fontWeight: 700, color: STRUCK }}>
                {mark.stun === 'shock' ? 'Shocked' : 'Frozen'}
              </div>
            )}
          </div>
          <div style={{ position: 'absolute', left: -40, width: 80, top: 30, textAlign: 'center' }}>
            <div
              style={{
                height: 4,
                background: 'rgba(224,68,42,0.2)',
                borderRadius: 2,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${mark.hull * 100}%`,
                  height: '100%',
                  background: `linear-gradient(90deg, ${RED}, ${LIGHT_RED})`,
                }}
              />
            </div>
            <div style={{ fontSize: 12, marginTop: 4, color: LIGHT_RED }}>{mark.range} m</div>
          </div>
        </div>

        {/* The panel along the top. */}
        <div
          style={{
            position: 'absolute',
            top: 'calc(12px + env(safe-area-inset-top))',
            left: 12,
            right: 12,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            fontSize: 14,
          }}
        >
          {designing ? (
            <button
              type="button"
              aria-pressed
              onClick={() => openDesign(false)}
              style={{ ...pill, padding: '6px 12px', fontSize: 13 }}
            >
              Fly
            </button>
          ) : (
            <button
              type="button"
              aria-expanded={menu}
              onClick={() => setMenu((m) => !m)}
              style={{ ...pill, padding: '10px 16px', fontSize: 14 }}
            >
              Menu
            </button>
          )}
          {rally ? (
            <RallyBar race={rally} />
          ) : (
            <>
              <div style={{ display: 'grid', gap: 4, minWidth: 150 }}>
                <ShieldBar shield={status.shield} />
                <HullBar hp={status.hp} share={hpN} />
                <Parts parts={status.parts} docked={status.docked} />
                <div
                  data-testid="stage-line"
                  style={{
                    fontSize: 12,
                    color: GOLD,
                    textShadow: '0 0 5px rgba(24,12,4,0.95), 0 0 2px rgba(24,12,4,0.9)',
                  }}
                >
                  {stageLine(status)}
                  {status.overcharge > 0 && (
                    <span data-testid="overcharge" style={{ marginLeft: 12, color: '#ff9a50' }}>
                      Overcharged {status.overcharge} s
                    </span>
                  )}
                </div>
              </div>
              <span data-testid="kills" style={{ marginLeft: 'auto', fontSize: 13 }}>
                <strong style={{ fontSize: 16 }}>{status.kills}</strong> down
              </span>
            </>
          )}
        </div>
        {menu && !designing && (
          <fieldset
            aria-label="Menu"
            className="space-menu"
            style={{
              position: 'absolute',
              top: 'calc(96px + env(safe-area-inset-top))',
              left: 12,
              display: 'grid',
              gap: 8,
              padding: 12,
              margin: 0,
              minWidth: 0,
              borderRadius: 16,
              border: `1px solid ${ink}0.25)`,
              background: 'rgba(11,9,7,0.85)',
              zIndex: 2,
            }}
          >
            {/* On a phone held sideways one column would run off the screen. */}
            <style>{`@media (max-height: 480px) {
              .space-menu { grid-template-rows: repeat(3, auto); grid-auto-flow: column; }
            }`}</style>
            <Link
              href={fights ? FIGHTS_HREF : DRIVE_HREF}
              style={{ ...pill, padding: '6px 12px', textDecoration: 'none', fontSize: 13 }}
            >
              {fights ? 'All fights' : 'Space Race'}
            </Link>
            {!fights && (
              <Link
                href={ROAM_HREF}
                style={{ ...pill, padding: '6px 12px', textDecoration: 'none', fontSize: 13 }}
              >
                All places
              </Link>
            )}
            {rally ? (
              <button
                type="button"
                onClick={leaveRace}
                style={{ ...pill, padding: '6px 12px', fontSize: 13 }}
              >
                Leave the race
              </button>
            ) : (
              Object.values(TRACKS).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => chooseRide(t.id)}
                  style={{ ...pill, padding: '6px 12px', fontSize: 13 }}
                >
                  {t.name}
                </button>
              ))
            )}
            <KeysButton
              onClick={() => setMenu(false)}
              style={{ ...pill, padding: '6px 12px', fontSize: 13 }}
            />
            {!rally && (
              <button
                type="button"
                onClick={() => {
                  setMenu(false);
                  openDesign(true);
                }}
                style={{ ...pill, padding: '6px 12px', fontSize: 13 }}
              >
                Design
              </button>
            )}
            <button
              type="button"
              aria-pressed={soundOn}
              onClick={toggleSound}
              style={{ ...pill, padding: '6px 12px', fontSize: 13 }}
            >
              {soundOn ? 'Sound on' : 'Sound off'}
            </button>
            <button
              type="button"
              data-testid="music"
              aria-pressed={music !== 'off'}
              onClick={stepMusic}
              style={{ ...pill, padding: '6px 12px', fontSize: 13 }}
            >
              {MUSIC_LABEL[music]}
            </button>
            <button
              type="button"
              {...tap(() => sceneRef.current?.nextView())}
              aria-label={`View: ${status.view}`}
              style={{ ...pill, padding: '6px 12px', fontSize: 13 }}
            >
              View: {status.view === 'chase' ? 'Chase' : status.view === 'far' ? 'Far' : 'Cockpit'}
            </button>
            {!rally && (
              <button
                type="button"
                aria-pressed={status.lockOn}
                {...tap(() => sceneRef.current?.setLockOn(!status.lockOn))}
                style={{ ...pill, padding: '6px 12px', fontSize: 13 }}
              >
                {status.lockOn ? 'Lock on' : 'Lock off'}
              </button>
            )}
          </fieldset>
        )}
        {status.heat > 0.02 && !rally && (
          <div
            data-testid="heat"
            style={{
              position: 'absolute',
              top: 'calc(76px + env(safe-area-inset-top))',
              right: 12,
              width: 112,
              display: 'grid',
              gap: 4,
              fontSize: 12,
              color: status.heat > 0.7 ? RED : '#ff9a50',
              pointerEvents: 'none',
              textAlign: 'right',
            }}
          >
            <span>Supernova heat</span>
            <div style={{ height: 4, background: `${ink}0.15)`, borderRadius: 2 }}>
              <div
                style={{
                  width: `${Math.min(1, status.heat) * 100}%`,
                  height: '100%',
                  borderRadius: 2,
                  background: status.heat > 0.7 ? RED : '#ff9a50',
                }}
              />
            </div>
          </div>
        )}

        {radio && !designing && <Radio key={radio.n} line={radio} onDone={nextRadio} />}

        {/* The mission's target: a gold ring over it, or on the screen's edge toward it. */}
        <div
          ref={goalRef}
          data-testid="goal-mark"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            display: 'none',
            pointerEvents: 'none',
            willChange: 'transform',
          }}
        >
          {goal.near && !rally && <IntelReticle size={150} color={GOLD} lockKey={goal.name} />}
          <div
            style={{
              position: 'absolute',
              left: -14,
              top: -14,
              width: 28,
              height: 28,
              borderRadius: 999,
              border: `2px solid ${GOLD}`,
              boxShadow: `0 0 8px ${GOLD}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 18,
              left: -80,
              width: 160,
              textAlign: 'center',
              fontSize: rally ? 13 : 12,
              // Gold would be lost on the pale sand.
              color: rally ? '#F5ECDC' : GOLD,
              textShadow: rally ? SHADE : undefined,
              whiteSpace: 'nowrap',
            }}
          >
            {goal.name} {goal.range} m
          </div>
        </div>

        {!touch && !message && !designing && !rally?.pit && (
          <p
            style={{
              position: 'absolute',
              bottom: 12,
              width: '100%',
              textAlign: 'center',
              fontSize: 12,
              color: rally ? '#F5ECDC' : `${ink}0.55)`,
              textShadow: rally ? SHADE : undefined,
              margin: 0,
              pointerEvents: 'none',
            }}
          >
            {rally
              ? `${nameOf('left')} and ${nameOf('right')} steer · hold ${nameOf('up')}, let go to jump · ${nameOf('boost')} flame · ${nameOf('fire')} brake · ${nameOf('view')} view · Esc leave`
              : keyLine}
          </p>
        )}

        {rally && rally.phase !== 'done' && !rally.pit && (
          <div
            style={{
              position: 'absolute',
              right: 16,
              bottom: 'calc(28px + env(safe-area-inset-bottom))',
              display: 'grid',
              justifyItems: 'end',
              gap: 12,
            }}
          >
            <FlameTank tank={rally.tank} flow={rally.flow} />
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
              <button
                type="button"
                {...fire}
                style={{ ...pill, width: 78, height: 78, fontSize: 15 }}
              >
                Brake
              </button>
              <button
                type="button"
                {...boost}
                style={{
                  ...pill,
                  width: 104,
                  height: 104,
                  fontSize: 18,
                  borderColor: 'rgba(255,140,60,0.8)',
                  background: 'rgba(120,48,20,0.55)',
                }}
              >
                Flame
              </button>
            </div>
          </div>
        )}
        {!designing && !rally && (
          <>
            {/* Fire, Boost and Lock, bottom right for the thumb. Out of the way while you fall
                through a gate: they do nothing then, and on a phone they would cover your ship. */}
            <div
              data-testid="controls"
              style={{
                opacity: status.falling ? 0 : 1,
                visibility: status.falling ? 'hidden' : 'visible',
                transition: 'opacity 0.3s, visibility 0.3s',
                position: 'absolute',
                right: 16,
                bottom: 'calc(28px + env(safe-area-inset-bottom))',
                display: 'grid',
                justifyItems: 'end',
                gap: 12,
              }}
            >
              <WeaponRings
                weapon={status.weapon}
                mods={status.mods}
                onPick={(id) => sceneRef.current?.setWeapon(id)}
                onMod={(mod) => {
                  const s = sceneRef.current;
                  if (!s) return;
                  s.setMod(status.weapon, mod);
                  saveMods(s.battle.mods);
                }}
              />
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
                <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
                  <button
                    type="button"
                    {...tap(roll)}
                    style={{
                      ...pill,
                      width: 68,
                      height: 68,
                      fontSize: 14,
                      ...(status.boarders > 0 && status.parts.wings ? CALLED : {}),
                    }}
                  >
                    Roll
                  </button>
                  <button
                    type="button"
                    {...boost}
                    style={{
                      ...pill,
                      width: 78,
                      height: 78,
                      fontSize: 15,
                      ...(status.boarders > 0 && !status.parts.wings ? CALLED : {}),
                    }}
                  >
                    Boost
                  </button>
                </div>
                <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
                  <WaveButton
                    charge={status.charge}
                    near={status.inWave}
                    onPress={() => sceneRef.current?.shockwave()}
                  />
                  <button
                    type="button"
                    {...fire}
                    style={{
                      ...pill,
                      width: 104,
                      height: 104,
                      fontSize: 18,
                      borderColor: 'rgba(224,68,42,0.7)',
                      background: 'rgba(90,30,16,0.55)',
                    }}
                  >
                    Fire
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {riding === 'choice' && (
        <RideChoice
          title="Choose your ride"
          rides={RALLY_RIDES}
          on={ride === 'ship' ? 'ship' : 'bike'}
          onPick={(id) => {
            if (id === 'ship') return race('ship', track);
            setRacer(loadRacer());
            setRiding('racer');
          }}
          onBack={() => (straight ? router.push(RACES_HREF) : setRiding(null))}
        />
      )}
      {riding === 'racer' && (
        <RacerChoice
          racer={racer}
          onRace={(as) => race(rideOf(as), track, as)}
          onBike={(as) => {
            setRacer(as);
            setRiding('garage');
          }}
          leave={
            <button type="button" className="rb-pill" onClick={() => setRiding('choice')}>
              Back
            </button>
          }
        />
      )}
      {riding === 'garage' && (
        <BikeGarage
          bike={bikeFor(racer)}
          rider={racer}
          go="Race"
          onGo={(on) => race(on, track)}
          leave={
            <button type="button" className="rb-pill" onClick={() => setRiding('racer')}>
              Back
            </button>
          }
        />
      )}
      {rally && status.film && !status.landing && (
        <RallyFilm
          race={rally}
          says={status.film.says}
          touch={touch}
          onSkip={() => sceneRef.current?.endFilm()}
        />
      )}
      {rally?.pit && (
        <PitStop
          team={teamOf(racer)}
          first={rally.place === 1}
          tune={rally.tune}
          mouth={pitMouth}
          onTune={tunePit}
          onLook={lookPit}
          onGo={goOn}
        />
      )}
      {rally && status.finale === 'film' && (
        <RallyFilm
          race={rally}
          says={null}
          go="see the result"
          touch={touch}
          onSkip={() => sceneRef.current?.endFinale()}
        />
      )}
      {rally?.phase === 'done' && !status.finale && (
        <RallyCard race={rally} onAgain={() => race()} onLeave={leaveRace} />
      )}
      {message && !designing && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            background: 'rgba(11,9,7,0.45)',
          }}
        >
          <div style={{ textAlign: 'center', display: 'grid', gap: 16 }}>
            <p
              data-testid="verdict"
              style={
                status.phase === 'down' && status.hp <= 0
                  ? { fontSize: 32, margin: 0, letterSpacing: 8, fontWeight: 300 }
                  : { fontSize: 24, margin: 0 }
              }
            >
              {message}
            </p>
            <p style={{ fontSize: 14, margin: 0, color: `${ink}0.7)` }}>
              Pirates downed: {status.kills}
            </p>
            <button
              type="button"
              onClick={() => sceneRef.current?.reset()}
              style={{ ...pill, padding: '8px 24px', fontSize: 16, justifySelf: 'center' }}
            >
              Fly again
            </button>
          </div>
        </div>
      )}
      <AtomWait screen line="Down to Mars" done={!status.landing} />
      {launching && !failed && (
        <LaunchMenu
          ship={design.ship}
          look={shipLook(design)}
          onStep={pickShip}
          onPaint={paintShip}
          onPart={(part) => sceneRef.current?.showBack(part === 'reactors')}
          onSpin={(dx, dy, dt) => sceneRef.current?.spinShip(dx, dy, dt)}
          onLetGo={() => sceneRef.current?.letGoShip()}
          onLaunch={launch}
          onMars={flyMars}
          onRace={chooseRide}
        />
      )}

      {designing && (
        <DesignBar cat={cat} design={design} onMove={designMove} onDone={() => openDesign(false)} />
      )}
    </main>
  );
}

/**
 * The Shockwave, your special attack, over Fire. It fills as you shoot pirates down; full, it says
 * to get in close, then how many it would reach, and burns bright once it would strike.
 */
function WaveButton({
  charge,
  near,
  onPress,
}: {
  charge: number;
  near: number;
  onPress: () => void;
}) {
  const ready = charge >= 1;
  const go = ready && near > 0;
  const full = `${Math.round(charge * 100)}%`;
  return (
    <button
      type="button"
      data-testid="wave"
      disabled={!go}
      {...tap(() => go && onPress())}
      style={{
        width: 112,
        height: 52,
        padding: 0,
        borderRadius: 999,
        border: `1px solid ${ready ? STRUCK : `${ink}0.35)`}`,
        background: go
          ? STRUCK
          : `linear-gradient(90deg, rgba(150,120,230,0.6) ${full}, rgba(28,20,14,0.6) ${full})`,
        boxShadow: go ? `0 0 20px ${STRUCK}` : 'none',
        color: go ? '#5C3018' : `${ink}0.92)`,
        fontFamily: serif,
        fontSize: 14,
        lineHeight: 1.2,
        cursor: go ? 'pointer' : 'default',
        touchAction: 'none',
      }}
    >
      <span style={{ display: 'block', fontWeight: ready ? 700 : 400 }}>Shockwave</span>
      {ready && (
        <span style={{ display: 'block', fontSize: 13 }}>{go ? `${near} near` : 'Get close'}</span>
      )}
    </button>
  );
}

/**
 * The design space's slim bar along the bottom (like the Drive's): the category and its variation,
 * arrows to move (right and left: categories; up and down: variations), and Done. A swipe on the
 * scene moves the same way.
 */
function DesignBar({
  cat,
  design,
  onMove,
  onDone,
}: {
  cat: number;
  design: SpaceDesign;
  onMove: (dx: number, dy: number) => void;
  onDone: () => void;
}) {
  const swipe = useRef<[number, number] | null>(null);
  const c = SPACE_CATEGORIES[cat];
  const at = optionIndex(design, cat);
  const key = {
    border: `1px solid ${ink}0.35)`,
    background: 'rgba(28,20,14,0.55)',
    color: `${ink}0.92)`,
    fontFamily: serif,
    fontSize: 16,
    borderRadius: 8,
    width: 44,
    height: 40,
    cursor: 'pointer',
  } as const;
  return (
    <>
      <div
        data-testid="design-swipe"
        style={{ position: 'absolute', left: 0, right: 0, top: 96, bottom: 140 }}
        onPointerDown={(e) => {
          swipe.current = [e.clientX, e.clientY];
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s) return;
          const dx = e.clientX - s[0];
          const dy = e.clientY - s[1];
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
          if (Math.abs(dx) > Math.abs(dy)) onMove(dx < 0 ? 1 : -1, 0);
          else onMove(0, dy < 0 ? 1 : -1);
        }}
      />
      <div
        data-testid="design-bar"
        style={{
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: 'calc(20px + env(safe-area-inset-bottom))',
          display: 'grid',
          gridTemplateColumns: 'auto 1fr auto',
          alignItems: 'center',
          gap: 8,
          padding: 8,
          borderRadius: 12,
          border: `1px solid ${ink}0.2)`,
          background: 'rgba(20,14,10,0.7)',
        }}
      >
        <button type="button" aria-label="Last category" onClick={() => onMove(-1, 0)} style={key}>
          ←
        </button>
        <div style={{ textAlign: 'center', lineHeight: 1.3 }}>
          <div style={{ fontSize: 12, color: `${ink}0.6)` }}>
            {c.name} · {cat + 1} / {SPACE_CATEGORIES.length}
          </div>
          <div style={{ fontSize: 16 }}>{optionName(design, cat)}</div>
          <div style={{ fontSize: 12, color: `${ink}0.5)` }}>
            {at + 1} of {c.options.length}
          </div>
        </div>
        <button type="button" aria-label="Next category" onClick={() => onMove(1, 0)} style={key}>
          →
        </button>
        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button
            type="button"
            aria-label="Last variation"
            onClick={() => onMove(0, -1)}
            style={key}
          >
            ↓
          </button>
          <button
            type="button"
            aria-label="Next variation"
            onClick={() => onMove(0, 1)}
            style={key}
          >
            ↑
          </button>
          <button
            type="button"
            onClick={onDone}
            style={{ ...key, width: 'auto', padding: '0 16px', fontSize: 14 }}
          >
            Done
          </button>
        </div>
      </div>
    </>
  );
}

const NOTE_MS = 1800;

/** A short line under the top panel when you warp, take a hoop or meet a mine. */
function Note({ text, tone, onDone }: { text: string; tone: NoteTone; onDone: () => void }) {
  const toned: CSSProperties =
    tone === 'streak'
      ? {
          background: 'transparent',
          border: 'none',
          color: '#F0C890',
          fontSize: 32,
          fontStyle: 'italic',
          letterSpacing: 2,
          textShadow: '0 0 16px rgba(255,140,60,0.55)',
        }
      : tone === 'warn'
        ? { border: `1px solid ${RED}` }
        : tone === 'count'
          ? {
              background: 'transparent',
              border: 'none',
              top: '16%',
              fontSize: 64,
              lineHeight: 1.2,
              textShadow: '0 2px 8px rgba(11,9,7,0.8), 0 0 24px rgba(255,140,60,0.55)',
            }
          : {};
  useEffect(() => {
    const t = window.setTimeout(onDone, NOTE_MS);
    return () => window.clearTimeout(t);
  }, [onDone]);
  return (
    <div
      data-testid="space-note"
      data-tone={tone}
      role="status"
      style={{
        position: 'absolute',
        top: '34%',
        left: '50%',
        transform: 'translateX(-50%)',
        padding: '8px 16px',
        borderRadius: 999,
        background: 'rgba(20, 14, 10, 0.72)',
        border: '1px solid rgba(196, 160, 96, 0.5)',
        color: '#F5ECDC',
        fontFamily: serif,
        fontSize: 14,
        letterSpacing: 1,
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
        ...toned,
      }}
    >
      {text}
    </div>
  );
}

export interface RadioLine {
  who: CrewId;
  text: string;
  n: number;
}

/**
 * The team radio (asked 2026-12-19: "a cool message box where you get people speaking … Commander
 * … one base guy that's at the station … use the robots … with kind of like a color code"): who
 * speaks in their own colour, with a round badge of their robot's first letter, and their line.
 */
function Radio({ line, onDone }: { line: RadioLine; onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, RADIO_MS);
    return () => window.clearTimeout(t);
  }, [onDone]);
  const crew = CREW[line.who];
  return (
    <div
      data-testid="radio"
      className="space-radio"
      data-who={line.who}
      role="log"
      style={{
        // Small, in the bottom-left corner, out of your view (asked 2026-12-19: "when he
        // speaks, you don't block my view with his texts … small in the corner").
        position: 'absolute',
        left: 12,
        display: 'flex',
        gap: 8,
        alignItems: 'flex-start',
        padding: '4px 8px',
        borderRadius: 8,
        background: 'rgba(20, 14, 10, 0.55)',
        border: `1px solid ${crew.colour}`,
        pointerEvents: 'none',
        zIndex: 1,
        fontFamily: serif,
      }}
    >
      {/* On a phone held upright the buttons and your ship fill the bottom: it goes under the panel. */}
      <style>{`
        .space-radio { bottom: calc(64px + env(safe-area-inset-bottom)); max-width: min(220px, 40vw) }
        @media (orientation: portrait) and (max-width: 600px) {
          .space-radio { top: calc(148px + env(safe-area-inset-top)); bottom: auto; max-width: min(340px, 100vw - 24px) }
        }
      `}</style>
      <div
        aria-hidden
        style={{
          flex: '0 0 auto',
          width: 20,
          height: 20,
          borderRadius: 999,
          display: 'grid',
          placeItems: 'center',
          background: crew.colour,
          color: '#2a1a10',
          fontSize: 12,
        }}
      >
        {crew.robot[0].toUpperCase()}
      </div>
      <div style={{ display: 'grid', gap: 0 }}>
        <span style={{ fontSize: 12, color: crew.colour, letterSpacing: 1 }}>{crew.name}</span>
        <span style={{ fontSize: 12, color: '#F5ECDC', lineHeight: 1.4 }}>{line.text}</span>
      </div>
    </div>
  );
}

const PART_NAMES: Record<PartId, string> = { engine: 'Engine', wings: 'Wings', guns: 'Guns' };

/** How many cells the hull bar has. */
export const HULL_CELLS = 12;

/**
 * Your life (asked 2026-12-21: "cool bar for my life"): a row of slanted cells, lit warm amber to
 * gold from the left with a soft glow, the last lit cell dimmed by how much of it is left. Under a
 * third it all turns red and the glow pulses.
 */
export function HullBar({ hp, share }: { hp: number; share: number }) {
  const s = Math.max(0, Math.min(1, share));
  const low = s <= 0.3;
  const lit = s * HULL_CELLS;
  return (
    <div style={{ display: 'grid', gap: 4 }}>
      <span style={{ fontSize: 12, letterSpacing: '0.24em', color: low ? RED : `${ink}0.75)` }}>
        HULL <strong style={{ letterSpacing: 0, fontSize: 14 }}>{Math.max(0, hp)}</strong>
      </span>
      <meter
        aria-label="Hull"
        min={0}
        max={100}
        value={Math.round(s * 100)}
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
      />
      <div
        data-testid="hull"
        aria-hidden
        style={{
          display: 'flex',
          gap: 3,
          transform: 'skewX(-24deg)',
          animation: low ? 'hullPulse 0.8s ease-in-out infinite alternate' : undefined,
        }}
      >
        {Array.from({ length: HULL_CELLS }, (_, i) => {
          const fill = Math.max(0, Math.min(1, lit - i));
          const t = i / (HULL_CELLS - 1);
          const colour = low ? RED : `hsl(${28 + t * 16}, 92%, ${50 + t * 10}%)`;
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed cells
              key={i}
              data-lit={fill > 0 ? 'true' : 'false'}
              style={{
                width: 13,
                height: 10,
                background: fill > 0 ? colour : `${ink}0.12)`,
                opacity: fill > 0 ? 0.35 + 0.65 * fill : 1,
                boxShadow: fill > 0 ? `0 0 6px ${colour}` : 'none',
              }}
            />
          );
        })}
      </div>
      <style>{'@keyframes hullPulse { from { opacity: 1 } to { opacity: 0.55 } }'}</style>
    </div>
  );
}

/**
 * Your shield's own bar (asked 2026-12-21: "has its own health bar"): one thin pale-amber line over
 * the hull cells, slanted the same way; it goes dim and says DOWN when the shield has given out.
 */
export function ShieldBar({ shield }: { shield: number }) {
  const s = Math.max(0, Math.min(1, shield / SHIELD_MAX));
  const down = s <= 0;
  return (
    <div style={{ display: 'grid', gap: 3 }}>
      <span
        style={{ fontSize: 12, letterSpacing: '0.24em', color: `${ink}${down ? 0.45 : 0.75})` }}
      >
        SHIELD{' '}
        <strong style={{ letterSpacing: 0, fontSize: 14 }}>
          {down ? 'DOWN' : Math.round(shield)}
        </strong>
      </span>
      <meter
        aria-label="Shield"
        min={0}
        max={100}
        value={Math.round(s * 100)}
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
      />
      <div
        aria-hidden
        style={{
          width: HULL_CELLS * 16 - 3,
          height: 4,
          transform: 'skewX(-24deg)',
          background: `${ink}0.12)`,
        }}
      >
        <div
          data-testid="shield"
          style={{
            width: `${s * 100}%`,
            height: '100%',
            background: SHIELD_TONE,
            boxShadow: `0 0 8px ${SHIELD_TONE}`,
            transition: 'width 0.2s ease-out',
          }}
        />
      </div>
    </div>
  );
}

/** Your ship's parts under the hull bar: dim when working, red and struck through when broken. */
function Parts({ parts, docked }: { parts: Record<PartId, boolean>; docked: boolean }) {
  return (
    <div data-testid="parts" style={{ display: 'flex', gap: 8, fontSize: 12 }}>
      {PARTS.map((p) => (
        <span
          key={p}
          data-part={p}
          data-ok={parts[p]}
          style={{
            color: parts[p] ? `${ink}0.55)` : RED,
            textDecoration: parts[p] ? 'none' : 'line-through',
          }}
        >
          {PART_NAMES[p]}
        </span>
      ))}
      {docked && <span style={{ color: GOLD }}>Mending</span>}
    </div>
  );
}

/**
 * The launch menu before you fly (asked 2026-12-19: "the ability to choose your ship in the little
 * menu", and the title look: dark circles, eclipses, thin widely spaced capitals). Your chosen ship
 * turns on the stand behind it, and a drag anywhere round it spins it; Launch (or Enter) and you fly.
 */
function LaunchMenu({
  ship,
  look,
  onStep,
  onPaint,
  onPart,
  onSpin,
  onLetGo,
  onLaunch,
  onMars,
  onRace,
}: {
  ship: string;
  look: ShipLook;
  onStep: (dir: number) => void;
  onPaint: (look: ShipLook) => void;
  onPart: (part: ShipPart) => void;
  /** The ship dragged: pixels right and down, and the seconds they took. */
  onSpin: (dx: number, dy: number, dt: number) => void;
  onLetGo: () => void;
  onLaunch: () => void;
  onMars: () => void;
  onRace: (which: RaceTrack['id']) => void;
}) {
  // Wider than tall: stacked, the menu would lie over the ship, so it stands in two halves beside it.
  const wide = useMedia(
    '(orientation: landscape) and (max-height: 600px), (orientation: landscape) and (min-width: 740px)',
  );
  // A small phone upright: the title gives its room to the ship.
  const low = useMedia('(orientation: portrait) and (max-height: 760px)');
  const finger = useRef<{ id: number; x: number; y: number; at: number } | null>(null);
  const letGo = () => {
    if (!finger.current) return;
    finger.current = null;
    onLetGo();
  };
  const name = SHIP_CHOICES.find((o) => o.id === ship)?.name ?? ship;
  const arrow = {
    border: `1px solid ${ink}0.35)`,
    background: 'rgba(28,20,14,0.55)',
    color: `${ink}0.92)`,
    fontFamily: serif,
    borderRadius: 999,
    width: 44,
    height: 44,
    fontSize: 16,
    cursor: 'pointer',
  };
  const title = (
    <div
      style={{
        position: 'relative',
        display: 'grid',
        justifyItems: 'center',
        gap: 8,
        // A drag that starts on the title spins the ship too.
        pointerEvents: 'none',
      }}
    >
      {/* An eclipse: a dark disc with a thin burning rim. */}
      <div
        aria-hidden
        style={{
          display: low ? 'none' : 'block',
          width: wide ? 48 : 'clamp(32px, 7vh, 64px)',
          aspectRatio: 1,
          borderRadius: 999,
          background: '#0b0907',
          boxShadow:
            '0 0 0 1px rgba(255,140,60,0.7), 0 0 24px 4px rgba(255,110,40,0.45), inset -8px 6px 16px rgba(255,140,60,0.25)',
        }}
      />
      <h1
        style={{
          margin: 0,
          fontSize: wide || low ? 24 : 32,
          fontWeight: 300,
          letterSpacing: '0.6em',
          paddingLeft: '0.6em',
          lineHeight: 1.2,
        }}
      >
        SPACE
      </h1>
      {!low && (
        <span style={{ fontSize: 12, letterSpacing: '0.3em', color: `${ink}0.6)` }}>
          REBELS AGAINST THE PIRATES
        </span>
      )}
    </div>
  );
  const pick = (
    <div style={{ position: 'relative', display: 'grid', justifyItems: 'center', gap: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button type="button" aria-label="Previous ship" onClick={() => onStep(-1)} style={arrow}>
          ←
        </button>
        <span
          data-testid="launch-ship"
          style={{ fontSize: 20, minWidth: 160, textAlign: 'center' }}
        >
          {name}
        </span>
        <button type="button" aria-label="Next ship" onClick={() => onStep(1)} style={arrow}>
          →
        </button>
      </div>
      <span data-testid="launch-power" style={{ fontSize: 14, color: `${ink}0.7)` }}>
        {traitsOf(ship === 'garage' ? 'manta' : (ship as Parameters<typeof traitsOf>[0])).power} ·{' '}
        {SHIP_CHOICES.findIndex((o) => o.id === ship) + 1} of {SHIP_CHOICES.length}
      </span>
    </div>
  );
  const go = (
    <div
      style={{
        position: 'relative',
        display: 'grid',
        justifyItems: 'center',
        gap: 12,
        maxWidth: wide ? 360 : undefined,
      }}
    >
      <ShipPaint look={look} onChange={onPaint} onPart={onPart} />
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
        <button
          type="button"
          onClick={onLaunch}
          style={{
            border: '1px solid rgba(255,140,60,0.8)',
            background: 'rgba(120,48,20,0.55)',
            boxShadow: '0 0 16px rgba(255,110,40,0.35)',
            color: '#F5ECDC',
            fontFamily: serif,
            borderRadius: 999,
            padding: low ? '12px 24px' : '12px 32px',
            fontSize: low ? 14 : 16,
            letterSpacing: low ? '0.2em' : '0.3em',
            cursor: 'pointer',
          }}
        >
          LAUNCH
        </button>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
          {[
            { id: 'mars', name: 'Fly over Mars', go: onMars },
            ...Object.values(TRACKS).map(({ id, name }) => ({ id, name, go: () => onRace(id) })),
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={t.go}
              style={{
                border: `1px solid ${ink}0.35)`,
                background: 'rgba(28,20,14,0.55)',
                color: `${ink}0.92)`,
                fontFamily: serif,
                borderRadius: 999,
                // Upright, two of them stand side by side, so the ship keeps its room.
                padding: wide ? '12px 24px' : '12px 16px',
                fontSize: wide ? 16 : 14,
                letterSpacing: wide ? '0.2em' : '0.12em',
                cursor: 'pointer',
              }}
            >
              {t.name.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
        {(
          [
            [ROAM_HREF, 'ALL PLACES'],
            ['/geometry-field/mothership', 'WALK THE MOTHERSHIP'],
            ['/geometry-field/blade', 'LIGHT BLADE FIGHT'],
            ['/geometry-field/ride', 'RIDE THE LIZARD'],
            ['/geometry-field/megalodon', 'RIDE THE MEGALODON'],
          ] as const
        ).map(([href, text]) => (
          <Link
            key={href}
            href={href}
            style={{
              fontSize: 12,
              letterSpacing: '0.04em',
              color: `${ink}0.7)`,
              padding: '12px 8px',
            }}
          >
            {text}
          </Link>
        ))}
        <KeysButton
          style={{
            fontSize: 12,
            letterSpacing: '0.04em',
            color: `${ink}0.7)`,
            padding: '12px 8px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
          }}
        />
      </div>
    </div>
  );
  return (
    <section
      data-testid="launch-menu"
      className="launch-menu"
      aria-label="Choose your ship"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 5,
        display: 'flex',
        flexDirection: wide ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        overflowY: 'auto',
        padding: `calc(16px + env(safe-area-inset-top)) ${wide ? 'max(16px, 8vw - 52px)' : '16px'} calc(8px + env(safe-area-inset-bottom))`,
        background:
          'radial-gradient(ellipse at 50% 55%, rgba(11,9,7,0) 0%, rgba(11,9,7,0.35) 55%, rgba(11,9,7,0.85) 100%)',
        fontFamily: serif,
        color: `${ink}0.92)`,
      }}
    >
      <div
        data-testid="spin-ship"
        style={{ position: 'absolute', inset: 0, touchAction: 'none', cursor: 'grab' }}
        onPointerDown={(e) => {
          if (finger.current) return;
          finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          const f = finger.current;
          if (!f || f.id !== e.pointerId) return;
          onSpin(e.clientX - f.x, e.clientY - f.y, (e.timeStamp - f.at) / 1000);
          finger.current = { id: f.id, x: e.clientX, y: e.clientY, at: e.timeStamp };
        }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
      />
      {wide ? (
        <div style={{ display: 'grid', justifyItems: 'center', gap: 32, pointerEvents: 'none' }}>
          {title}
          <div style={{ pointerEvents: 'auto' }}>{pick}</div>
        </div>
      ) : (
        title
      )}
      {wide ? (
        go
      ) : (
        <div style={{ display: 'grid', justifyItems: 'center', gap: 8 }}>
          {pick}
          {go}
        </div>
      )}
    </section>
  );
}

/** Whether the screen fits a media query, kept up to date. */
function useMedia(query: string): boolean {
  const [is, setIs] = useState(false);
  useEffect(() => {
    const q = window.matchMedia?.(query);
    if (!q) return;
    const read = () => setIs(q.matches);
    read();
    q.addEventListener?.('change', read);
    return () => q.removeEventListener?.('change', read);
  }, [query]);
  return is;
}
