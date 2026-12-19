import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  addPageSection,
  createPage,
  deletePageSection,
  duplicatePageSection,
  getPageById,
  listPageSections,
  listPages,
  reorderPageSections,
  updatePageSection,
  updatePageStatus,
  writeAuditLog,
} from '@autoweb/db';
import { PAGE_WORKFLOW, transition } from '@autoweb/workflow';
import { requireSitePermission } from '@/lib/auth';
import { formatZodErrors, handleApiError } from '@/lib/http';
import { getThemePack } from '@/lib/themeRegistry';

export async function GET(
  _req: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    await requireSitePermission(siteId, 'pages:read');
    const pages = await listPages(siteId);
    const enriched = await Promise.all(
      pages.map(async (page) => ({
        ...page,
        sections: await listPageSections(siteId, page.id),
      }))
    );
    return NextResponse.json({ ok: true, pages: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}

const postSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create_page'),
    title: z.string().trim().min(1),
    slug: z.string().trim(),
  }),
  z.object({
    action: z.literal('add_section'),
    pageId: z.string().min(1),
    templateSlug: z.string().min(1),
    themeId: z.string().default('corporate-b2b'),
  }),
  z.object({
    action: z.literal('update_section'),
    sectionId: z.string().min(1),
    templateSlug: z.string().min(1),
    themeId: z.string().default('corporate-b2b'),
    draftContent: z.record(z.unknown()).optional(),
    isVisible: z.boolean().optional(),
    surface: z.enum(['light', 'dark']).optional(),
  }),
  z.object({
    action: z.literal('delete_section'),
    sectionId: z.string().min(1),
  }),
  z.object({
    action: z.literal('reorder_sections'),
    pageId: z.string().min(1),
    orderedSectionIds: z.array(z.string().min(1)).min(1),
  }),
  z.object({
    action: z.literal('duplicate_section'),
    sectionId: z.string().min(1),
  }),
  z.object({
    action: z.literal('transition_page'),
    pageId: z.string().min(1),
    targetState: z.enum(['draft', 'in_review', 'approved', 'published']),
  }),
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    const parsed = postSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: 'Invalid page action.', errors: formatZodErrors(parsed.error) },
        { status: 400 }
      );
    }
    const body = parsed.data;

    if (body.action === 'create_page') {
      const ctx = await requireSitePermission(siteId, 'pages:write');
      const page = await createPage({
        siteId,
        title: body.title,
        slug: body.slug,
        actorEmail: ctx.user.email,
      });
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'page',
        entityId: page.id,
        action: 'create:page',
        summary: `Created page "${page.title}".`,
      });
      return NextResponse.json({ ok: true, page }, { status: 201 });
    }

    if (body.action === 'add_section') {
      const ctx = await requireSitePermission(siteId, 'pages:write');
      const def = getThemePack(body.themeId).sections.find(
        (s) => s.slug === body.templateSlug
      );
      if (!def) {
        return NextResponse.json({ ok: false, message: 'Unknown section template.' }, { status: 400 });
      }
      const section = await addPageSection({
        siteId,
        pageId: body.pageId,
        templateSlug: def.slug,
        config: { surface: def.defaultSurface },
        content: def.defaultContent as Record<string, unknown>,
      });
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'section',
        entityId: section.id,
        action: 'add:section',
        summary: `Added "${def.label}" section.`,
      });
      return NextResponse.json({ ok: true, section }, { status: 201 });
    }

    if (body.action === 'update_section') {
      const ctx = await requireSitePermission(siteId, 'pages:write');
      const def = getThemePack(body.themeId).sections.find(
        (s) => s.slug === body.templateSlug
      );
      if (!def) {
        return NextResponse.json({ ok: false, message: 'Unknown section template.' }, { status: 400 });
      }
      let validatedContent: Record<string, unknown> | undefined;
      if (body.draftContent !== undefined) {
        const contentParsed = def.schema.safeParse(body.draftContent);
        if (!contentParsed.success) {
          return NextResponse.json(
            {
              ok: false,
              message: 'Please correct the section fields.',
              errors: formatZodErrors(contentParsed.error),
            },
            { status: 400 }
          );
        }
        validatedContent = contentParsed.data as Record<string, unknown>;
      }
      const section = await updatePageSection(siteId, body.sectionId, {
        ...(validatedContent ? { draftContent: validatedContent } : {}),
        ...(body.isVisible !== undefined ? { isVisible: body.isVisible } : {}),
        ...(body.surface ? { config: { surface: body.surface } } : {}),
      });
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'section',
        entityId: section.id,
        action: 'update:section',
        summary: `Saved draft changes for "${def.label}".`,
      });
      return NextResponse.json({ ok: true, section });
    }

    if (body.action === 'delete_section') {
      const ctx = await requireSitePermission(siteId, 'pages:write');
      await deletePageSection(siteId, body.sectionId);
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'section',
        entityId: body.sectionId,
        action: 'delete:section',
        summary: 'Removed section from page.',
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'reorder_sections') {
      const ctx = await requireSitePermission(siteId, 'pages:write');
      const sections = await reorderPageSections(
        siteId,
        body.pageId,
        body.orderedSectionIds
      );
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'page',
        entityId: body.pageId,
        action: 'reorder:sections',
        summary: `Reordered ${sections.length} sections on page.`,
      });
      return NextResponse.json({ ok: true, sections });
    }

    if (body.action === 'duplicate_section') {
      const ctx = await requireSitePermission(siteId, 'pages:write');
      const section = await duplicatePageSection(siteId, body.sectionId);
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'section',
        entityId: section.id,
        action: 'duplicate:section',
        summary: `Duplicated section "${section.templateSlug}".`,
      });
      return NextResponse.json({ ok: true, section }, { status: 201 });
    }

    // transition_page via @autoweb/workflow
    const ctx = await requireSitePermission(siteId, 'pages:read');
    const page = await getPageById(siteId, body.pageId);
    if (!page) {
      return NextResponse.json({ ok: false, message: 'Page not found.' }, { status: 404 });
    }
    const result = transition({
      machine: PAGE_WORKFLOW,
      currentState: page.status,
      targetState: body.targetState,
      actorPermissions: ctx.permissions,
    });
    if (!result.allowed) {
      return NextResponse.json(
        { ok: false, message: result.reason },
        { status: result.statusCode }
      );
    }
    const updated = await updatePageStatus(siteId, page.id, result.nextState, ctx.user.email);
    await writeAuditLog({
      siteId,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      entityType: 'page',
      entityId: page.id,
      action: `workflow:${result.nextState}`,
      summary: `Moved page "${page.title}" from ${page.status} to ${result.nextState}.`,
    });
    if (result.nextState === 'published') {
      revalidatePath('/');
    }
    return NextResponse.json({ ok: true, page: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
