'use client';

/**
 * Drive: the attacks on screen (lib/art/arsenal.ts). Each power's symbol with its ammo, the picked
 * one lit, "5 lasers left" and a "Press X to attack" button; the casino roller that spins and
 * clicks when you grab a fire orb, landing on "Laser unlocked"; a red flash when a rival's laser
 * hits you.
 */

import { useEffect, useRef, useState } from 'react';
import { ARM, ARMS, type Arm, ROLL, rollAt, rollSymbol } from '@/lib/art/arsenal';
import { speaker } from '@/lib/audio/sound-switch';

export interface ArsenalHudProps {
  ammo: Record<Arm, number>;
  pick: Arm | null;
  roll: { arm: Arm; id: number } | null;
  shield: number;
  zapped: number;
  onFire?: () => void;
  onSwitch?: () => void;
  /** How high the powers held sit (px from the bottom): higher on a phone, over the ship powers'
   * thumb buttons. */
  bottom?: number;
}

/** How the ammo line names each power, one and many. */
export const AMMO_WORD: Record<Arm, [string, string]> = {
  laser: ['laser', 'lasers'],
  shot: ['explosion', 'explosions'],
  bomb: ['smoke bomb', 'smoke bombs'],
  shark: ['dust shark', 'dust sharks'],
  smoke: ['smoke trail', 'smoke trails'],
  shield: ['shield', 'shields'],
};

export function ammoLine(arm: Arm, n: number): string {
  return `${n} ${AMMO_WORD[arm][n === 1 ? 0 : 1]} left`;
}

/** Each power's own symbol, drawn in its colour. */
export function ArmSymbol({ arm, size = 22 }: { arm: Arm; size?: number }) {
  const c = ARM[arm].colour;
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: c,
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (arm) {
    case 'laser':
      return (
        <svg {...common}>
          <path d="M3 12h13" strokeWidth={2.6} />
          <path d="M16 12l5-0" />
          <path d="M17 7l2.5 2.5M17 17l2.5-2.5" />
          <circle cx="4" cy="12" r="1.6" fill={c} />
        </svg>
      );
    case 'shot':
      return (
        <svg {...common}>
          <path d="M12 2.5l2.2 5.4 5.6-1.6-3.2 4.9 4.6 3.4-5.8.6.4 5.8-3.8-4.4-3.8 4.4.4-5.8-5.8-.6 4.6-3.4-3.2-4.9 5.6 1.6z" />
          <circle cx="12" cy="12" r="2.2" fill={c} />
        </svg>
      );
    case 'bomb':
      return (
        <svg {...common}>
          <circle cx="10" cy="14" r="6.5" />
          <path d="M14.5 9.5l2.5-2.5" />
          <path d="M17.5 4.5l1 1.5M20 6l-1.5.8M19.5 3l-.2 1.6" />
          <circle cx="7.5" cy="12" r="1.3" fill={c} opacity={0.6} />
        </svg>
      );
    case 'shark':
      return (
        <svg {...common}>
          <path d="M5 17C8 15 10 9 15 4c.5 4 1.5 9 4 13" />
          <path d="M2 19.5c2 0 2-1.4 4-1.4s2 1.4 4 1.4 2-1.4 4-1.4 2 1.4 4 1.4 2-1.4 4-1.4" />
        </svg>
      );
    case 'smoke':
      return (
        <svg {...common}>
          <circle cx="7" cy="15" r="3.6" />
          <circle cx="13" cy="11" r="4.4" />
          <circle cx="18.5" cy="15.5" r="3" />
          <path d="M3 20h18" opacity={0.6} />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 2.8l7.5 2.8v6c0 4.6-3.2 8-7.5 9.6-4.3-1.6-7.5-5-7.5-9.6v-6z" />
          <path d="M8.5 12l2.4 2.4 4.6-4.8" />
        </svg>
      );
  }
}

/** A short tick, like a slot reel's click. */
function click(ctx: AudioContext, loud = 0.06, pitch = 1800) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'square';
  o.frequency.value = pitch;
  g.gain.setValueAtTime(loud, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.03);
  o.connect(g).connect(speaker(ctx));
  o.start();
  o.stop(ctx.currentTime + 0.035);
}

