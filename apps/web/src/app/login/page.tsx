'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Lock } from 'lucide-react';
import { z } from 'zod';
import { DynamicForm } from '@autoweb/form-engine';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

const loginFieldMeta = {
  email: {
    label: 'Work Email',
    widget: 'email' as const,
    placeholder: 'admin@autoweb.local',
    colSpan: 2 as const,
  },
  password: {
    label: 'Password',
    widget: 'password' as const,
    placeholder: '••••••••',
    colSpan: 2 as const,
  },
};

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
    <main className="min-h-screen bg-admin-sidebar flex items-center justify-center p-6">
      <Card className="w-full max-w-md border-slate-800 bg-card shadow-2xl">
        <CardHeader className="gap-3 pb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-admin-sidebar text-on-admin-sidebar">
                <Lock className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-sm font-semibold tracking-tight text-foreground">
                  Auto-web
                </div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Enterprise CMS
                </div>
              </div>
            </div>
            <Badge variant="amber" className="font-mono uppercase">
              RBAC Protected
            </Badge>
          </div>
          <div>
            <CardTitle className="text-lg">Sign in to Console</CardTitle>
            <CardDescription className="mt-1">
              Platform super-admins manage all client websites. Tenant members are routed straight to their isolated Site Studio.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-status-suspended-bg px-3 py-2 text-xs text-status-suspended-text"
            >
              {error}
            </div>
          )}

          <DynamicForm
            schema={loginSchema}
            fieldMeta={loginFieldMeta}
            columns={1}
            submitLabel="Sign In"
            submitVariant="default"
            submitting={loading}
            onSubmit={handleLogin}
            className="flex flex-col gap-4"
          />
        </CardContent>

        <Separator />

        <CardFooter className="pt-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>HttpOnly JWT · Workflow & Zod-Form</span>
          <Link href="/" className="font-medium text-client-brand hover:underline">
            ← Platform Home
          </Link>
        </CardFooter>
      </Card>
    </main>
  );
}
