'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  Navigation,
  Palette,
  Shield,
  Trash2,
} from 'lucide-react';
import { z } from 'zod';
import {
  PERMISSIONS,
  ROLE_DESCRIPTIONS,
  SYSTEM_ROLE_KEYS,
  type AuditLogRecord,
  type CollectionDefRecord,
  type CollectionItemRecord,
  type ContentStatus,
  type InquiryRecord,
  type MembershipRecord,
  type Permission,
  type PublicUser,
  type SiteRecord,
  type SystemRoleKey,
} from '@autoweb/core';
import { DynamicForm, buildZodFromFieldSpecs } from '@autoweb/form-engine';
import {
  siteBrandSchema,
  siteNavigationSchema,
  siteSeoSchema,
  themeTokensFieldMeta,
  themeTokensSchema,
} from '@autoweb/theme-sdk';
import {
  INQUIRY_WORKFLOW,
  PAGE_WORKFLOW,
  getAvailableTransitions,
} from '@autoweb/workflow';
import {
  PagesAndSectionsBuilder,
  type PageWithSections,
} from '@/components/PagesAndSectionsBuilder';
import { PermissionMatrix } from '@/components/PermissionMatrix';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type TabKey =
  | 'overview'
  | 'theme'
  | 'brand'
  | 'pages'
  | 'collections'
  | 'inquiries'
  | 'team'
  | 'audit';

interface CollectionWithItems extends CollectionDefRecord {
  items: CollectionItemRecord[];
}

const inviteMemberSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required.'),
  email: z.string().trim().email('Enter a valid email.'),
  password: z.string().min(8, 'Initial password must be at least 8 characters.'),
  roleKey: z.enum(SYSTEM_ROLE_KEYS),
});

