import { NextResponse } from 'next/server';
import { getSiteBySlug, listPageSections, listPages } from '@autoweb/db';
import { ensureBootstrapped } from '@/lib/bootstrap';

export const dynamic = 'force-dynamic';

/**
 * Public read-only headless CMS endpoint for decoupled client frontends.
 * Returns strictly public published configuration — never users, members,
 * inquiries, audit logs, webhook secrets, or unpublished draft content.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ siteSlug: string }> }
): Promise<Response> {
  await ensureBootstrapped();
  const { siteSlug } = await context.params;
  const site = await getSiteBySlug(siteSlug);

  if (!site) {
    return NextResponse.json(
      { ok: false, message: 'Site not found.' },
      { status: 404 }
    );
  }

  if (site.status === 'suspended') {
    return NextResponse.json(
      { ok: false, message: 'Site is temporarily unavailable.' },
      { status: 403 }
    );
  }

  const pages = await listPages(site.id);
  const publicPages = await Promise.all(
    pages
      .filter((p) => p.status === 'published')
      .map(async (page) => {
        const sections = await listPageSections(site.id, page.id);
        return {
          slug: page.slug,
          title: page.title,
          isHomePage: page.isHomePage,
          seo: page.seo,
          sections: sections
            .filter((s) => s.isVisible)
            .map((s) => ({
              id: s.id,
              templateSlug: s.templateSlug,
              order: s.order,
              config: s.config,
              content: s.publishedContent,
            })),
        };
      })
  );

  return NextResponse.json(
    {
      ok: true,
      slug: site.slug,
      updatedAt: site.updatedAt,
      brand: site.brand,
      seo: site.seo,
      theme: site.theme,
      navigation: site.navigation,
      pages: publicPages,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
}
