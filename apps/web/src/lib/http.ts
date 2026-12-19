import { NextResponse } from 'next/server';
import { ForbiddenError, UnauthorizedError } from '@autoweb/core';
import type { ZodError } from 'zod';

export function formatZodErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function handleApiError(error: unknown): Response {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json({ ok: false, message: error.message }, { status: 401 });
  }
  if (error instanceof ForbiddenError) {
    return NextResponse.json({ ok: false, message: error.message }, { status: 403 });
  }
  const message =
    error instanceof Error ? error.message : 'An unexpected server error occurred.';
  return NextResponse.json({ ok: false, message }, { status: 400 });
}
