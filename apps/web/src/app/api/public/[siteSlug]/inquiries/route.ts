import { NextResponse } from 'next/server';
import { createInquiry, getSiteBySlug } from '@autoweb/db';
import { publicInquirySchema } from '@autoweb/theme-sdk';
import { ensureBootstrapped } from '@/lib/bootstrap';
import { formatZodErrors } from '@/lib/http';

export async function POST(
  request: Request,
  context: { params: Promise<{ siteSlug: string }> }
): Promise<Response> {
  await ensureBootstrapped();
  const { siteSlug } = await context.params;
  const site = await getSiteBySlug(siteSlug);
  if (!site) {
    return NextResponse.json({ ok: false, message: 'Site not found.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = publicInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: 'Please correct the highlighted fields.',
        errors: formatZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json({ ok: true, message: 'Inquiry recorded.' });
  }

  await createInquiry({
    siteId: site.id,
    fullName: parsed.data.fullName,
    email: parsed.data.email,
    companyName: parsed.data.companyName,
    phone: parsed.data.phone || undefined,
    service: parsed.data.service,
    projectDetails: parsed.data.projectDetails,
  });

  return NextResponse.json({
    ok: true,
    message: 'Thank you. Your inquiry has been recorded for this site team.',
  });
}
