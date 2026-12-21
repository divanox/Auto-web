'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { z } from 'zod';
import { DynamicForm } from '@autoweb/form-engine';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

const loginFieldMeta = {
  email: {
    label: 'Work email',
    widget: 'email' as const,
    placeholder: 'you@company.com',
    colSpan: 2 as const,
  },
  password: {
    label: 'Password',
    widget: 'password' as const,
    placeholder: 'Enter your password',
    colSpan: 2 as const,
  },
};

const WORKSPACE_LAYERS = [
  {
    index: '01',
    name: 'Platform Console',
    detail: 'Provision websites, assign templates, enforce module permissions, and manage site lifecycles.',
    scope: 'Super-Admin',
  },
  {
    index: '02',
    name: 'Tenant Site Studio',
    detail: 'Each client signs into an isolated workspace to edit pages, themes, collections, and inquiries.',
    scope: 'Client Team',
  },
  {
    index: '03',
    name: 'White-Label Delivery',
    detail: 'Published sites serve custom domains directly with zero platform chrome or leaked navigation.',
    scope: 'Public Web',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(values: z.infer<typeof loginSchema>) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setError(json.message || 'Sign in failed.');
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white text-[#111315]">
      {/* Left Pane — Clean Editorial Sign-In Surface */}
      <section className="lg:col-span-5 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 border-b lg:border-b-0 lg:border-r border-[#E5E7EB]">
        <header className="flex items-center gap-3">
          <div className="h-7 w-7 rounded bg-[#111315] text-white font-mono text-[11px] font-semibold flex items-center justify-center">
            AW
          </div>
          <span className="text-sm font-semibold tracking-tight text-[#111315]">
            Auto-web
          </span>
        </header>

        <div className="my-12 lg:my-0 w-full max-w-sm mx-auto lg:mx-0 flex flex-col gap-7">
          <div className="flex flex-col gap-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B7280]">
              Workspace Access
            </p>
            <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.025em] text-[#111315]">
              Sign in
            </h1>
            <p className="text-[13px] leading-relaxed text-[#525866]">
              Use your assigned credentials. Platform administrators open the console; clients go straight to their website studio.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
            >
              {error}
            </div>
          )}

          <DynamicForm
            schema={loginSchema}
            fieldMeta={loginFieldMeta}
            columns={1}
            submitLabel="Continue"
            submitVariant="default"
            submitting={loading}
            onSubmit={handleLogin}
            className="flex flex-col gap-4"
          />
        </div>

        <footer className="flex items-center justify-between gap-4 pt-6 border-t border-[#F0F1F3] text-[11px] text-[#6B7280]">
          <span>Role-based access control</span>
          <span className="font-mono uppercase tracking-wider">HttpOnly JWT</span>
        </footer>
      </section>

      {/* Right Pane — Matte Architectural System Index (zero AI gradients/glows) */}
      <section className="lg:col-span-7 bg-[#0E1013] text-[#F3F4F6] px-6 py-12 sm:px-12 lg:px-20 flex flex-col justify-between">
        <div className="flex items-center justify-between border-b border-white/10 pb-5">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#9CA3AF]">
            Multi-Tenant Architecture
          </span>
          <span className="font-mono text-[11px] text-[#9CA3AF]">
            Three Isolated Layers
          </span>
        </div>

        <div className="py-12 lg:py-0 max-w-xl flex flex-col gap-10">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[1.12] text-white">
            One codebase. Separate control planes for every client website.
          </h2>

          <div className="border-t border-white/10">
            {WORKSPACE_LAYERS.map((layer) => (
              <div
                key={layer.index}
                className="py-5 border-b border-white/10 grid grid-cols-[2.5rem_1fr_auto] gap-4 items-start"
              >
                <span className="font-mono text-[12px] text-[#9CA3AF] pt-0.5">
                  {layer.index}
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="text-[15px] font-medium text-white tracking-[-0.01em]">
                    {layer.name}
                  </h3>
                  <p className="text-[13px] leading-relaxed text-[#A1A1AA]">
                    {layer.detail}
                  </p>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#9CA3AF] border border-white/15 rounded px-2 py-1 whitespace-nowrap">
                  {layer.scope}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-5 text-[12px] text-[#9CA3AF]">
          <span>Schema-validated forms · Workflow approvals</span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#D4D4D8]">
            RBAC Enforced
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </section>
    </main>
  );
}
