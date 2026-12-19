import { redirect } from 'next/navigation';
import { getPageBySlug, getSiteBySlug, listPageSections } from '@autoweb/db';
import { SiteRenderer } from '@/components/SiteRenderer';
import { getSessionFromCookies, requireSitePermission } from '@/lib/auth';
import { ensureBootstrapped } from '@/lib/bootstrap';

export const dynamic = 'force-dynamic';

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ siteSlug: string }>;
}) {
  await ensureBootstrapped();
  const session = await getSessionFromCookies();
  if (!session) redirect('/login');

  const { siteSlug } = await params;
  const site = await getSiteBySlug(siteSlug);
  if (!site) {
    return <div className="p-8 text-sm">Site not found.</div>;
  }

  await requireSitePermission(site.id, 'pages:read');
  const page = await getPageBySlug(site.id, '');
  const sections = page ? await listPageSections(site.id, page.id) : [];

  return <SiteRenderer site={site} sections={sections} mode="draft" />;
}
