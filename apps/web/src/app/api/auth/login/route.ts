import { NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyUserPassword } from '@autoweb/db';
import { createSessionToken, setSessionCookie } from '@/lib/auth';
import { ensureBootstrapped } from '@/lib/bootstrap';
import { formatZodErrors } from '@/lib/http';

const loginSchema = z.object({
  email: z.string().trim().email('Valid email required.'),
  password: z.string().min(1, 'Password required.'),
});

export async function POST(request: Request): Promise<Response> {
  await ensureBootstrapped();
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: 'Invalid credentials.', errors: formatZodErrors(parsed.error) },
      { status: 400 }
    );
  }

  const user = await verifyUserPassword(parsed.data.email, parsed.data.password);
  if (!user) {
    return NextResponse.json(
      { ok: false, message: 'Invalid email or password.' },
      { status: 401 }
    );
  }

  const token = await createSessionToken({ userId: user.id, email: user.email });
  await setSessionCookie(token);

  return NextResponse.json({ ok: true, user });
}
