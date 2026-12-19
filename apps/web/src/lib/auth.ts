import { SignJWT, jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';
import {
  ForbiddenError,
  UnauthorizedError,
  assertPermission,
  type Permission,
  type TenantAuthContext,
} from '@autoweb/core';
import { findUserById, getTenantAuthContext } from '@autoweb/db';

const COOKIE_NAME = 'autoweb_session';

function getSecretKey(): Uint8Array {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return new TextEncoder().encode(configured);
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be set to at least 16 characters in production.');
  }
  return new TextEncoder().encode('autoweb-local-dev-secret-change-in-production');
}

export async function createSessionToken(payload: {
  userId: string;
  email: string;
}): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string | undefined
): Promise<{ userId: string; email: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.userId !== 'string' || typeof payload.email !== 'string') {
      return null;
    }
    return { userId: payload.userId, email: payload.email };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const hdrs = await headers();
  const proto = hdrs.get('x-forwarded-proto') ?? '';
  const host = hdrs.get('host') ?? '';
  const isLocalHost =
    host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const secure =
    process.env.COOKIE_SECURE === 'true'
      ? true
      : process.env.COOKIE_SECURE === 'false'
        ? false
        : proto === 'https' || (process.env.NODE_ENV === 'production' && !isLocalHost);

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSessionFromCookies(): Promise<{
  userId: string;
  email: string;
} | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireSitePermission(
  siteId: string,
  permission: Permission
): Promise<TenantAuthContext> {
  const session = await getSessionFromCookies();
  if (!session) {
    throw new UnauthorizedError();
  }
  const ctx = await getTenantAuthContext(session.userId, siteId);
  if (!ctx) {
    throw new ForbiddenError(permission, 'You do not have access to this site.');
  }
  assertPermission(ctx.permissions, permission);
  return ctx;
}

export async function requirePlatformAdmin() {
  const session = await getSessionFromCookies();
  if (!session) {
    throw new UnauthorizedError();
  }
  const user = await findUserById(session.userId);
  if (!user || !user.isPlatformAdmin) {
    throw new ForbiddenError('site:delete', 'Platform Super-Admin access required.');
  }
  return user;
}
