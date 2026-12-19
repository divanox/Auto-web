'use client';

import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { publicInquirySchema } from '@autoweb/theme-sdk';

interface ContactFormClientProps {
  siteSlug: string;
  serviceOptions: Array<{ value: string; label: string }>;
  submitLabel: string;
}

export function ContactFormClient({
  siteSlug,
  serviceOptions,
  submitLabel,
}: ContactFormClientProps) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    companyName: '',
    phone: '',
    service: '',
    projectDetails: '',
    website: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);

    const parsed = publicInquirySchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(siteSlug)}/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        errors?: Record<string, string>;
      };
      if (!res.ok || !json.ok) {
        if (json.errors) setErrors(json.errors);
        setStatus({ ok: false, message: json.message || 'Unable to submit inquiry.' });
        return;
      }
      setStatus({ ok: true, message: json.message || 'Inquiry received.' });
      setForm({
        fullName: '',
        email: '',
        companyName: '',
        phone: '',
        service: '',
        projectDetails: '',
        website: '',
      });
    } catch {
      setStatus({ ok: false, message: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  }

  const inputStyle =
    'w-full rounded border border-[var(--aw-outline)] bg-white px-3.5 py-2.5 text-sm text-[var(--aw-on-surface)] focus:border-[var(--aw-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--aw-primary)]';

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-lg border border-[var(--aw-outline)] bg-white p-6 lg:p-8 flex flex-col gap-4"
    >
      <div className="hidden" aria-hidden="true">
        <input
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={(e) => setForm({ ...form, website: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-[var(--aw-on-surface)]">
          Full Name *
          <input
            className={inputStyle}
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="Your full name"
          />
          {errors.fullName && <span className="text-xs text-red-600">{errors.fullName}</span>}
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium text-[var(--aw-on-surface)]">
          Business Email *
          <input
            type="email"
            className={inputStyle}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="name@company.com"
          />
          {errors.email && <span className="text-xs text-red-600">{errors.email}</span>}
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium text-[var(--aw-on-surface)]">
          Company Name *
          <input
            className={inputStyle}
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            placeholder="Organization name"
          />
          {errors.companyName && (
            <span className="text-xs text-red-600">{errors.companyName}</span>
          )}
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium text-[var(--aw-on-surface)]">
          Phone Number
          <input
            type="tel"
            className={inputStyle}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="Contact number"
          />
          {errors.phone && <span className="text-xs text-red-600">{errors.phone}</span>}
        </label>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-[var(--aw-on-surface)]">
        Service Required *
        <select
          className={inputStyle}
          value={form.service}
          onChange={(e) => setForm({ ...form, service: e.target.value })}
        >
          <option value="">Select a service category</option>
          {serviceOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {errors.service && <span className="text-xs text-red-600">{errors.service}</span>}
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-[var(--aw-on-surface)]">
        Project Details *
        <textarea
          rows={4}
          className={inputStyle}
          value={form.projectDetails}
          onChange={(e) => setForm({ ...form, projectDetails: e.target.value })}
          placeholder="Describe your operational workload, software scope, or timeline."
        />
        {errors.projectDetails && (
          <span className="text-xs text-red-600">{errors.projectDetails}</span>
        )}
      </label>

      {status && (
        <div
          role={status.ok ? 'status' : 'alert'}
          className={`flex items-start gap-2 rounded border px-4 py-3 text-sm ${
            status.ok
              ? 'border-blue-300 bg-blue-50 text-blue-900'
              : 'border-red-300 bg-red-50 text-red-800'
          }`}
        >
          {status.ok ? (
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <span>{status.message}</span>
        </div>
      )}

      <div className="pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded bg-[var(--aw-primary)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--aw-primary-container)] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{submitting ? 'Submitting...' : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
