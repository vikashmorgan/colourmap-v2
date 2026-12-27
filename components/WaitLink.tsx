'use client';

/**
 * A door of the menus (docs/specs/drive-waiting.md): the atom comes up the moment you press it, not
 * when the place answers. What the place needs is fetched as soon as you point at its door.
 */

import Link, { useLinkStatus } from 'next/link';
import { type ComponentProps, useState } from 'react';
import { createPortal } from 'react-dom';
import AtomWait from '@/components/AtomWait';

function Pressed({ line }: { line: string }) {
  const { pending } = useLinkStatus();
  return pending ? createPortal(<AtomWait screen line={line} />, document.body) : null;
}

export default function WaitLink({
  href,
  line,
  children,
  ...rest
}: Omit<ComponentProps<typeof Link>, 'href' | 'prefetch'> & {
  href: string;
  /** What the atom says while you wait. */
  line: string;
}) {
  const [near, setNear] = useState(false);
  const soon = () => setNear(true);
  return (
    <Link {...rest} href={href} prefetch={near ? null : false} onPointerEnter={soon} onFocus={soon}>
      {children}
      <Pressed line={line} />
    </Link>
  );
}
