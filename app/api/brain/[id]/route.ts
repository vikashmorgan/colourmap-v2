import { NextResponse } from 'next/server';

import { jsonError, parseJsonBody, withAuthenticatedUser } from '@/lib/api/route-helpers';
import { setBrainItemDone } from '@/lib/services/brain';

// PATCH /api/brain/:id — { done: boolean }, to tick a step off or back on
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuthenticatedUser(async (user) => {
    const { id } = await context.params;

    const parsed = await parseJsonBody(request);
    if (!parsed.ok) return parsed.response;

    const { done } = parsed.value as Record<string, unknown>;
    if (typeof done !== 'boolean') return jsonError('done must be true or false', 400);

    const item = await setBrainItemDone(user.id, id, done);
    if (!item) return jsonError('not found', 404);
    return NextResponse.json(item);
  });
}
