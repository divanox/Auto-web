import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { ArrowRight, Globe, Layers, Lock, ShieldCheck, Workflow } from 'lucide-react';
import {
  getPageBySlug,
  listPageSections,
  listSites,
  resolveSiteByHost,
} from '@autoweb/db';
import { SiteRenderer } from '@/components/SiteRenderer';
import { ensureBootstrapped } from '@/lib/bootstrap';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  await ensureBootstrapped();
  const host = (await headers()).get('host');
  const site = await resolveSiteByHost(host);
  if (!site) {
    return {
      title: 'Auto-web Platform — Multi-Tenant Website Builder',
      description:
        'Configurable Next.js website builder with RBAC, Zod-driven dynamic forms, theme packs, and approval workflows.',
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

export default async function PlatformOrTenantHomePage() {
  await ensureBootstrapped();
  const host = (await headers()).get('host');
  const matchedSite = await resolveSiteByHost(host);

  // If request came from a tenant's configured custom domain (e.g. smartmavenorbit.com),
  // render that tenant's live published storefront directly.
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

  // Otherwise (e.g. localhost or platform domain), render the Auto-web Platform Hub.
  const sites = await listSites();

  return (
    <main className="min-h-screen bg-[#0B1326] text-[#DAE2FD]">
      <div className="max-w-6xl mx-auto px-6 py-16 flex flex-col gap-14">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#434655] pb-6">
          <div className="flex items-center gap-3">
            <span className="h-9 w-9 rounded bg-[#0037B0] inline-flex items-center justify-center font-mono text-sm font-bold text-white">
              AW
            </span>
            <div>
              <div className="text-base font-bold tracking-tight">Auto-web Platform</div>
              <div className="font-mono text-[11px] text-[#FBA31D] uppercase tracking-wider">
                Multi-Tenant CMS · RBAC · Workflow · Zod Forms
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded border border-[#434655] px-4 py-2 text-sm font-medium text-[#DAE2FD] hover:bg-[#171F33]"
            >
              Sign In
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded bg-[#0037B0] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Open Studio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </header>

        <section className="flex flex-col gap-5 max-w-3xl">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white">
            One Platform. Every Client Website Configurable.
          </h1>
          <p className="text-lg text-[#C4C5D7] leading-relaxed">
            Auto-web decouples platform code, theme packs, and client tenant data. Clients configure theme tokens, navigation, pages, sections, collections, leads, and team roles through a schema-driven Studio — with zero code changes.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded bg-[#0037B0] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Launch Auto-web Studio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded border border-[#434655] bg-[#131B2E] px-5 py-3 text-sm font-medium text-[#DAE2FD] hover:border-[#B7C4FF]"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              Studio Sign In
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: ShieldCheck,
              title: 'Granular RBAC',
              desc: 'Owner, Admin, Editor, Reviewer, and Viewer roles with 15 permissions enforced in APIs and UI.',
            },
            {
              icon: Layers,
              title: 'Theme Packs & Zod Forms',
              desc: 'Typed section registries automatically generate forms and validate writes using @autoweb/form-engine.',
            },
            {
              icon: Workflow,
              title: 'Draft → Review → Publish',
              desc: 'Isolated draft edits, permission-gated transitions, lead pipelines, and full audit logging.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-[#434655] bg-[#131B2E] p-6 flex flex-col gap-3"
              >
                <Icon className="h-5 w-5 text-[#B7C4FF]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-white">{item.title}</h2>
                <p className="text-sm text-[#C4C5D7]">{item.desc}</p>
              </div>
            );
          })}
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold text-white">
              Tenant Sites ({sites.length})
            </h2>
            <span className="font-mono text-xs text-[#C4C5D7]">
              Resolved by custom domain or /sites/&lt;slug&gt;
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sites.map((site) => (
              <div
                key={site.id}
                className="rounded-xl border border-[#434655] bg-[#171F33] p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      {site.brand.shortName}
                    </h3>
                    <p className="text-xs text-[#C4C5D7] font-mono mt-0.5">
                      slug: {site.slug} · theme: {site.themeId}
                    </p>
                  </div>
                  <Globe className="h-4 w-4 text-[#B7C4FF] shrink-0" aria-hidden="true" />
                </div>

                <div className="text-xs text-[#C4C5D7]">
                  Custom domains:{' '}
                  <span className="font-mono text-[#DAE2FD]">
                    {site.domains.join(', ') || 'none'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#434655]">
                  <Link
                    href={`/sites/${site.slug}`}
                    className="rounded bg-[#0037B0] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    Open Live Site
                  </Link>
                  <Link
                    href={`/preview/${site.slug}`}
                    className="rounded border border-[#434655] px-3 py-1.5 text-xs font-medium text-[#DAE2FD] hover:border-[#B7C4FF]"
                  >
                    Draft Preview
                  </Link>
                  <Link
                    href={`/admin/sites/${site.slug}`}
                    className="rounded border border-[#434655] px-3 py-1.5 text-xs font-medium text-[#B7C4FF] hover:border-[#B7C4FF]"
                  >
                    Open Site Studio
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
