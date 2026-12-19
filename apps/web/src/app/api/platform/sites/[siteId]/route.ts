import { NextResponse } from 'next/server';
import { z } from 'zod';
import { PERMISSIONS } from '@autoweb/core';
import { updateSite, writeAuditLog } from '@autoweb/db';
import { requirePlatformAdmin } from '@/lib/auth';
import { formatZodErrors, handleApiError } from '@/lib/http';

const patchSchema = z.object({
  status: z.enum(['active', 'suspended']).optional(),
  allowedPermissions: z.array(z.enum(PERMISSIONS)).min(1).optional(),
  domains: z.array(z.string().trim().min(1)).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const admin = await requirePlatformAdmin();
    const { siteId } = await context.params;
    const parsed = patchSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: 'Invalid tenant update.', errors: formatZodErrors(parsed.error) },
        { status: 400 }
      );
    }

    const site = await updateSite(siteId, parsed.data);
    await writeAuditLog({
      siteId,
      actorId: admin.id,
      actorEmail: admin.email,
      entityType: 'site',
      entityId: siteId,
      action: 'platform:update_entitlements',
      summary: `Updated tenant status=${site.status ?? 'active'}, allowedPermissions=${site.allowedPermissions?.length ?? PERMISSIONS.length}.`,
    });

    return NextResponse.json({ ok: true, site });
  } catch (err) {
    return handleApiError(err);
  }
}
