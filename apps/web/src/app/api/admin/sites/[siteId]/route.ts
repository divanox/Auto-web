import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getSiteById,
  updateSite,
  writeAuditLog,
} from '@autoweb/db';
import {
  siteBrandSchema,
  siteNavigationSchema,
  siteSeoSchema,
  themeTokensSchema,
} from '@autoweb/theme-sdk';
import { requireSitePermission } from '@/lib/auth';
import { formatZodErrors, handleApiError } from '@/lib/http';

const patchSchema = z.object({
  section: z.enum(['theme', 'brand', 'navigation', 'seo', 'domains']),
  data: z.unknown(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    const ctx = await requireSitePermission(siteId, 'site:read');
    const site = await getSiteById(siteId);
    if (!site) return NextResponse.json({ ok: false, message: 'Not found.' }, { status: 404 });
    return NextResponse.json({ ok: true, site, roleKey: ctx.roleKey, permissions: ctx.permissions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    const parsedWrap = patchSchema.safeParse(await request.json());
    if (!parsedWrap.success) {
      return NextResponse.json(
        { ok: false, message: 'Invalid update request.', errors: formatZodErrors(parsedWrap.error) },
        { status: 400 }
      );
    }

    const { section, data } = parsedWrap.data;

    if (section === 'theme') {
      const ctx = await requireSitePermission(siteId, 'site:theme');
      const parsed = themeTokensSchema.safeParse(data);
      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, message: 'Invalid theme tokens.', errors: formatZodErrors(parsed.error) },
          { status: 400 }
        );
      }
      const site = await updateSite(siteId, { theme: parsed.data });
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'site',
        entityId: siteId,
        action: 'update:theme',
        summary: 'Updated site color tokens and radius preset.',
      });
      revalidatePath('/');
      return NextResponse.json({ ok: true, site });
    }

    if (section === 'brand') {
      const ctx = await requireSitePermission(siteId, 'site:settings');
      const parsed = siteBrandSchema.safeParse(data);
      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, message: 'Invalid brand details.', errors: formatZodErrors(parsed.error) },
          { status: 400 }
        );
      }
      const current = await getSiteById(siteId);
      const site = await updateSite(siteId, {
        brand: { ...current!.brand, ...parsed.data },
      });
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'site',
        entityId: siteId,
        action: 'update:brand',
        summary: 'Updated brand identity and contact details.',
      });
      revalidatePath('/');
      return NextResponse.json({ ok: true, site });
    }

    if (section === 'navigation') {
      const ctx = await requireSitePermission(siteId, 'site:navigation');
      const parsed = siteNavigationSchema.safeParse(data);
      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, message: 'Invalid navigation.', errors: formatZodErrors(parsed.error) },
          { status: 400 }
        );
      }
      const current = await getSiteById(siteId);
      const site = await updateSite(siteId, {
        navigation: {
          ...parsed.data,
          legalDocuments: current?.navigation.legalDocuments ?? [],
        },
      });
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'site',
        entityId: siteId,
        action: 'update:navigation',
        summary: 'Updated header navigation and footer link groups.',
      });
      revalidatePath('/');
      return NextResponse.json({ ok: true, site });
    }

    if (section === 'seo') {
      const ctx = await requireSitePermission(siteId, 'site:settings');
      const parsed = siteSeoSchema.safeParse(data);
      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, message: 'Invalid SEO config.', errors: formatZodErrors(parsed.error) },
          { status: 400 }
        );
      }
      const site = await updateSite(siteId, { seo: parsed.data });
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'site',
        entityId: siteId,
        action: 'update:seo',
        summary: 'Updated default SEO metadata.',
      });
      revalidatePath('/');
      return NextResponse.json({ ok: true, site });
    }

    const ctx = await requireSitePermission(siteId, 'site:settings');
    const parsedDomains = z.object({ domains: z.array(z.string().trim().min(1)) }).safeParse(data);
    if (!parsedDomains.success) {
      return NextResponse.json({ ok: false, message: 'Invalid domains.' }, { status: 400 });
    }
    const site = await updateSite(siteId, { domains: parsedDomains.data.domains });
    await writeAuditLog({
      siteId,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      entityType: 'site',
      entityId: siteId,
      action: 'update:domains',
      summary: `Updated domains: ${parsedDomains.data.domains.join(', ')}`,
    });
    return NextResponse.json({ ok: true, site });
  } catch (err) {
    return handleApiError(err);
  }
}
