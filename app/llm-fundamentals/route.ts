import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

/*
 * /llm-fundamentals — LLM Fundamentals: Prompting & API Integration (MSE-ICL01-3),
 * for the signed-in user.
 *
 * Asked for 2026-12-16: "a summary, cream colour, with the ability to highlight,
 * and place it in school." Sessions 1 and 3 as one self-contained HTML file,
 * content/llm-fundamentals/index.html, with its own highlighter kept on the device.
 * Logged-out visitors are sent to sign in and brought back.
 */
const PAGE_PATH = path.join(process.cwd(), 'content', 'llm-fundamentals', 'index.html');

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', '/llm-fundamentals');
    return NextResponse.redirect(login);
  }

  const html = await readFile(PAGE_PATH, 'utf8');
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // Personal page behind a session: never cached by a shared cache.
      'Cache-Control': 'private, no-store',
      'X-Frame-Options': 'DENY',
    },
  });
}
