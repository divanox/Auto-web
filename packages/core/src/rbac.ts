import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSIONS,
  ROLE_HIERARCHY_RANK,
  type Permission,
  type SystemRoleKey,
} from './permissions.ts';
import type { MembershipRecord } from './types.ts';

export class ForbiddenError extends Error {
  readonly statusCode = 403;
  readonly permission: Permission;

  constructor(permission: Permission, message?: string) {
    super(message ?? `Missing required permission: ${permission}`);
    this.name = 'ForbiddenError';
    this.permission = permission;
  }
}

export class UnauthorizedError extends Error {
  readonly statusCode = 401;

  constructor(message = 'Authentication required.') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export function resolvePermissions(
  roleKey: SystemRoleKey,
  customPermissions?: readonly Permission[]
): Permission[] {
  const base = DEFAULT_ROLE_PERMISSIONS[roleKey] ?? [];
  if (!customPermissions || customPermissions.length === 0) {
    return [...base];
  }
  return Array.from(new Set([...base, ...customPermissions]));
}

/**
 * Computes effective permissions after applying the Platform Super-Admin's
 * per-tenant ceiling (`siteAllowedPermissions`). Platform Super-Admins always
 * retain full permissions across every site.
 */
export function resolveEffectivePermissions(params: {
  roleKey: SystemRoleKey;
  customPermissions?: readonly Permission[];
  siteAllowedPermissions?: readonly Permission[];
  isPlatformAdmin?: boolean;
}): Permission[] {
  if (params.isPlatformAdmin) {
    return [...PERMISSIONS];
  }
  const userPerms = resolvePermissions(params.roleKey, params.customPermissions);
  if (!params.siteAllowedPermissions) {
    return userPerms;
  }
  const ceiling = new Set(params.siteAllowedPermissions);
  return userPerms.filter((perm) => ceiling.has(perm));
}

export function resolveMembershipPermissions(
  membership: Pick<MembershipRecord, 'roleKey' | 'customPermissions'>,
  siteAllowedPermissions?: readonly Permission[],
  isPlatformAdmin?: boolean
): Permission[] {
  return resolveEffectivePermissions({
    roleKey: membership.roleKey,
    customPermissions: membership.customPermissions,
    siteAllowedPermissions,
    isPlatformAdmin,
  });
}

export function hasPermission(
  permissions: readonly Permission[],
  required: Permission
): boolean {
  return permissions.includes(required);
}

export function hasAllPermissions(
  permissions: readonly Permission[],
  required: readonly Permission[]
): boolean {
  return required.every((perm) => permissions.includes(perm));
}

export function assertPermission(
  permissions: readonly Permission[],
  required: Permission
): void {
  if (!hasPermission(permissions, required)) {
    throw new ForbiddenError(required);
  }
}

/**
 * Returns true when the actor is allowed to view or manage a target member
 * based on role hierarchy. Non-platform admins can never see or manage
 * platform super-admins or members with a strictly higher role rank.
 */
export function canAccessMemberHierarchy(params: {
  actorIsPlatformAdmin?: boolean;
  actorRoleKey: SystemRoleKey;
  targetIsPlatformAdmin?: boolean;
  targetRoleKey: SystemRoleKey;
}): boolean {
  if (params.actorIsPlatformAdmin) return true;
  if (params.targetIsPlatformAdmin) return false;
  return ROLE_HIERARCHY_RANK[params.targetRoleKey] <= ROLE_HIERARCHY_RANK[params.actorRoleKey];
}

/**
 * Returns true when the actor is allowed to assign `targetRoleKey`.
 * Non-platform admins cannot assign roles strictly above their own rank.
 */
export function canAssignRole(params: {
  actorIsPlatformAdmin?: boolean;
  actorRoleKey: SystemRoleKey;
  targetRoleKey: SystemRoleKey;
}): boolean {
  if (params.actorIsPlatformAdmin) return true;
  return ROLE_HIERARCHY_RANK[params.targetRoleKey] <= ROLE_HIERARCHY_RANK[params.actorRoleKey];
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function sanitizeHexColor(value: string, fallback: string): string {
  return HEX_COLOR_RE.test(value.trim()) ? value.trim() : fallback;
}

export function sanitizeSafeUrl(value: string | undefined, fallback = '#'): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:')
  ) {
    return trimmed;
  }
  return fallback;
}

export function normalizeDomain(hostHeader: string | null | undefined): string {
  if (!hostHeader) return '';
  return hostHeader.split(':')[0].trim().toLowerCase();
}
