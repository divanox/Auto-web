import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPageBySlug, getSiteBySlug, listPageSections } from '@autoweb/db';
import { SiteRenderer } from '@/components/SiteRenderer';
import { ensureBootstrapped } from '@/lib/bootstrap';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ siteSlug: string }>;
}): Promise<Metadata> {
  await ensureBootstrapped();
  const { siteSlug } = await params;
  const site = await getSiteBySlug(siteSlug);
  if (!site) return { title: 'Site Not Found' };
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

export default async function TenantSitePage({
  params,
}: {
  params: Promise<{ siteSlug: string }>;
}) {
  await ensureBootstrapped();
  const { siteSlug } = await params;
  const site = await getSiteBySlug(siteSlug);
  if (!site) notFound();
  if (site.status === 'suspended') {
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

  const page = await getPageBySlug(site.id, '');
  const sections = page ? await listPageSections(site.id, page.id) : [];

  return <SiteRenderer site={site} sections={sections} mode="published" />;
}
