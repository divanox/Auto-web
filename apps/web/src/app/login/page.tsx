'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Loader2, Lock } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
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
    <main className="min-h-screen bg-[#0B1326] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-[#434655] bg-[#131B2E] p-8 text-[#DAE2FD] flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded bg-[#0037B0] text-white">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Auto-web Studio</h1>
          <p className="text-sm text-[#C4C5D7]">
            Sign in to configure websites, theme tokens, sections, collections, leads, and RBAC roles.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@autoweb.local"
              className="rounded border border-[#434655] bg-[#171F33] px-3.5 py-2.5 text-sm text-white focus:border-[#B7C4FF] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="rounded border border-[#434655] bg-[#171F33] px-3.5 py-2.5 text-sm text-white focus:border-[#B7C4FF] focus:outline-none"
            />
          </label>

          {error && (
            <p role="alert" className="rounded border border-red-400/50 bg-red-950/50 px-3 py-2 text-xs text-red-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 inline-flex items-center justify-center gap-2 rounded bg-[#0037B0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-[#434655] text-xs text-[#C4C5D7] flex justify-between">
          <span>Protected by HttpOnly JWT + RBAC</span>
          <a href="/" className="text-[#B7C4FF] hover:text-white">
            ← Live Site
          </a>
        </div>
      </div>
    </main>
  );
}
