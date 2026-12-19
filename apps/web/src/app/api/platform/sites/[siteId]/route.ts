import { NextResponse } from 'next/server';
import { z } from 'zod';
import { PERMISSIONS } from '@autoweb/core';
import { getSiteById, updateSite, writeAuditLog } from '@autoweb/db';
import { SITE_WORKFLOW, transition } from '@autoweb/workflow';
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

    const current = await getSiteById(siteId);
    if (!current) {
      return NextResponse.json({ ok: false, message: 'Site not found.' }, { status: 404 });
    }

    let nextStatus = current.status ?? 'active';
    if (parsed.data.status && parsed.data.status !== nextStatus) {
      const wf = transition({
        machine: SITE_WORKFLOW,
        currentState: nextStatus,
        targetState: parsed.data.status,
        actorPermissions: PERMISSIONS,
      });
      if (!wf.allowed) {
        return NextResponse.json(
          { ok: false, message: wf.reason },
          { status: wf.statusCode }
        );
      }
      nextStatus = wf.nextState;
    }

    const site = await updateSite(siteId, {
      ...parsed.data,
      status: nextStatus,
    });
    await writeAuditLog({
      siteId,
      actorId: admin.id,
      actorEmail: admin.email,
      entityType: 'site',
      entityId: siteId,
      action: parsed.data.status ? `workflow:site_${nextStatus}` : 'platform:update_entitlements',
      summary: parsed.data.status
        ? `Moved website status to ${nextStatus} via site-lifecycle workflow.`
        : `Updated tenant allowedPermissions=${site.allowedPermissions?.length ?? PERMISSIONS.length}.`,
    });

    return NextResponse.json({ ok: true, site });
  } catch (err) {
    return handleApiError(err);
  }
}
