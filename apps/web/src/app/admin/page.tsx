import { redirect } from 'next/navigation';
import {
  findUserById,
  listAllSitesForUser,
  listSiteMembers,
  listSites,
} from '@autoweb/db';
import { PlatformConsoleClient } from '@/components/PlatformConsoleClient';
import { getSessionFromCookies } from '@/lib/auth';
import { ensureBootstrapped } from '@/lib/bootstrap';

export const dynamic = 'force-dynamic';

/**
 * /admin is strictly the Platform Super-Admin Console (all client sites,
 * template gallery, new website wizard, tenant entitlements).
 * Tenant users are redirected straight into their own isolated site studio
 * at /admin/sites/[siteSlug].
 */
export default async function PlatformAdminPage() {
  await ensureBootstrapped();
  const session = await getSessionFromCookies();
  if (!session) redirect('/login');

  const user = await findUserById(session.userId);
  if (!user) redirect('/login');

  if (!user.isPlatformAdmin) {
    const memberships = await listAllSitesForUser(user.id);
    if (memberships.length > 0) {
      redirect(`/admin/sites/${memberships[0].site.slug}`);
    }
    return (
      <main className="min-h-screen flex items-center justify-center p-8 text-sm text-slate-600">
        No site access assigned to {user.email}.
      </main>
    );
  }

  const sites = await listSites();
  const rows = await Promise.all(
    sites.map(async (site) => ({
      site,
      memberCount: (await listSiteMembers(site.id)).length,
    }))
  );

  return <PlatformConsoleClient userEmail={user.email} initialSites={rows} />;
}
