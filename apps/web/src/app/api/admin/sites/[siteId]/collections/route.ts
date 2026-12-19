import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createCollectionItem,
  deleteCollectionItem,
  listCollectionItems,
  listCollections,
  writeAuditLog,
} from '@autoweb/db';
import { buildZodFromFieldSpecs } from '@autoweb/form-engine';
import { requireSitePermission } from '@/lib/auth';
import { formatZodErrors, handleApiError } from '@/lib/http';

export async function GET(
  _req: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    await requireSitePermission(siteId, 'collections:read');
    const collections = await listCollections(siteId);
    const enriched = await Promise.all(
      collections.map(async (col) => ({
        ...col,
        items: await listCollectionItems(siteId, col.slug),
      }))
    );
    return NextResponse.json({ ok: true, collections: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('add_item'),
    collectionSlug: z.string().min(1),
    data: z.record(z.unknown()),
  }),
  z.object({
    action: z.literal('delete_item'),
    itemId: z.string().min(1),
  }),
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: 'Invalid collection request.' },
        { status: 400 }
      );
    }

    if (parsed.data.action === 'delete_item') {
      const ctx = await requireSitePermission(siteId, 'collections:delete');
      await deleteCollectionItem(siteId, parsed.data.itemId);
      await writeAuditLog({
        siteId,
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        entityType: 'collection',
        entityId: parsed.data.itemId,
        action: 'delete:item',
        summary: 'Deleted collection item.',
      });
      return NextResponse.json({ ok: true });
    }

    const addAction = parsed.data;
    const ctx = await requireSitePermission(siteId, 'collections:write');
    const collections = await listCollections(siteId);
    const col = collections.find((c) => c.slug === addAction.collectionSlug);
    if (!col) {
      return NextResponse.json({ ok: false, message: 'Collection not found.' }, { status: 404 });
    }
    const { schema } = buildZodFromFieldSpecs(col.fields);
    const itemParsed = schema.safeParse(addAction.data);
    if (!itemParsed.success) {
      return NextResponse.json(
        { ok: false, message: 'Validation failed.', errors: formatZodErrors(itemParsed.error) },
        { status: 400 }
      );
    }

    const item = await createCollectionItem({
      siteId,
      collectionSlug: col.slug,
      data: itemParsed.data,
      status: 'published',
    });
    await writeAuditLog({
      siteId,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      entityType: 'collection',
      entityId: item.id,
      action: 'create:item',
      summary: `Added item to "${col.name}".`,
    });
    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
