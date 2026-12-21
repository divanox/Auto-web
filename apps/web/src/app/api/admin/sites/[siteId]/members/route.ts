import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  PERMISSIONS,
  SYSTEM_ROLE_KEYS,
  canAccessMemberHierarchy,
  canAssignRole,
} from '@autoweb/core';
import {
  assignMembership,
  createUser,
  findUserByEmail,
  getHiddenHierarchyActors,
  getSiteById,
  listAuditLogs,
  listSiteMembers,
  updateUserPassword,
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

    const members = canManageUsers
      ? (await listSiteMembers(siteId)).filter((m) =>
          canAccessMemberHierarchy({
            actorIsPlatformAdmin: ctx.isPlatformAdmin,
            actorRoleKey: ctx.roleKey,
            targetIsPlatformAdmin: Boolean(m.user.isPlatformAdmin),
            targetRoleKey: m.roleKey,
          })
        )
      : [];

    let auditLogs = canReadAudit ? await listAuditLogs(siteId, 40) : [];
    if (canReadAudit && !ctx.isPlatformAdmin) {
      const hidden = await getHiddenHierarchyActors({
        siteId,
        actorIsPlatformAdmin: false,
        actorRoleKey: ctx.roleKey,
      });
      auditLogs = auditLogs.filter((log) => {
        if (hidden.userIds.has(log.actorId)) return false;
        if (hidden.emails.has(log.actorEmail.toLowerCase())) return false;
        if (
          (log.entityType === 'membership' && hidden.membershipIds.has(log.entityId)) ||
          (log.entityType === 'user' && hidden.userIds.has(log.entityId))
        ) {
          return false;
        }
        const lowerSummary = log.summary.toLowerCase();
        for (const email of hidden.emails) {
          if (lowerSummary.includes(email)) return false;
        }
        return true;
      });
    }

    return NextResponse.json({
      ok: true,
      members,
      auditLogs,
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

    // Prevent non-platform admins from assigning roles above their own hierarchy rank.
    if (
      !canAssignRole({
        actorIsPlatformAdmin: ctx.isPlatformAdmin,
        actorRoleKey: ctx.roleKey,
        targetRoleKey: parsed.data.roleKey,
      })
    ) {
      return NextResponse.json(
        { ok: false, message: 'You cannot assign a role higher than your own.' },
        { status: 403 }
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
    if (existing && !ctx.isPlatformAdmin) {
      if (existing.isPlatformAdmin) {
        return NextResponse.json(
          { ok: false, message: 'You cannot modify this account.' },
          { status: 403 }
        );
      }
      const existingMember = (await listSiteMembers(siteId)).find(
        (m) => m.userId === existing.id
      );
      if (
        existingMember &&
        !canAccessMemberHierarchy({
          actorIsPlatformAdmin: false,
          actorRoleKey: ctx.roleKey,
          targetIsPlatformAdmin: false,
          targetRoleKey: existingMember.roleKey,
        })
      ) {
        return NextResponse.json(
          { ok: false, message: 'You cannot modify a higher-hierarchy member.' },
          { status: 403 }
        );
      }
    }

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

const resetPasswordSchema = z.object({
  userId: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    const ctx = await requireSitePermission(siteId, 'users:manage');
    const parsed = resetPasswordSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: 'Invalid password reset input.', errors: formatZodErrors(parsed.error) },
        { status: 400 }
      );
    }

    // Ensure the target user belongs to this tenant site and is within the caller's hierarchy.
    const siteMembers = await listSiteMembers(siteId);
    const target = siteMembers.find((m) => m.userId === parsed.data.userId);
    if (
      !target ||
      !canAccessMemberHierarchy({
        actorIsPlatformAdmin: ctx.isPlatformAdmin,
        actorRoleKey: ctx.roleKey,
        targetIsPlatformAdmin: Boolean(target.user.isPlatformAdmin),
        targetRoleKey: target.roleKey,
      })
    ) {
      return NextResponse.json(
        { ok: false, message: 'Member not found on this website.' },
        { status: 404 }
      );
    }

    await updateUserPassword(target.userId, parsed.data.newPassword);
    await writeAuditLog({
      siteId,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      entityType: 'membership',
      entityId: target.id,
      action: 'security:reset_password',
      summary: `Reset password for ${target.user.email}.`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
