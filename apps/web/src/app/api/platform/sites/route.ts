import { NextResponse } from 'next/server';
import { z } from 'zod';
import { PERMISSIONS } from '@autoweb/core';
import {
  assignMembership,
  createSite,
  createUser,
  findUserByEmail,
  listSiteMembers,
  listSites,
  writeAuditLog,
} from '@autoweb/db';
import { requirePlatformAdmin } from '@/lib/auth';
import { formatZodErrors, handleApiError } from '@/lib/http';
import { getPaletteById, getTemplateById } from '@/lib/templates';
import { getThemePack } from '@/lib/themeRegistry';

export async function GET(): Promise<Response> {
  try {
    await requirePlatformAdmin();
    const sites = await listSites();
    const enriched = await Promise.all(
      sites.map(async (site) => ({
        site,
        memberCount: (await listSiteMembers(site.id)).length,
      }))
    );
    return NextResponse.json({ ok: true, sites: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}

const createSiteSchema = z.object({
  brandName: z.string().trim().min(2, 'Brand name is required.'),
  slug: z.string().trim().min(2, 'Slug is required.'),
  domain: z.string().trim().optional(),
  tagline: z.string().trim().optional(),
  templateId: z.string().trim().default('corporate-dual-vertical'),
  paletteId: z.string().trim().default('royal-navy'),
  themeId: z.string().trim().default('corporate-b2b'),
  allowedPermissions: z.array(z.enum(PERMISSIONS)).min(1, 'Select at least one permission.'),
  ownerEmail: z.string().trim().email().optional().or(z.literal('')),
  ownerName: z.string().trim().optional(),
  ownerPassword: z.string().min(8).optional().or(z.literal('')),
});

export async function POST(request: Request): Promise<Response> {
  try {
    const admin = await requirePlatformAdmin();
    const parsed = createSiteSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: 'Invalid tenant configuration.', errors: formatZodErrors(parsed.error) },
        { status: 400 }
      );
    }
    const input = parsed.data;
    const template = getTemplateById(input.templateId);
    const palette = getPaletteById(input.paletteId);
    const theme = getThemePack(template.themeId || input.themeId);

    const starterSections = template.starterSections;

    const site = await createSite({
      slug: input.slug,
      domains: input.domain ? [input.domain] : [],
      themeId: theme.id,
      allowedPermissions: input.allowedPermissions,
      brand: {
        legalName: input.brandName,
        shortName: input.brandName,
        tagline: input.tagline || input.brandName.toUpperCase(),
        positioning: `${input.brandName} official website.`,
        logoIconUrl: '',
        copyrightNotice: `© ${input.brandName}. All rights reserved.`,
        contactChannels: [],
      },
      theme: palette.tokens,
      navigation: {
        primaryLinks: [
          { label: 'Home', href: '#home' },
          { label: 'Contact', href: '#contact' },
        ],
        ctaLabel: 'Contact Us',
        ctaHref: '#contact',
        footerGroups: [],
        legalDocuments: [],
      },
      seo: {
        title: input.brandName,
        titleTemplate: `%s | ${input.brandName}`,
        description: `${input.brandName} official website.`,
        locale: 'en_US',
      },
      starterSections,
    });

    if (input.ownerEmail && input.ownerPassword) {
      let existing = await findUserByEmail(input.ownerEmail);
      const userId = existing
        ? existing.id
        : (
            await createUser({
              email: input.ownerEmail,
              name: input.ownerName?.trim() || input.brandName + ' Owner',
              password: input.ownerPassword,
            })
          ).id;
      await assignMembership({
        userId,
        siteId: site.id,
        roleKey: 'owner',
      });
    }

    await writeAuditLog({
      siteId: site.id,
      actorId: admin.id,
      actorEmail: admin.email,
      entityType: 'site',
      entityId: site.id,
      action: 'platform:create_site',
      summary: `Created tenant "${site.brand.shortName}" with ${input.allowedPermissions.length} allowed permissions.`,
    });

    return NextResponse.json({ ok: true, site }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
