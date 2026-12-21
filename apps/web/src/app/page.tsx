import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  findUserById,
  getPageBySlug,
  listAllSitesForUser,
  listPageSections,
  resolveSiteByHost,
} from '@autoweb/db';
import { SiteRenderer } from '@/components/SiteRenderer';
import { getSessionFromCookies } from '@/lib/auth';
import { ensureBootstrapped } from '@/lib/bootstrap';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  await ensureBootstrapped();
  const host = (await headers()).get('host');
  const site = await resolveSiteByHost(host);
  if (!site) {
    return {
      title: 'Auto-web — Sign In',
      description: 'Sign in to manage your website configuration, pages, theme, and inquiries.',
    };
  }
  return {
    title: site.seo.title,
    description: site.seo.description,
    openGraph: {
      title: site.seo.title,
      description: site.seo.description,
      type: 'website',
      locale: site.seo.locale,
      siteName: site.brand.legalName,
    },
  };
}

export default async function RootEntryPage() {
  await ensureBootstrapped();
  const host = (await headers()).get('host');
  const matchedSite = await resolveSiteByHost(host);

  // Custom tenant domains (e.g. smartmavenorbit.com) always serve the
  // tenant's white-label public website directly.
  if (matchedSite) {
    if (matchedSite.status === 'suspended') {
      return (
        <main className="min-h-screen flex items-center justify-center bg-slate-50 p-8 text-center">
          <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 flex flex-col gap-2">
            <h1 className="text-xl font-semibold text-slate-900">Site Temporarily Unavailable</h1>
            <p className="text-sm text-slate-600">
              This website is currently suspended by the platform administrator.
            </p>
          </div>
        </main>
      );
    }
    const page = await getPageBySlug(matchedSite.id, '');
    const sections = page ? await listPageSections(matchedSite.id, page.id) : [];
    return <SiteRenderer site={matchedSite} sections={sections} mode="published" />;
  }

  // On the platform domain (or localhost), never expose tenant listings publicly.
  // Route unauthenticated visitors straight to /login, platform super-admins to /admin,
  // and tenant clients directly into their isolated Site Studio.
  const session = await getSessionFromCookies();
  if (!session) {
    redirect('/login');
  }

  const user = await findUserById(session.userId);
  if (!user) {
    redirect('/login');
  }

  if (user.isPlatformAdmin) {
    redirect('/admin');
  }

  const memberships = await listAllSitesForUser(user.id);
  if (memberships.length > 0) {
    redirect(`/admin/sites/${memberships[0].site.slug}`);
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-8 text-sm text-muted-foreground">
      No website access has been assigned to {user.email}. Contact your platform administrator.
    </main>
  );
}
