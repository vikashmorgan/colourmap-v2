import { and, asc, eq } from 'drizzle-orm';

import type { BrainItem, NewBrainItem } from '@/lib/brain';
import { getDb } from '@/lib/db/client';
import { brainItems } from '@/lib/db/schema';

/*
 * THE BRAIN — reading and writing one person's items. The shape of the brain
 * (rings, clusters, the next-steps line) is lib/brain.ts; this only stores.
 */

type Row = typeof brainItems.$inferSelect;

const toItem = (r: Row): BrainItem => ({
  id: r.id,
  ring: r.ring as BrainItem['ring'],
  cluster: r.cluster,
  kind: r.kind as BrainItem['kind'],
  title: r.title,
  body: r.body,
  url: r.url,
  position: r.position,
  done: r.done,
});

/** Everything, oldest first, so clusters keep the order they were born in. */
export async function listBrain(userId: string): Promise<BrainItem[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(brainItems)
    .where(eq(brainItems.userId, userId))
    .orderBy(asc(brainItems.createdAt), asc(brainItems.id));
  return rows.map(toItem);
}

/** Adds items in one write: an import lands whole or not at all. */
export async function addBrainItems(userId: string, items: NewBrainItem[]): Promise<number> {
  if (items.length === 0) return 0;
  const db = getDb();
  const rows = await db
    .insert(brainItems)
    .values(items.map((i) => ({ ...i, done: i.done ?? false, userId })))
    .returning({ id: brainItems.id });
  return rows.length;
}

/** Ticks a step off (or back on). Null when the item is not this person's. */
export async function setBrainItemDone(
  userId: string,
  id: string,
  done: boolean,
): Promise<BrainItem | null> {
  const db = getDb();
  const [row] = await db
    .update(brainItems)
    .set({ done, updatedAt: new Date() })
    .where(and(eq(brainItems.userId, userId), eq(brainItems.id, id)))
    .returning();
  return row ? toItem(row) : null;
}
