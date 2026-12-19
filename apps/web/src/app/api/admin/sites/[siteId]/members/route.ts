import { NextResponse } from 'next/server';
import { z } from 'zod';
import { PERMISSIONS, SYSTEM_ROLE_KEYS } from '@autoweb/core';
import {
  assignMembership,
  createUser,
  findUserByEmail,
  getSiteById,
  listAuditLogs,
  listSiteMembers,
  writeAuditLog,
} from '@autoweb/db';
import { requireSitePermission } from '@/lib/auth';
import { formatZodErrors, handleApiError } from '@/lib/http';

export async function GET(
  _req: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    const ctx = await requireSitePermission(siteId, 'site:read');
    const canManageUsers = ctx.permissions.includes('users:manage');
    const canReadAudit = ctx.permissions.includes('audit:read');
    return NextResponse.json({
      ok: true,
      members: canManageUsers ? await listSiteMembers(siteId) : [],
      auditLogs: canReadAudit ? await listAuditLogs(siteId, 40) : [],
    });
  } catch (err) {
    return handleApiError(err);
  }
}

const inviteSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  roleKey: z.enum(SYSTEM_ROLE_KEYS),
  customPermissions: z.array(z.enum(PERMISSIONS)).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    const ctx = await requireSitePermission(siteId, 'users:manage');
    const parsed = inviteSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: 'Invalid member input.', errors: formatZodErrors(parsed.error) },
        { status: 400 }
      );
    }

    // Clamp customPermissions to the tenant's allowedPermissions ceiling
    // unless caller is the global Platform Super-Admin.
    const site = await getSiteById(siteId);
    const ceiling =
      ctx.isPlatformAdmin || !site?.allowedPermissions
        ? new Set(PERMISSIONS)
        : new Set(site.allowedPermissions);
    const safeCustom = (parsed.data.customPermissions ?? []).filter((p) =>
      ceiling.has(p)
    );

    const existing = await findUserByEmail(parsed.data.email);
    const userId = existing
      ? existing.id
      : (
          await createUser({
            email: parsed.data.email,
            name: parsed.data.name,
            password: parsed.data.password,
          })
        ).id;

    const membership = await assignMembership({
      userId,
      siteId,
      roleKey: parsed.data.roleKey,
      customPermissions: safeCustom,
    });
    await writeAuditLog({
      siteId,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      entityType: 'membership',
      entityId: membership.id,
      action: `assign:${parsed.data.roleKey}`,
      summary: `Assigned role "${parsed.data.roleKey}" (${safeCustom.length} extra perms) to ${parsed.data.email}.`,
    });
    return NextResponse.json({ ok: true, membership }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