/** The roller: spins through the symbols, slowing, a click each, then "Laser unlocked". */
export function Roller({ roll }: { roll: { arm: Arm; id: number } }) {
  const [now, setNow] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    const t0 = performance.now();
    let last = 0;
    let raf = 0;
    try {
      audio.current ??= new AudioContext();
    } catch {
      audio.current = null;
    }
    const tick = () => {
      const since = (performance.now() - t0) / 1000;
      setNow(since);
      const r = rollAt(since);
      const ctx = audio.current;
      if (ctx && r.clicks > last) {
        click(ctx, 0.05, 1500 + 40 * r.clicks);
        if (r.done) click(ctx, 0.09, 900);
      }
      last = r.clicks;
      if (since < ROLL.SPIN + ROLL.SHOW) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  if (now >= ROLL.SPIN + ROLL.SHOW) return null;
  const r = rollAt(now);
  const frac = r.pos - Math.floor(r.pos);
  const cur = rollSymbol(Math.floor(r.pos), roll.arm);
  const nxt = rollSymbol(Math.floor(r.pos) + 1, roll.arm);
  const fade = now > ROLL.SPIN + ROLL.SHOW - 0.3 ? (ROLL.SPIN + ROLL.SHOW - now) / 0.3 : 1;
  return (
    <div
      data-testid="drive-roller"
      style={{
        position: 'absolute',
        top: 70,
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        pointerEvents: 'none',
        opacity: fade,
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 12,
          overflow: 'hidden',
          position: 'relative',
          background: 'linear-gradient(#1a1014, #2c1a1e 50%, #1a1014)',
          border: '2px solid #e7b25a',
          boxShadow: '0 0 18px rgba(255,160,60,0.45), inset 0 0 12px rgba(0,0,0,0.8)',
        }}
      >
        {r.done ? (
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
            <ArmSymbol arm={roll.arm} size={40} />
          </div>
        ) : (
          <>
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: frac * 64,
                height: 64,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ArmSymbol arm={cur} size={40} />
            </div>
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: frac * 64 - 64,
                height: 64,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ArmSymbol arm={nxt} size={40} />
            </div>
          </>
        )}
      </div>
      {r.done && (
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: ARM[roll.arm].colour,
            textShadow: '0 0 10px rgba(0,0,0,0.8)',
          }}
        >
          {ARM[roll.arm].name} unlocked
        </div>
      )}
    </div>
  );
}

/** A flash round the screen's edges each time `count` steps (a rival's laser, a jellyfish's shock). */
export function EdgeFlash({
  count,
  colour,
  testId,
}: {
  count: number;
  colour: string;
  testId: string;
}) {
  const [on, setOn] = useState(false);
  const seen = useRef(count);
  useEffect(() => {
    if (count === seen.current) return;
    seen.current = count;
    setOn(true);
    const id = setTimeout(() => setOn(false), 260);
    return () => clearTimeout(id);
  }, [count]);
  if (!on) return null;
  return (
    <div
      data-testid={testId}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        boxShadow: `inset 0 0 120px ${colour}`,
      }}
    />
  );
}

export function ArsenalHud({
  ammo,
  pick,
  roll,
  shield,
  zapped,
  onFire,
  onSwitch,
  bottom = 130,
}: ArsenalHudProps) {
  const held = ARMS.filter((a) => ammo[a] > 0);
  const [flash, setFlash] = useState(false);
  const seen = useRef(zapped);
  useEffect(() => {
    if (zapped === seen.current) return;
    seen.current = zapped;
    setFlash(true);
    const id = setTimeout(() => setFlash(false), 220);
    return () => clearTimeout(id);
  }, [zapped]);
  return (
    <>
      {roll && <Roller key={roll.id} roll={roll} />}
      {flash && (
        <div
          data-testid="drive-zapped"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            boxShadow: 'inset 0 0 120px rgba(255,40,60,0.55)',
          }}
        />
      )}
      {held.length > 0 && (
        <div
          data-testid="drive-arsenal"
          style={{
            position: 'absolute',
            right: 16,
            bottom,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 6,
            color: 'rgba(255,240,225,0.85)',
            fontSize: 12,
          }}
        >
          <div style={{ display: 'flex', gap: 6 }}>
            {held.map((a) => (
              <button
                key={a}
                type="button"
                title={ARM[a].name}
                aria-pressed={a === pick}
                onClick={() => {
                  if (a !== pick) onSwitch?.();
                }}
                style={{
                  position: 'relative',
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  display: 'grid',
                  placeItems: 'center',
                  background: a === pick ? 'rgba(30,18,22,0.75)' : 'rgba(30,18,22,0.4)',
                  border: `1.5px solid ${a === pick ? ARM[a].colour : 'rgba(255,255,255,0.12)'}`,
                  boxShadow: a === pick ? `0 0 12px ${ARM[a].colour}66` : 'none',
                  opacity: a === pick ? 1 : 0.6,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <ArmSymbol arm={a} />
                <span
                  style={{
                    position: 'absolute',
                    right: 3,
                    bottom: 1,
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#fff',
                  }}
                >
                  {ammo[a]}
                </span>
              </button>
            ))}
          </div>
          {pick && (
            <div data-testid="drive-ammo" style={{ color: ARM[pick].colour }}>
              {ammoLine(pick, ammo[pick])}
              {shield > 0 && <span style={{ color: ARM.shield.colour }}> · shield {shield}s</span>}
            </div>
          )}
          {pick && (
            <button
              type="button"
              data-testid="drive-attack"
              onClick={onFire}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                border: '1px solid rgba(255,190,110,0.6)',
                background: 'rgba(60,24,18,0.7)',
                color: '#ffd9a8',
                fontSize: 12,
                letterSpacing: 0.5,
                cursor: 'pointer',
              }}
            >
              Press <b>X</b> to attack
              {held.length > 1 && <span style={{ opacity: 0.6 }}> · Z to switch</span>}
            </button>
          )}
        </div>
      )}
    </>
  );
}
