import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  listInquiries,
  updateInquiryStatus,
  writeAuditLog,
} from '@autoweb/db';
import { INQUIRY_WORKFLOW, transition } from '@autoweb/workflow';
import { requireSitePermission } from '@/lib/auth';
import { handleApiError } from '@/lib/http';

export async function GET(
  _req: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    await requireSitePermission(siteId, 'inquiries:read');
    const inquiries = await listInquiries(siteId);
    return NextResponse.json({ ok: true, inquiries });
  } catch (err) {
    return handleApiError(err);
  }
}

const patchSchema = z.object({
  inquiryId: z.string().min(1),
  targetState: z.enum(['new', 'contacted', 'qualified', 'proposal', 'closed']),
  notes: z.string().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
): Promise<Response> {
  try {
    const { siteId } = await context.params;
    const ctx = await requireSitePermission(siteId, 'inquiries:manage');
    const parsed = patchSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ ok: false, message: 'Invalid inquiry update.' }, { status: 400 });
    }
    const existing = (await listInquiries(siteId)).find((i) => i.id === parsed.data.inquiryId);
    if (!existing) {
      return NextResponse.json({ ok: false, message: 'Inquiry not found.' }, { status: 404 });
    }
    const check = transition({
      machine: INQUIRY_WORKFLOW,
      currentState: existing.status,
      targetState: parsed.data.targetState,
      actorPermissions: ctx.permissions,
    });
    if (!check.allowed) {
      return NextResponse.json({ ok: false, message: check.reason }, { status: check.statusCode });
    }
    const inquiry = await updateInquiryStatus(
      siteId,
      existing.id,
      check.nextState,
      parsed.data.notes
    );
    await writeAuditLog({
      siteId,
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      entityType: 'inquiry',
      entityId: existing.id,
      action: `workflow:${check.nextState}`,
      summary: `Moved inquiry from ${existing.companyName} to ${check.nextState}.`,
    });
    return NextResponse.json({ ok: true, inquiry });
  } catch (err) {
    return handleApiError(err);
  }
}
