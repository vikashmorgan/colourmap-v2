'use client';

/** The sound switch on the screen (docs/specs/drive-sound-switch.md), beside each game's other buttons. */

import { type CSSProperties, useSyncExternalStore } from 'react';
import { loadMuted, onMuted, toggleMuted } from '@/lib/audio/sound-switch';
import { tap } from '@/lib/hooks/tap';

export const useMuted = () => useSyncExternalStore(onMuted, loadMuted, () => false);

export function SoundButton({ style }: { style?: CSSProperties }) {
  const muted = useMuted();
  return (
    <button
      type="button"
      {...tap(toggleMuted)}
      style={{ whiteSpace: 'nowrap', pointerEvents: 'auto', ...style }}
    >
      {muted ? 'Sound off' : 'Sound on'}
    </button>
  );
}

/** Top right, while a film, a talk or a seat has put a game's own buttons away. */
export function SoundCorner({ style }: { style?: CSSProperties }) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 'calc(16px + env(safe-area-inset-top))',
        right: 16,
        zIndex: 4,
      }}
    >
      <SoundButton style={style} />
    </div>
  );
}
