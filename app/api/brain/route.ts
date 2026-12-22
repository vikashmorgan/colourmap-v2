import { NextResponse } from 'next/server';

import { jsonError, parseJsonBody, withAuthenticatedUser } from '@/lib/api/route-helpers';
import { parseImport } from '@/lib/brain';
import { addBrainItems, listBrain } from '@/lib/services/brain';

// GET /api/brain — every item of the caller's brain
export async function GET() {
  return withAuthenticatedUser(async (user) => NextResponse.json(await listBrain(user.id)));
}

// POST /api/brain — add items: { items: [...] } or a bare list (an import)
export async function POST(request: Request) {
  return withAuthenticatedUser(async (user) => {
    const parsed = await parseJsonBody(request);
    if (!parsed.ok) return parsed.response;

    const result = parseImport(parsed.value);
    if ('error' in result) return jsonError(result.error, 400);
    if (result.items.length === 0) return jsonError('no item had a ring, cluster and title', 400);

    const added = await addBrainItems(user.id, result.items);
    return NextResponse.json({ added, skipped: result.skipped }, { status: 201 });
  });
}