const inviteMemberFieldMeta = {
  name: { label: 'Full Name', placeholder: 'e.g. Alex Rivera' },
  email: { label: 'Work Email', widget: 'email' as const, placeholder: 'alex@company.com' },
  password: {
    label: 'Initial Password',
    widget: 'password' as const,
    placeholder: 'Minimum 8 characters',
  },
  roleKey: {
    label: 'Role',
    widget: 'select' as const,
    options: SYSTEM_ROLE_KEYS.map((role) => ({
      value: role,
      label: `${role.toUpperCase()} — ${ROLE_DESCRIPTIONS[role]}`,
    })),
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function pageStatusVariant(status: ContentStatus) {
  switch (status) {
    case 'published':
      return 'published' as const;
    case 'approved':
      return 'approved' as const;
    case 'in_review':
      return 'review' as const;
    default:
      return 'draft' as const;
  }
}

const WORKFLOW_STEPS: Array<{ state: ContentStatus; step: string; label: string }> = [
  { state: 'draft', step: '01', label: 'Draft' },
  { state: 'in_review', step: '02', label: 'In Review' },
  { state: 'approved', step: '03', label: 'Approved' },
  { state: 'published', step: '04', label: 'Published' },
];

export function TenantStudioClient({
  userEmail,
  isPlatformAdmin,
  site: initialSite,
  roleKey,
  permissions,
}: {
  userEmail: string;
  isPlatformAdmin: boolean;
  site: SiteRecord;
  roleKey: SystemRoleKey;
  permissions: Permission[];
}) {
  const router = useRouter();
  const [site, setSite] = useState<SiteRecord>(initialSite);
  const [tab, setTab] = useState<TabKey>('overview');
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [pages, setPages] = useState<PageWithSections[]>([]);
  const [collections, setCollections] = useState<CollectionWithItems[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [members, setMembers] = useState<Array<MembershipRecord & { user: PublicUser }>>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [customPerms, setCustomPerms] = useState<Permission[]>([]);
  const [inviting, setInviting] = useState(false);

  const can = (perm: Permission) => permissions.includes(perm);

  const flash = (kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4000);
  };

  async function refresh() {
    const [pRes, cRes, iRes, mRes] = await Promise.all([
      fetch(`/api/admin/sites/${site.id}/pages`),
      fetch(`/api/admin/sites/${site.id}/collections`),
      fetch(`/api/admin/sites/${site.id}/inquiries`),
      fetch(`/api/admin/sites/${site.id}/members`),
    ]);
    if (pRes.ok) {
      const pj = (await pRes.json()) as { pages: PageWithSections[] };
      setPages(pj.pages ?? []);
    }
    if (cRes.ok) {
      const cj = (await cRes.json()) as { collections: CollectionWithItems[] };
      setCollections(cj.collections ?? []);
    }
    if (iRes.ok) {
      const ij = (await iRes.json()) as { inquiries: InquiryRecord[] };
      setInquiries(ij.inquiries ?? []);
    }
    if (mRes.ok) {
      const mj = (await mRes.json()) as {
        members: Array<MembershipRecord & { user: PublicUser }>;
        auditLogs: AuditLogRecord[];
      };
      setMembers(mj.members ?? []);
      setAuditLogs(mj.auditLogs ?? []);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site.id]);

  async function patchSite(section: 'theme' | 'brand' | 'navigation' | 'seo', data: unknown) {
    const res = await fetch(`/api/admin/sites/${site.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ section, data }),
    });
    const json = (await res.json()) as { ok?: boolean; site?: SiteRecord; message?: string };
    if (!res.ok || !json.ok || !json.site) {
      flash('err', json.message || 'Save failed.');
      return;
    }
    setSite(json.site);
    flash('ok', `Saved ${section} configuration.`);
    await refresh();
  }

  async function transitionPage(pageId: string, targetState: ContentStatus) {
    const res = await fetch(`/api/admin/sites/${site.id}/pages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'transition_page', pageId, targetState }),
    });
    const json = (await res.json()) as { ok?: boolean; message?: string };
    if (!res.ok || !json.ok) {
      flash('err', json.message || 'Transition failed.');
      return;
    }
    flash('ok', `Page moved to ${targetState.replace('_', ' ')}.`);
    await refresh();
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  const totalSections = useMemo(
    () => pages.reduce((acc, p) => acc + p.sections.length, 0),
    [pages]
  );
  const newInquiriesCount = useMemo(
    () => inquiries.filter((inq) => inq.status === 'new').length,
    [inquiries]
  );
  const pendingReviewPages = useMemo(
    () => pages.filter((p) => p.status === 'in_review'),
    [pages]
  );
  const homePage = pages.find((p) => p.isHomePage) ?? pages[0] ?? null;
  const activeStepIndex = homePage
    ? WORKFLOW_STEPS.findIndex((s) => s.state === homePage.status)
    : 0;

  const healthChecks = useMemo(
    () => [
      {
        label: 'SEO Title Configured',
        ok: Boolean(site.seo.title && site.seo.title.trim().length > 0),
      },
      {
        label: 'Meta Description Present',
        ok: Boolean(site.seo.description && site.seo.description.trim().length > 10),
      },
      {
        label: 'Home Page Published',
        ok: homePage?.status === 'published',
      },
      {
        label: 'Contact Channels Added',
        ok: site.brand.contactChannels.length > 0,
      },
    ],
    [site, homePage]
  );
  const healthScore = healthChecks.filter((c) => c.ok).length;
  const entitledModulesCount = site.allowedPermissions?.length ?? PERMISSIONS.length;

  // Full-viewport 3-pane Builder mode
  if (tab === 'pages' && can('pages:read')) {
    return (
      <div className="relative">
        {toast && (
          <div
            role="status"
            className={`fixed bottom-4 right-4 z-50 rounded-md border px-4 py-2.5 text-xs font-medium shadow-lg ${
              toast.kind === 'ok'
                ? 'border-blue-200 bg-client-brand-soft text-client-brand-foreground'
                : 'border-red-200 bg-status-suspended-bg text-status-suspended-text'
            }`}
          >
            {toast.text}
          </div>
        )}
        <PagesAndSectionsBuilder
          site={site}
          pages={pages}
          permissions={permissions}
          onBack={() => setTab('overview')}
          onRefresh={refresh}
          flash={flash}
        />
      </div>
    );
  }

  const contentNav: Array<{
    id: TabKey;
    label: string;
    icon: typeof LayoutDashboard;
    show: boolean;
    count?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, show: true },
    { id: 'pages', label: 'Pages & Sections', icon: FileText, show: can('pages:read'), count: pages.length },
    { id: 'theme', label: 'Theme Studio', icon: Palette, show: can('site:theme') },
    {
      id: 'brand',
      label: 'Brand, Nav & SEO',
      icon: Navigation,
      show: can('site:settings') || can('site:navigation'),
    },
    {
      id: 'collections',
      label: 'Collections',
      icon: Database,
      show: can('collections:read'),
      count: collections.length,
    },
    {
      id: 'inquiries',
      label: 'Inquiries',
      icon: Inbox,
      show: can('inquiries:read'),
      count: newInquiriesCount > 0 ? newInquiriesCount : undefined,
    },
  ];

  const governanceNav: Array<{
    id: TabKey;
    label: string;
    icon: typeof Shield;
    show: boolean;
  }> = [
    { id: 'team', label: 'Team & RBAC', icon: Shield, show: can('users:manage') },
    { id: 'audit', label: 'Audit Log', icon: History, show: can('audit:read') },
  ];

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* World 2 — Neutral Hairline Tenant Studio Rail */}
      <aside className="w-60 shrink-0 bg-admin-sidebar border-r border-border flex flex-col">
        <div className="p-4 border-b border-border flex flex-col gap-2.5">
          {isPlatformAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              Platform Console
            </Link>
          )}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-7 w-7 rounded bg-foreground text-background font-mono text-[10px] font-semibold flex items-center justify-center shrink-0">
              {getInitials(site.brand.shortName)}
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-semibold text-foreground truncate">
                {site.brand.shortName}
              </div>
              <div className="font-mono text-[10px] text-muted-foreground truncate">
                {site.domains[0] || `/sites/${site.slug}`}
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 py-4 flex flex-col gap-5" aria-label="Site studio navigation">
          <div className="flex flex-col gap-0.5 px-2">
            <div className="px-2.5 pb-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Workspace
            </div>
            {contentNav
              .filter((t) => t.show)
              .map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-left transition-colors ${
                      active
                        ? 'bg-client-brand-soft text-client-brand-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t.label}</span>
                    </span>
                    {t.count !== undefined && (
                      <Badge variant={t.id === 'inquiries' ? 'brand' : 'secondary'} className="font-mono text-[10px] px-1.5 py-0">
                        {t.count}
                      </Badge>
                    )}
                  </button>
                );
              })}
          </div>

          {governanceNav.some((g) => g.show) && (
            <div className="flex flex-col gap-0.5 px-2">
              <div className="px-2.5 pb-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Governance
              </div>
              {governanceNav
                .filter((t) => t.show)
                .map((t) => {
                  const Icon = t.icon;
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-left transition-colors ${
                        active
                          ? 'bg-client-brand-soft text-client-brand-foreground'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-border flex flex-col gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-7 w-7 rounded-full bg-secondary text-foreground font-mono text-[10px] font-semibold flex items-center justify-center shrink-0">
              {getInitials(userEmail)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-foreground truncate">{userEmail}</div>
              <div className="font-mono text-[10px] uppercase text-muted-foreground">
                Role: {roleKey}
              </div>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={logout} className="justify-start px-2 text-muted-foreground">
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-card border-b border-border px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-base font-semibold tracking-tight truncate">
              {site.brand.legalName}
            </h1>
            {homePage && (
              <Badge variant={pageStatusVariant(homePage.status)} className="capitalize hidden sm:inline-flex">
                {homePage.status.replace('_', ' ')}
              </Badge>
            )}
            <span className="hidden lg:inline text-[11px] text-muted-foreground">
              Signed in as <strong className="text-foreground capitalize">{roleKey}</strong> ·{' '}
              {entitledModulesCount} of {PERMISSIONS.length} permissions entitled
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="xs" asChild>
              <a href={`/preview/${site.slug}`} target="_blank" rel="noreferrer">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Preview Website
              </a>
            </Button>
            <Button variant="brand" size="xs" asChild>
              <a href={`/sites/${site.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                View Live Site
              </a>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto flex flex-col gap-6">
          {toast && (
            <div
              role="status"
              className={`rounded-md border px-4 py-2.5 text-xs font-medium ${
                toast.kind === 'ok'
                  ? 'border-border bg-muted text-foreground'
                  : 'border-[#FECACA] bg-status-suspended-bg text-status-suspended-text'
              }`}
            >
              {toast.text}
            </div>
          )}

          {/* TAB: Overview (Hairline Ledger Layout with real DB values) */}
          {tab === 'overview' && (
            <div className="flex flex-col gap-6">
              {/* Hairline KPI Ledger Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 border border-border rounded-md bg-background divide-y lg:divide-y-0 lg:divide-x divide-border">
                {[
                  { label: 'Total Pages', value: pages.length, hint: `${pages.filter((p) => p.status === 'published').length} published` },
                  { label: 'Sections', value: totalSections, hint: 'Across all pages' },
                  { label: 'Collections', value: collections.length, hint: `${collections.reduce((a, c) => a + c.items.length, 0)} records` },
                  { label: 'New Inquiries', value: newInquiriesCount, hint: `${inquiries.length} total leads` },
                ].map((stat) => (
                  <div key={stat.label} className="px-5 py-4 flex flex-col gap-1">
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                      {stat.label}
                    </span>
                    <span className="text-2xl font-semibold tracking-[-0.02em] tabular-nums text-foreground">
                      {stat.value}
                    </span>
                    <span className="text-[11px] text-muted-foreground">{stat.hint}</span>
                  </div>
                ))}
              </div>

              {/* 2/3 + 1/3 Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Left Column (2/3) */}
                <div className="lg:col-span-2 flex flex-col gap-5">
                  {/* Publishing Workflow Card */}
                  <Card>
                    <CardHeader className="pb-3 flex-row items-center justify-between gap-2">
                      <div>
                        <CardTitle>Publishing Workflow</CardTitle>
                        <CardDescription className="mt-1">
                          State machine powered by <code className="font-mono">@autoweb/workflow</code>
                          {homePage ? ` · Home page: ${homePage.title}` : ''}
                        </CardDescription>
                      </div>
                      {homePage && can('pages:read') && (
                        <Button variant="outline" size="xs" onClick={() => setTab('pages')}>
                          Open Builder
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {WORKFLOW_STEPS.map((s, idx) => {
                          const isCurrent = homePage?.status === s.state;
                          const isPassed = activeStepIndex > idx;
                          return (
                            <div
                              key={s.state}
                              className={`rounded-md border p-3 flex flex-col gap-1 ${
                                isCurrent
                                  ? 'border-client-brand bg-client-brand-soft'
                                  : isPassed
                                    ? 'border-emerald-200 bg-status-published-bg/50'
                                    : 'border-border bg-muted/40'
                              }`}
                            >
                              <span className="font-mono text-[10px] text-muted-foreground">
                                Step {s.step}
                              </span>
                              <span className="text-xs font-semibold text-foreground">
                                {s.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {homePage && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                          <span className="text-[11px] text-muted-foreground">
                            Available actions for role <strong className="capitalize text-foreground">{roleKey}</strong>:
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {getAvailableTransitions(PAGE_WORKFLOW, homePage.status, permissions).map(
                              (rule) => (
                                <Button
                                  key={rule.to}
                                  variant={rule.to === 'published' ? 'brand' : 'outline'}
                                  size="xs"
                                  onClick={() => void transitionPage(homePage.id, rule.to)}
                                >
                                  {rule.label}
                                </Button>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Pending Reviews Card */}
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle>Pending Reviews</CardTitle>
                        <Badge variant={pendingReviewPages.length > 0 ? 'review' : 'secondary'}>
                          {pendingReviewPages.length} awaiting
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {pendingReviewPages.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-3">
                          No pages are currently awaiting review. Editors can submit drafts from the Pages &amp; Sections Builder.
                        </p>
                      ) : (
                        <div className="flex flex-col divide-y divide-border">
                          {pendingReviewPages.map((page) => {
                            const rules = getAvailableTransitions(
                              PAGE_WORKFLOW,
                              page.status,
                              permissions
                            );
                            return (
                              <div
                                key={page.id}
                                className="py-3 flex flex-wrap items-center justify-between gap-2"
                              >
                                <div>
                                  <div className="text-xs font-medium text-foreground">
                                    {page.title}
                                  </div>
                                  <div className="font-mono text-[10px] text-muted-foreground">
                                    /{page.slug || ''} · updated by {page.updatedBy || 'team'}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {rules.map((r) => (
                                    <Button
                                      key={r.to}
                                      variant={r.to === 'draft' ? 'outline' : 'brand'}
                                      size="xs"
                                      onClick={() => void transitionPage(page.id, r.to)}
                                    >
                                      {r.label}
                                    </Button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Recent Activity Card */}
                  <Card>
                    <CardHeader className="pb-3 flex-row items-center justify-between">
                      <CardTitle>Recent Activity</CardTitle>
                      {can('audit:read') && (
                        <Button variant="ghost" size="xs" onClick={() => setTab('audit')}>
                          View Full Log
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent>
                      {auditLogs.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-2">
                          No audit events recorded yet.
                        </p>
                      ) : (
                        <div className="flex flex-col divide-y divide-border">
                          {auditLogs.slice(0, 5).map((log) => (
                            <div
                              key={log.id}
                              className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <Badge variant="secondary" className="font-mono text-[10px] mr-2">
                                  {log.action}
                                </Badge>
                                <span className="text-foreground">{log.summary}</span>
                              </div>
                              <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                                {log.actorEmail}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column (1/3) */}
                <div className="flex flex-col gap-5">
                  {/* Domain Status Card (Honest Values) */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2">
                        <Globe className="h-4 w-4 text-client-brand" aria-hidden="true" />
                        Domain &amp; Routing
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Public Path</span>
                        <span className="font-mono text-foreground">/sites/{site.slug}</span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Custom Domain</span>
                        <span className="font-mono text-foreground truncate max-w-[160px]">
                          {site.domains[0] || 'Not configured'}
                        </span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Theme Pack</span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {site.themeId}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Website Health Card (Real Computed Checks) */}
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle>Website Readiness</CardTitle>
                        <Badge variant={healthScore === healthChecks.length ? 'published' : 'warning'}>
                          {healthScore} / {healthChecks.length}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2.5 text-xs">
                      {healthChecks.map((check) => (
                        <div key={check.label} className="flex items-center gap-2">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              check.ok ? 'text-status-published-text' : 'text-muted-foreground/40'
                            }`}
                            aria-hidden="true"
                          />
                          <span className={check.ok ? 'text-foreground' : 'text-muted-foreground'}>
                            {check.label}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Quick Actions Card */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle>Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                      {can('pages:read') && (
                        <Button variant="brand" size="sm" className="justify-start" onClick={() => setTab('pages')}>
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit Pages &amp; Sections
                        </Button>
                      )}
                      {can('site:theme') && (
                        <Button variant="outline" size="sm" className="justify-start" onClick={() => setTab('theme')}>
                          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                          Customize Theme Colors
                        </Button>
                      )}
                      {can('inquiries:read') && (
                        <Button variant="outline" size="sm" className="justify-start" onClick={() => setTab('inquiries')}>
                          <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                          Review Inquiries ({inquiries.length})
                        </Button>
                      )}
                      {can('users:manage') && (
                        <Button variant="outline" size="sm" className="justify-start" onClick={() => setTab('team')}>
                          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                          Manage Team &amp; RBAC
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          )}

          {/* TAB: Theme Studio */}
          {tab === 'theme' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Theme Studio</CardTitle>
                <CardDescription>
                  Customize color tokens and radius preset using safe CSS variables.
                </CardDescription>
              </CardHeader>
              <Separator />
              <CardContent className="p-5">
                <DynamicForm
                  schema={themeTokensSchema}
                  fieldMeta={themeTokensFieldMeta}
                  initialValues={site.theme}
                  submitLabel="Save Theme Tokens"
                  className="flex flex-col gap-5"
                  onSubmit={(data) => patchSite('theme', data)}
                />
              </CardContent>
            </Card>
          )}

          {/* TAB: Brand, Navigation & SEO */}
          {tab === 'brand' && (
            <Tabs defaultValue={can('site:settings') ? 'brand' : 'navigation'}>
              <TabsList>
                {can('site:settings') && <TabsTrigger value="brand">Brand Identity</TabsTrigger>}
                {can('site:navigation') && <TabsTrigger value="navigation">Navigation &amp; Footer</TabsTrigger>}
                {can('site:settings') && <TabsTrigger value="seo">Default SEO</TabsTrigger>}
              </TabsList>
              {can('site:settings') && (
                <TabsContent value="brand">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Brand Identity &amp; Contact Details</CardTitle>
                    </CardHeader>
                    <Separator />
                    <CardContent className="p-5">
                      <DynamicForm
                        schema={siteBrandSchema}
                        initialValues={site.brand}
                        submitLabel="Save Brand Details"
                        className="flex flex-col gap-5"
                        onSubmit={(data) => patchSite('brand', data)}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>
              )}
              {can('site:navigation') && (
                <TabsContent value="navigation">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Header Navigation &amp; Footer Groups</CardTitle>
                    </CardHeader>
                    <Separator />
                    <CardContent className="p-5">
                      <DynamicForm
                        schema={siteNavigationSchema}
                        initialValues={site.navigation}
                        submitLabel="Save Navigation"
                        className="flex flex-col gap-5"
                        onSubmit={(data) => patchSite('navigation', data)}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>
              )}
              {can('site:settings') && (
                <TabsContent value="seo">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Default SEO Metadata</CardTitle>
                    </CardHeader>
                    <Separator />
                    <CardContent className="p-5">
                      <DynamicForm
                        schema={siteSeoSchema}
                        initialValues={site.seo}
                        submitLabel="Save SEO Settings"
                        className="flex flex-col gap-5"
                        onSubmit={(data) => patchSite('seo', data)}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>
              )}
            </Tabs>
          )}

          {/* TAB: Dynamic Collections */}
          {tab === 'collections' && (
            <div className="flex flex-col gap-5">
              {collections.length === 0 && (
                <Card>
                  <CardContent className="p-10 text-center text-xs text-muted-foreground">
                    No collections defined for this website yet.
                  </CardContent>
                </Card>
              )}
              {collections.map((col) => {
                const { schema, fieldMeta } = buildZodFromFieldSpecs(col.fields);
                return (
                  <Card key={col.id}>
                    <CardHeader>
                      <CardTitle className="text-base">{col.name}</CardTitle>
                      <CardDescription>{col.description}</CardDescription>
                    </CardHeader>
                    <Separator />
                    <CardContent className="p-5 flex flex-col gap-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {col.items.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-md border border-border bg-muted/40 p-3 flex items-start justify-between gap-2 text-xs"
                          >
                            <pre className="whitespace-pre-wrap font-mono text-[11px] text-foreground overflow-hidden">
                              {JSON.stringify(item.data, null, 2)}
                            </pre>
                            {can('collections:delete') && (
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Delete item"
                                className="text-destructive hover:bg-status-suspended-bg"
                                onClick={async () => {
                                  await fetch(`/api/admin/sites/${site.id}/collections`, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                      action: 'delete_item',
                                      itemId: item.id,
                                    }),
                                  });
                                  await refresh();
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                      {can('collections:write') && (
                        <DynamicForm
                          title={`Add ${col.name} Record`}
                          schema={schema}
                          fieldMeta={fieldMeta}
                          submitLabel="Add Record"
                          onSubmit={async (data) => {
                            const res = await fetch(`/api/admin/sites/${site.id}/collections`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                action: 'add_item',
                                collectionSlug: col.slug,
                                data,
                              }),
                            });
                            if (res.ok) {
                              flash('ok', 'Record added.');
                              await refresh();
                            } else {
                              flash('err', 'Failed to add record.');
                            }
                          }}
                        />
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* TAB: Inquiries Pipeline (Workflow-Driven) */}
          {tab === 'inquiries' && (
            <div className="flex flex-col gap-3">
              {inquiries.length === 0 && (
                <Card>
                  <CardContent className="p-10 text-center text-xs text-muted-foreground">
                    No inquiries received yet.
                  </CardContent>
                </Card>
              )}
              {inquiries.map((inq) => (
                <Card key={inq.id}>
                  <CardContent className="p-5 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-sm text-foreground">{inq.fullName}</span>{' '}
                        <span className="text-xs text-muted-foreground">
                          {inq.companyName} · {inq.email}
                        </span>
                      </div>
                      <Badge
                        variant={
                          inq.status === 'new'
                            ? 'brand'
                            : inq.status === 'closed'
                              ? 'draft'
                              : 'review'
                        }
                        className="font-mono uppercase"
                      >
                        {inq.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {inq.projectDetails}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {getAvailableTransitions(INQUIRY_WORKFLOW, inq.status, permissions).map(
                        (rule) => (
                          <Button
                            key={rule.to}
                            variant={rule.to === 'closed' ? 'outline' : 'secondary'}
                            size="xs"
                            onClick={async () => {
                              const res = await fetch(`/api/admin/sites/${site.id}/inquiries`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  inquiryId: inq.id,
                                  targetState: rule.to,
                                }),
                              });
                              if (res.ok) {
                                flash('ok', `Lead moved to "${rule.to}".`);
                                await refresh();
                              }
                            }}
                          >
                            {rule.label}
                          </Button>
                        )
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* TAB: Team & RBAC (Zod-Form + shadcn PermissionMatrix) */}
          {tab === 'team' && (
            <div className="flex flex-col gap-5">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Team Members</CardTitle>
                  <CardDescription>
                    Effective permissions are clamped to this website&apos;s platform ceiling.
                  </CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Member</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Custom Perms</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.map((m) => (
                        <TableRow key={m.id}>
                          <TableCell className="text-xs font-medium">{m.user.name}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {m.user.email}
                          </TableCell>
                          <TableCell>
                            <Badge variant="brand" className="font-mono uppercase">
                              {m.roleKey}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {m.customPermissions?.length ?? 0}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Add / Assign Member</CardTitle>
                  <CardDescription>
                    Assign a role and optional custom permissions validated by Zod-Form.
                  </CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="p-5">
                  <DynamicForm
                    schema={inviteMemberSchema}
                    fieldMeta={inviteMemberFieldMeta}
                    initialValues={{ roleKey: 'editor' }}
                    submitting={inviting}
                    submitLabel="Save Member Role"
                    className="flex flex-col gap-5"
                    extraContent={
                      <div className="pt-2 border-t border-border">
                        <PermissionMatrix
                          title="Extra Custom Permissions (clamped to allowed ceiling)"
                          selected={customPerms}
                          ceiling={isPlatformAdmin ? undefined : site.allowedPermissions}
                          onChange={setCustomPerms}
                        />
                      </div>
                    }
                    onSubmit={async (values) => {
                      setInviting(true);
                      try {
                        const res = await fetch(`/api/admin/sites/${site.id}/members`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            ...values,
                            customPermissions: customPerms,
                          }),
                        });
                        const json = (await res.json()) as { ok?: boolean; message?: string };
                        if (!res.ok || !json.ok) {
                          flash('err', json.message || 'Could not assign member.');
                          return;
                        }
                        flash('ok', `Assigned ${values.roleKey} to ${values.email}.`);
                        setCustomPerms([]);
                        await refresh();
                      } finally {
                        setInviting(false);
                      }
                    }}
                  />
                </CardContent>
              </Card>
            </div>
          )}

          {/* TAB: Audit Log */}
          {tab === 'audit' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Audit Log</CardTitle>
                <CardDescription>
                  Immutable record of content, workflow, RBAC, and settings changes.
                </CardDescription>
              </CardHeader>
              <Separator />
              <CardContent className="p-0">
                {auditLogs.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    No audit events yet.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Action</TableHead>
                        <TableHead>Summary</TableHead>
                        <TableHead>Actor</TableHead>
                        <TableHead>Timestamp</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLogs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell>
                            <Badge variant="secondary" className="font-mono text-[10px]">
                              {log.action}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-foreground">{log.summary}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {log.actorEmail}
                          </TableCell>
                          <TableCell className="font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
