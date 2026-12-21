'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { z } from 'zod';
import { DynamicForm } from '@autoweb/form-engine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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

type AuthView = 'login' | 'reset-request' | 'reset-confirm';

export default function LoginPage() {
  const router = useRouter();
  const [view, setView] = useState<AuthView>('login');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Email OTP reset state
  const [resetEmail, setResetEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  function switchView(next: AuthView) {
    setView(next);
    setError(null);
    if (next !== 'login') setNotice(null);
  }

  async function handleLogin(values: z.infer<typeof loginSchema>) {
    setError(null);
    setNotice(null);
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

  async function sendOtp(emailToSend: string) {
    const emailCheck = z.string().trim().email('Enter a valid email address.').safeParse(emailToSend);
    if (!emailCheck.success) {
      setError('Enter a valid email address.');
      return false;
    }

    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailCheck.data }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        devPreview?: boolean;
      };
      if (!res.ok || !json.ok) {
        setError(json.message || 'Could not send verification PIN.');
        return false;
      }
      setResetEmail(emailCheck.data);
      setOtp('');
      setNotice(
        json.message ||
          'If an active account exists for that email, a 6-digit verification PIN has been sent.'
      );
      setResendCooldown(60);
      setView('reset-confirm');
      return true;
    } catch {
      setError('Network error. Please try again.');
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    await sendOtp(resetEmail);
  }

  async function handleConfirmReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit verification PIN from your email.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetEmail,
          otp: otp.trim(),
          newPassword,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setError(json.message || 'Could not reset password.');
        return;
      }
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setResendCooldown(0);
      setView('login');
      setNotice(json.message || 'Password updated. You can now sign in.');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white text-[#111315]">
      {/* Left Pane — Clean Editorial Sign-In & OTP Reset Surface */}
      <section className="lg:col-span-5 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 border-b lg:border-b-0 lg:border-r border-[#E5E7EB]">
        <header className="flex items-center gap-3">
          <div className="h-7 w-7 rounded bg-[#111315] text-white font-mono text-[11px] font-semibold flex items-center justify-center">
            AW
          </div>
          <span className="text-sm font-semibold tracking-tight text-[#111315]">
            Auto-web
          </span>
        </header>

        <div className="my-12 lg:my-0 w-full max-w-sm mx-auto lg:mx-0 flex flex-col gap-6">
          {view === 'login' && (
            <>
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

              {notice && (
                <div
                  role="status"
                  className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900"
                >
                  {notice}
                </div>
              )}

              <div className="flex flex-col gap-3">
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

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => switchView('reset-request')}
                    className="text-xs font-medium text-[#525866] hover:text-[#111315] underline underline-offset-4 transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>
            </>
          )}

          {view === 'reset-request' && (
            <>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => switchView('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525866] hover:text-[#111315] w-fit mb-1 transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to sign in
                </button>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B7280]">
                  Account Recovery
                </p>
                <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.025em] text-[#111315]">
                  Reset password
                </h1>
                <p className="text-[13px] leading-relaxed text-[#525866]">
                  Enter your account email. We&apos;ll send a 6-digit verification PIN that expires in 10 minutes.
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

              <form onSubmit={handleRequestOtp} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="reset-email">Work email</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@company.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? 'Sending PIN…' : 'Send 6-digit PIN'}
                </Button>
              </form>
            </>
          )}

          {view === 'reset-confirm' && (
            <>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => switchView('reset-request')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525866] hover:text-[#111315] w-fit mb-1 transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Change email
                </button>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B7280]">
                  Verify PIN
                </p>
                <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.025em] text-[#111315]">
                  Set new password
                </h1>
                <p className="text-[13px] leading-relaxed text-[#525866]">
                  Enter the 6-digit PIN sent to{' '}
                  <span className="font-medium text-[#111315]">{resetEmail}</span>.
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

              {notice && (
                <div
                  role="status"
                  className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 text-xs text-[#374151]"
                >
                  {notice}
                </div>
              )}

              <form onSubmit={handleConfirmReset} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="reset-otp">6-digit verification PIN</Label>
                  <Input
                    id="reset-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    placeholder="000000"
                    className="font-mono tracking-[0.35em] text-center text-base"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="reset-new-password">New password</Label>
                  <Input
                    id="reset-new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    placeholder="Minimum 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="reset-confirm-password">Confirm new password</Label>
                  <Input
                    id="reset-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? 'Updating password…' : 'Reset password'}
                </Button>

                <div className="flex items-center justify-between text-xs text-[#6B7280] pt-1">
                  <button
                    type="button"
                    disabled={loading || resendCooldown > 0}
                    onClick={() => sendOtp(resetEmail)}
                    className="font-medium text-[#111315] hover:underline underline-offset-4 disabled:text-[#9CA3AF] disabled:no-underline disabled:cursor-not-allowed"
                  >
                    {resendCooldown > 0 ? `Resend PIN in ${resendCooldown}s` : 'Resend PIN'}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchView('login')}
                    className="hover:text-[#111315] transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </>
          )}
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
