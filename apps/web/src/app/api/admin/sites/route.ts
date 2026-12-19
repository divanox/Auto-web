import { NextResponse } from 'next/server';
import { listAllSitesForUser } from '@autoweb/db';
import { getSessionFromCookies } from '@/lib/auth';
import { ensureBootstrapped } from '@/lib/bootstrap';

export async function GET(): Promise<Response> {
  await ensureBootstrapped();
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, message: 'Unauthorized.' }, { status: 401 });
  }
  const items = await listAllSitesForUser(session.userId);
  return NextResponse.json({
    ok: true,
    sites: items,
  });
}
