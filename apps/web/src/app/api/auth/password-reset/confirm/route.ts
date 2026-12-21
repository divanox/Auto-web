import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  consumeOrFailPasswordResetOtp,
  findUserById,
  listAllSitesForUser,
  updateUserPassword,
  writeAuditLog,
} from '@autoweb/db';
import { ensureBootstrapped } from '@/lib/bootstrap';
import { formatZodErrors } from '@/lib/http';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export const runtime = 'nodejs';

const confirmResetSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit verification PIN.'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.'),
});

export async function POST(request: Request): Promise<Response> {
  await ensureBootstrapped();

  const ip = getClientIp(request);
  const limit = checkRateLimit(`pw-reset-confirm:${ip}`, 10, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: `Too many verification attempts. Please wait ${limit.retryAfterSeconds}s and try again.`,
      },
      { status: 429 }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = confirmResetSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message || 'Invalid input.',
        errors: formatZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  const result = await consumeOrFailPasswordResetOtp(
    parsed.data.email,
    parsed.data.otp
  );
  if (!result.ok) {
    if (result.reason === 'expired') {
      return NextResponse.json(
        { ok: false, message: 'This verification PIN has expired. Request a new PIN.' },
        { status: 400 }
      );
    }
    if (result.reason === 'max_attempts') {
      return NextResponse.json(
        { ok: false, message: 'Too many incorrect attempts. Request a new PIN.' },
        { status: 400 }
      );
    }
    if (result.reason === 'invalid') {
      const left = result.remainingAttempts ?? 0;
      return NextResponse.json(
        {
          ok: false,
          message: `Incorrect PIN. ${left} attempt${left === 1 ? '' : 's'} remaining.`,
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { ok: false, message: 'Invalid or expired verification PIN. Request a new PIN.' },
      { status: 400 }
    );
  }

  const user = await findUserById(result.userId);
  if (!user || !user.isActive) {
    return NextResponse.json(
      { ok: false, message: 'Account is inactive or unavailable.' },
      { status: 400 }
    );
  }

  await updateUserPassword(user.id, parsed.data.newPassword);

  const userSites = await listAllSitesForUser(user.id);
  const auditSiteIds = user.isPlatformAdmin
    ? ['platform']
    : userSites.length > 0
      ? userSites.map((s) => s.site.id)
      : ['platform'];

  for (const siteId of auditSiteIds) {
    await writeAuditLog({
      siteId,
      actorId: user.id,
      actorEmail: user.email,
      entityType: 'user',
      entityId: user.id,
      action: 'security:reset_password_otp',
      summary: `${user.email} reset their password via email OTP verification.`,
    });
  }

  return NextResponse.json({
    ok: true,
    message: 'Your password has been updated. You can now sign in.',
  });
}
