import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createPasswordResetOtp,
  findUserByEmail,
  getLatestPasswordResetOtpRequestTime,
} from '@autoweb/db';
import { ensureBootstrapped } from '@/lib/bootstrap';
import { formatZodErrors } from '@/lib/http';
import { isEmailConfigured, sendPasswordResetOtpEmail } from '@/lib/mailer';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export const runtime = 'nodejs';

const requestResetSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
});

const OTP_TTL_MINUTES = 10;
const EMAIL_COOLDOWN_MS = 60_000;
const GENERIC_OK_MESSAGE =
  'If an active account exists for that email, a 6-digit verification PIN has been sent.';

export async function POST(request: Request): Promise<Response> {
  await ensureBootstrapped();

  const ip = getClientIp(request);
  const limit = checkRateLimit(`pw-reset-req:${ip}`, 5, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: `Too many reset requests. Please wait ${limit.retryAfterSeconds}s and try again.`,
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

  const parsed = requestResetSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: 'Enter a valid email address.', errors: formatZodErrors(parsed.error) },
      { status: 400 }
    );
  }

  // Check SMTP configuration before looking up the user in production so we don't leak account existence.
  const smtpReady = isEmailConfigured();
  if (!smtpReady && process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      {
        ok: false,
        message:
          'Email OTP delivery is not configured on this server. Ask your administrator to reset your password or configure SMTP/Gmail credentials.',
      },
      { status: 503 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const user = await findUserByEmail(email);

  if (!user || !user.isActive) {
    return NextResponse.json({
      ok: true,
      message: GENERIC_OK_MESSAGE,
      devPreview: !smtpReady && process.env.NODE_ENV !== 'production',
    });
  }

  const lastSentAt = await getLatestPasswordResetOtpRequestTime(email);
  if (lastSentAt) {
    const elapsed = Date.now() - Date.parse(lastSentAt);
    if (elapsed < EMAIL_COOLDOWN_MS) {
      const waitSeconds = Math.max(1, Math.ceil((EMAIL_COOLDOWN_MS - elapsed) / 1000));
      return NextResponse.json(
        {
          ok: false,
          message: `Please wait ${waitSeconds}s before requesting another PIN.`,
        },
        { status: 429 }
      );
    }
  }

  const otpCode = crypto.randomInt(100000, 1000000).toString();
  await createPasswordResetOtp({
    userId: user.id,
    email: user.email,
    otpCode,
    ttlMinutes: OTP_TTL_MINUTES,
    maxAttempts: 5,
  });

  try {
    const result = await sendPasswordResetOtpEmail({
      to: user.email,
      name: user.name,
      otpCode,
      expiresMinutes: OTP_TTL_MINUTES,
    });
    return NextResponse.json({
      ok: true,
      message: result.devPreview
        ? 'Local dev mode: SMTP is not configured, so the 6-digit PIN was printed to the server terminal.'
        : GENERIC_OK_MESSAGE,
      devPreview: result.devPreview,
    });
  } catch (err) {
    console.error('[Auto-web] Failed to send password reset OTP email:', err);
    return NextResponse.json(
      { ok: false, message: 'Could not send verification email right now. Please try again shortly.' },
      { status: 502 }
    );
  }
}
