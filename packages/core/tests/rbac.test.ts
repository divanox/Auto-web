import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_ROLE_PERMISSIONS,
  ForbiddenError,
  assertPermission,
  hasPermission,
  normalizeDomain,
  resolveEffectivePermissions,
  resolvePermissions,
  sanitizeHexColor,
  sanitizeSafeUrl,
} from '../src/index.ts';

describe('@autoweb/core RBAC & security helpers', () => {
  it('grants owner every permission and restricts admin from site:delete', () => {
    assert.equal(hasPermission(DEFAULT_ROLE_PERMISSIONS.owner, 'site:delete'), true);
    assert.equal(hasPermission(DEFAULT_ROLE_PERMISSIONS.admin, 'site:delete'), false);
    assert.equal(hasPermission(DEFAULT_ROLE_PERMISSIONS.admin, 'users:manage'), true);
  });

  it('prevents editors from publishing or managing users', () => {
    assert.equal(hasPermission(DEFAULT_ROLE_PERMISSIONS.editor, 'pages:write'), true);
    assert.equal(hasPermission(DEFAULT_ROLE_PERMISSIONS.editor, 'pages:publish'), false);
    assert.equal(hasPermission(DEFAULT_ROLE_PERMISSIONS.editor, 'users:manage'), false);
  });

  it('merges custom permissions cleanly without duplicates', () => {
    const perms = resolvePermissions('editor', ['pages:publish', 'pages:write']);
    assert.equal(hasPermission(perms, 'pages:publish'), true);
    assert.equal(perms.filter((p) => p === 'pages:write').length, 1);
  });

  it('enforces per-tenant permission ceiling even for tenant owner, while bypassing for platform admin', () => {
    const tenantOwnerPerms = resolveEffectivePermissions({
      roleKey: 'owner',
      customPermissions: ['site:theme'],
      siteAllowedPermissions: ['site:read', 'pages:read', 'pages:write', 'inquiries:read'],
      isPlatformAdmin: false,
    });
    assert.equal(hasPermission(tenantOwnerPerms, 'pages:write'), true);
    assert.equal(hasPermission(tenantOwnerPerms, 'site:theme'), false);
    assert.equal(hasPermission(tenantOwnerPerms, 'users:manage'), false);
    assert.equal(hasPermission(tenantOwnerPerms, 'site:delete'), false);

    const superAdminPerms = resolveEffectivePermissions({
      roleKey: 'viewer',
      siteAllowedPermissions: ['site:read'],
      isPlatformAdmin: true,
    });
    assert.equal(hasPermission(superAdminPerms, 'site:delete'), true);
    assert.equal(hasPermission(superAdminPerms, 'users:manage'), true);
  });

  it('throws ForbiddenError when permission is missing', () => {
    assert.throws(
      () => assertPermission(DEFAULT_ROLE_PERMISSIONS.viewer, 'pages:write'),
      (err: unknown) => err instanceof ForbiddenError && err.statusCode === 403
    );
  });

  it('sanitizes hex colors, URLs, and Host headers safely', () => {
    assert.equal(sanitizeHexColor('#0037B0', '#000000'), '#0037B0');
    assert.equal(sanitizeHexColor('red; background:url(x)', '#0037B0'), '#0037B0');
    assert.equal(sanitizeSafeUrl('javascript:alert(1)', '#'), '#');
    assert.equal(sanitizeSafeUrl('https://smartmavenorbit.com', '#'), 'https://smartmavenorbit.com');
    assert.equal(sanitizeSafeUrl('/solutions', '#'), '/solutions');
    assert.equal(normalizeDomain('SmartMavenOrbit.com:443'), 'smartmavenorbit.com');
  });
});
