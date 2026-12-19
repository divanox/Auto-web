import { notFound, redirect } from 'next/navigation';
import {
  findUserById,
  getSiteBySlug,
  getTenantAuthContext,
} from '@autoweb/db';
import { TenantStudioClient } from '@/components/TenantStudioClient';
import { getSessionFromCookies } from '@/lib/auth';
import { ensureBootstrapped } from '@/lib/bootstrap';

export const dynamic = 'force-dynamic';

/**
 * /admin/sites/[siteSlug] is strictly ONE client website's isolated Studio.
 * Zero Platform Console navigation or other client websites appear here.
 */
export default async function TenantStudioPage({
  params,
}: {
  params: Promise<{ siteSlug: string }>;
}) {
  await ensureBootstrapped();
  const session = await getSessionFromCookies();
  if (!session) redirect('/login');

  const user = await findUserById(session.userId);
  if (!user) redirect('/login');

  const { siteSlug } = await params;
  const site = await getSiteBySlug(siteSlug);
  if (!site) notFound();

  const ctx = await getTenantAuthContext(user.id, site.id);
  if (!ctx) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8 text-sm text-slate-600">
        You do not have permission to manage this website.
      </main>
    );
  }

  return (
    <TenantStudioClient
      userEmail={user.email}
      isPlatformAdmin={Boolean(user.isPlatformAdmin)}
      site={site}
      roleKey={ctx.roleKey}
      permissions={[...ctx.permissions]}
    />
  );
}
