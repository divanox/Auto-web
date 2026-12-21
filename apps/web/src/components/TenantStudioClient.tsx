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
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Navigation,
  Palette,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import { z } from 'zod';
import {
  PERMISSIONS,
  ROLE_DESCRIPTIONS,
  SYSTEM_ROLE_KEYS,
  canAssignRole,
  type AuditLogRecord,
  type CollectionDefRecord,
  type CollectionItemRecord,
  type ContentStatus,
  type InquiryRecord,
  type InquiryStatus,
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
import { CommandPalette, type CommandItem } from '@/components/ui/command-palette';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  SheetContent,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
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
import { FloatingToast, type ToastNotice } from '@/components/ui/toast-notice';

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

const resetPasswordFormSchema = z.object({
  newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
});

const resetPasswordFieldMeta = {
  newPassword: {
    label: 'New password',
    widget: 'password' as const,
    placeholder: 'Minimum 8 characters',
    colSpan: 2 as const,
  },
};

const baseInviteMemberFieldMeta = {
  name: { label: 'Full name', placeholder: 'e.g. Alex Rivera' },
  email: { label: 'Work email', widget: 'email' as const, placeholder: 'alex@company.com' },
  password: {
    label: 'Initial password',
    widget: 'password' as const,
    placeholder: 'Minimum 8 characters',
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function statusDotClass(status: ContentStatus): string {
  switch (status) {
    case 'published':
      return 'bg-status-published-text';
    case 'approved':
      return 'bg-status-approved-text';
    case 'in_review':
      return 'bg-status-review-text';
    default:
      return 'bg-muted-foreground';
  }
}

const WORKFLOW_STEPS: Array<{ state: ContentStatus; step: string; label: string }> = [
  { state: 'draft', step: '01', label: 'Draft' },
  { state: 'in_review', step: '02', label: 'In Review' },
  { state: 'approved', step: '03', label: 'Approved' },
  { state: 'published', step: '04', label: 'Published' },
];

const INQUIRY_FILTERS: Array<{ id: 'all' | InquiryStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'qualified', label: 'Qualified' },
  { id: 'proposal', label: 'Proposal' },
  { id: 'closed', label: 'Closed' },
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
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');

  const [pages, setPages] = useState<PageWithSections[]>([]);
  const [collections, setCollections] = useState<CollectionWithItems[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [members, setMembers] = useState<Array<MembershipRecord & { user: PublicUser }>>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [customPerms, setCustomPerms] = useState<Permission[]>([]);
  const [inviting, setInviting] = useState(false);
  const [resetTarget, setResetTarget] = useState<{
    userId: string;
    name: string;
    email: string;
  } | null>(null);
  const [resettingPw, setResettingPw] = useState(false);

  const can = (perm: Permission) => permissions.includes(perm);

  const inviteMemberFieldMeta = useMemo(
    () => ({
      ...baseInviteMemberFieldMeta,
      roleKey: {
        label: 'Role',
        widget: 'select' as const,
        options: SYSTEM_ROLE_KEYS.filter((role) =>
          canAssignRole({
            actorIsPlatformAdmin: isPlatformAdmin,
            actorRoleKey: roleKey,
            targetRoleKey: role,
          })
        ).map((role) => ({
          value: role,
          label: `${role.toUpperCase()} — ${ROLE_DESCRIPTIONS[role]}`,
        })),
      },
    }),
    [isPlatformAdmin, roleKey]
  );

  const flash = (kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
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
  const filteredInquiries = useMemo(
    () =>
      inquiryFilter === 'all'
        ? inquiries
        : inquiries.filter((inq) => inq.status === inquiryFilter),
    [inquiries, inquiryFilter]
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
        label: 'SEO title configured',
        ok: Boolean(site.seo.title && site.seo.title.trim().length > 0),
      },
      {
        label: 'Meta description present',
        ok: Boolean(site.seo.description && site.seo.description.trim().length > 10),
      },
      {
        label: 'Home page published',
        ok: homePage?.status === 'published',
      },
      {
        label: 'Contact channels added',
        ok: site.brand.contactChannels.length > 0,
      },
    ],
    [site, homePage]
  );
  const healthScore = healthChecks.filter((c) => c.ok).length;
  const entitledModulesCount = site.allowedPermissions?.length ?? PERMISSIONS.length;

  const contentNav: Array<{
    id: TabKey;
    label: string;
    icon: typeof LayoutDashboard;
    show: boolean;
    count?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, show: true },
    { id: 'pages', label: 'Pages & Builder', icon: FileText, show: can('pages:read'), count: pages.length },
    { id: 'theme', label: 'Theme', icon: Palette, show: can('site:theme') },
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

  const commandItems: CommandItem[] = useMemo(() => {
    const items: CommandItem[] = [];
    for (const nav of [...contentNav, ...governanceNav]) {
      if (!nav.show) continue;
      items.push({
        id: `tab-${nav.id}`,
        label: nav.label,
        group: 'Studio',
        icon: nav.icon,
        onSelect: () => setTab(nav.id),
      });
    }
    items.push({
      id: 'action-preview',
      label: 'Open draft preview',
      group: 'Quick Actions',
      icon: Eye,
      hint: `/preview/${site.slug}`,
      onSelect: () => window.open(`/preview/${site.slug}`, '_blank', 'noreferrer'),
    });
    items.push({
      id: 'action-live',
      label: 'Open live website',
      group: 'Quick Actions',
      icon: ExternalLink,
      hint: `/sites/${site.slug}`,
      onSelect: () => window.open(`/sites/${site.slug}`, '_blank', 'noreferrer'),
    });
    if (isPlatformAdmin) {
      items.push({
        id: 'action-console',
        label: 'Back to Platform Console',
        group: 'Platform',
        icon: ArrowLeft,
        onSelect: () => router.push('/admin'),
      });
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site.slug, isPlatformAdmin, permissions, router]);

  // Full-viewport 3-pane Builder mode
  if (tab === 'pages' && can('pages:read')) {
    return (
      <>
        <PagesAndSectionsBuilder
          site={site}
          pages={pages}
          permissions={permissions}
          onBack={() => setTab('overview')}
          onRefresh={refresh}
          flash={flash}
        />
        <FloatingToast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const sidebarBody = (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border flex flex-col gap-2.5 shrink-0">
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

      <nav className="flex-1 py-4 flex flex-col gap-5 overflow-y-auto" aria-label="Site studio navigation">
        <div className="flex flex-col gap-0.5">
          <div className="px-4 pb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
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
                  onClick={() => {
                    setTab(t.id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex items-center justify-between gap-2 px-4 py-2 text-[12px] font-medium text-left transition-colors border-l-2 ${
                    active
                      ? 'border-foreground bg-admin-sidebar-hover text-foreground'
                      : 'border-transparent text-admin-sidebar-muted hover:bg-admin-sidebar-hover/60 hover:text-foreground'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t.label}</span>
                  </span>
                  {t.count !== undefined && (
                    <span className="font-mono tabular-nums text-[10px] text-muted-foreground">
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        {governanceNav.some((g) => g.show) && (
          <div className="flex flex-col gap-0.5">
            <div className="px-4 pb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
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
                    onClick={() => {
                      setTab(t.id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex items-center gap-2.5 px-4 py-2 text-[12px] font-medium text-left transition-colors border-l-2 ${
                      active
                        ? 'border-foreground bg-admin-sidebar-hover text-foreground'
                        : 'border-transparent text-admin-sidebar-muted hover:bg-admin-sidebar-hover/60 hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-border flex flex-col gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-7 w-7 rounded-full border border-border bg-background text-foreground font-mono text-[10px] font-medium flex items-center justify-center shrink-0">
            {getInitials(userEmail)}
          </div>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-foreground truncate">{userEmail}</div>
            <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              {roleKey} · {entitledModulesCount}/{PERMISSIONS.length} perms
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="xs"
          onClick={logout}
          className="justify-start px-1.5 text-muted-foreground hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Rail */}
      <aside className="hidden lg:flex w-56 shrink-0 bg-admin-sidebar border-r border-border flex-col sticky top-0 h-screen">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      <Dialog open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent className="w-64 max-w-[85vw] p-0 bg-admin-sidebar">
          <DialogTitle className="sr-only">Site studio navigation</DialogTitle>
          {sidebarBody}
        </SheetContent>
      </Dialog>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-background border-b border-border px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </Button>
            <h1 className="text-[14px] font-semibold tracking-[-0.015em] truncate">
              {site.brand.shortName}
            </h1>
            {homePage && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-muted-foreground capitalize">
                <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass(homePage.status)}`} />
                {homePage.status.replace('_', ' ')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="xs"
              onClick={() => setCommandOpen(true)}
              className="hidden sm:inline-flex text-muted-foreground gap-2 pr-2"
            >
              <Search className="h-3 w-3" aria-hidden="true" />
              <span>Jump...</span>
              <kbd className="font-mono text-[9px] border border-border rounded px-1 py-0.5 bg-muted">
                ⌘K
              </kbd>
            </Button>
            <Button variant="outline" size="xs" asChild className="hidden md:inline-flex">
              <a href={`/preview/${site.slug}`} target="_blank" rel="noreferrer">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Preview
              </a>
            </Button>
            <Button size="xs" asChild>
              <a href={`/sites/${site.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Live site</span>
              </a>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto flex flex-col gap-6">
          {/* TAB: Overview */}
          {tab === 'overview' && (
            <div className="flex flex-col gap-6">
              {/* Hairline KPI Ledger Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 border border-border rounded-md bg-background divide-y lg:divide-y-0 lg:divide-x divide-border">
                {[
                  {
                    label: 'Pages',
                    value: pages.length,
                    hint: `${pages.filter((p) => p.status === 'published').length} published`,
                  },
                  { label: 'Sections', value: totalSections, hint: 'Across all pages' },
                  {
                    label: 'Collections',
                    value: collections.length,
                    hint: `${collections.reduce((a, c) => a + c.items.length, 0)} records`,
                  },
                  {
                    label: 'New Inquiries',
                    value: newInquiriesCount,
                    hint: `${inquiries.length} total leads`,
                  },
                ].map((stat) => (
                  <div key={stat.label} className="px-5 py-4 flex flex-col gap-1">
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                      {stat.label}
                    </span>
                    <span className="text-[26px] leading-none font-semibold tracking-[-0.03em] tabular-nums text-foreground mt-0.5">
                      {stat.value}
                    </span>
                    <span className="text-[11px] text-muted-foreground">{stat.hint}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2/3 */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                  {/* Publishing Workflow */}
                  <section className="border border-border rounded-md bg-background">
                    <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-[13px] font-semibold text-foreground">
                          Publishing workflow
                        </h2>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {homePage ? `Home page: ${homePage.title}` : 'No pages configured yet'}
                        </p>
                      </div>
                      {homePage && can('pages:read') && (
                        <Button variant="outline" size="xs" onClick={() => setTab('pages')}>
                          Open builder
                        </Button>
                      )}
                    </div>

                    <div className="p-5 flex flex-col gap-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 border border-border rounded divide-y sm:divide-y-0 sm:divide-x divide-border overflow-hidden">
                        {WORKFLOW_STEPS.map((s, idx) => {
                          const isCurrent = homePage?.status === s.state;
                          const isPassed = activeStepIndex > idx;
                          return (
                            <div
                              key={s.state}
                              className={`px-3.5 py-3 flex flex-col gap-1 ${
                                isCurrent
                                  ? 'bg-foreground text-background'
                                  : isPassed
                                    ? 'bg-muted/70 text-foreground'
                                    : 'bg-background text-muted-foreground'
                              }`}
                            >
                              <span
                                className={`font-mono text-[9px] uppercase tracking-wider ${
                                  isCurrent ? 'text-background/70' : 'text-muted-foreground'
                                }`}
                              >
                                {s.step}
                              </span>
                              <span className="text-xs font-medium">{s.label}</span>
                            </div>
                          );
                        })}
                      </div>

                      {homePage && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] text-muted-foreground">
                            Available for role{' '}
                            <strong className="capitalize text-foreground">{roleKey}</strong>
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {getAvailableTransitions(PAGE_WORKFLOW, homePage.status, permissions).map(
                              (rule) => (
                                <Button
                                  key={rule.to}
                                  variant={rule.to === 'published' ? 'default' : 'outline'}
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
                    </div>
                  </section>

                  {/* Pending Reviews */}
                  <section className="border border-border rounded-md bg-background">
                    <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                      <h2 className="text-[13px] font-semibold text-foreground">Pending reviews</h2>
                      <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
                        {pendingReviewPages.length} awaiting
                      </span>
                    </div>
                    {pendingReviewPages.length === 0 ? (
                      <div className="px-5 py-6 text-xs text-muted-foreground">
                        No pages are currently awaiting review. Editors can submit drafts from the Pages &amp; Builder workspace.
                      </div>
                    ) : (
                      <div className="divide-y divide-border">
                        {pendingReviewPages.map((page) => {
                          const rules = getAvailableTransitions(
                            PAGE_WORKFLOW,
                            page.status,
                            permissions
                          );
                          return (
                            <div
                              key={page.id}
                              className="px-5 py-3 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div>
                                <div className="text-xs font-medium text-foreground">
                                  {page.title}
                                </div>
                                <div className="font-mono text-[10px] text-muted-foreground">
                                  /{page.slug || ''} · {page.updatedBy || 'team'}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {rules.map((r) => (
                                  <Button
                                    key={r.to}
                                    variant={r.to === 'draft' ? 'outline' : 'default'}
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
                  </section>

                  {/* Recent Activity */}
                  <section className="border border-border rounded-md bg-background">
                    <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                      <h2 className="text-[13px] font-semibold text-foreground">Recent activity</h2>
                      {can('audit:read') && (
                        <Button variant="ghost" size="xs" onClick={() => setTab('audit')}>
                          View all
                        </Button>
                      )}
                    </div>
                    {auditLogs.length === 0 ? (
                      <EmptyState
                        illustration="activity"
                        title="No activity recorded yet"
                        description="Content edits, workflow transitions, and role changes appear here automatically."
                      />
                    ) : (
                      <div className="divide-y divide-border">
                        {auditLogs.slice(0, 6).map((log) => (
                          <div
                            key={log.id}
                            className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 flex items-center gap-2">
                              <Badge variant="secondary" className="font-mono">
                                {log.action}
                              </Badge>
                              <span className="text-foreground truncate">{log.summary}</span>
                            </div>
                            <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                              {log.actorEmail}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {/* Right 1/3 */}
                <div className="flex flex-col gap-6">
                  <section className="border border-border rounded-md bg-background">
                    <div className="px-5 py-4 border-b border-border flex items-center gap-2">
                      <Globe className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                      <h2 className="text-[13px] font-semibold text-foreground">Domain &amp; routing</h2>
                    </div>
                    <div className="p-5 flex flex-col gap-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Public path</span>
                        <span className="font-mono text-foreground">/sites/{site.slug}</span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Custom domain</span>
                        <span className="font-mono text-foreground truncate max-w-[150px]">
                          {site.domains[0] || 'Not configured'}
                        </span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Theme pack</span>
                        <span className="font-mono text-[11px] text-foreground">{site.themeId}</span>
                      </div>
                    </div>
                  </section>

                  <section className="border border-border rounded-md bg-background">
                    <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                      <h2 className="text-[13px] font-semibold text-foreground">Readiness</h2>
                      <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
                        {healthScore}/{healthChecks.length}
                      </span>
                    </div>
                    <div className="p-5 flex flex-col gap-2.5 text-xs">
                      {healthChecks.map((check) => (
                        <div key={check.label} className="flex items-center gap-2">
                          <CheckCircle2
                            className={`h-3.5 w-3.5 shrink-0 ${
                              check.ok ? 'text-status-published-text' : 'text-muted-foreground/35'
                            }`}
                            aria-hidden="true"
                          />
                          <span className={check.ok ? 'text-foreground' : 'text-muted-foreground'}>
                            {check.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="border border-border rounded-md bg-background">
                    <div className="px-5 py-4 border-b border-border">
                      <h2 className="text-[13px] font-semibold text-foreground">Shortcuts</h2>
                    </div>
                    <div className="p-3 flex flex-col gap-1">
                      {can('pages:read') && (
                        <Button
                          variant="ghost"
                          size="xs"
                          className="justify-start text-foreground"
                          onClick={() => setTab('pages')}
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          Open Pages &amp; Builder
                        </Button>
                      )}
                      {can('site:theme') && (
                        <Button
                          variant="ghost"
                          size="xs"
                          className="justify-start text-foreground"
                          onClick={() => setTab('theme')}
                        >
                          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                          Customize theme tokens
                        </Button>
                      )}
                      {can('inquiries:read') && (
                        <Button
                          variant="ghost"
                          size="xs"
                          className="justify-start text-foreground"
                          onClick={() => setTab('inquiries')}
                        >
                          <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                          Review inquiries ({inquiries.length})
                        </Button>
                      )}
                      {can('users:manage') && (
                        <Button
                          variant="ghost"
                          size="xs"
                          className="justify-start text-foreground"
                          onClick={() => setTab('team')}
                        >
                          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                          Manage team &amp; RBAC
                        </Button>
                      )}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}

          {/* TAB: Theme */}
          {tab === 'theme' && (
            <section className="border border-border rounded-md bg-background">
              <div className="px-5 py-4 border-b border-border">
                <h2 className="text-sm font-semibold text-foreground">Theme tokens</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure palette colors and border radius preset via safe CSS variables.
                </p>
              </div>
              <div className="p-5 sm:p-6">
                <DynamicForm
                  schema={themeTokensSchema}
                  fieldMeta={themeTokensFieldMeta}
                  initialValues={site.theme}
                  submitLabel="Save theme tokens"
                  submitVariant="default"
                  className="flex flex-col gap-5"
                  onSubmit={(data) => patchSite('theme', data)}
                />
              </div>
            </section>
          )}

          {/* TAB: Brand, Navigation & SEO */}
          {tab === 'brand' && (
            <Tabs defaultValue={can('site:settings') ? 'brand' : 'navigation'}>
              <TabsList>
                {can('site:settings') && <TabsTrigger value="brand">Brand &amp; contacts</TabsTrigger>}
                {can('site:navigation') && <TabsTrigger value="navigation">Navigation &amp; footer</TabsTrigger>}
                {can('site:settings') && <TabsTrigger value="seo">Default SEO</TabsTrigger>}
              </TabsList>
              {can('site:settings') && (
                <TabsContent value="brand">
                  <section className="border border-border rounded-md bg-background">
                    <div className="px-5 py-4 border-b border-border">
                      <h2 className="text-sm font-semibold text-foreground">
                        Brand identity &amp; contact channels
                      </h2>
                    </div>
                    <div className="p-5 sm:p-6">
                      <DynamicForm
                        schema={siteBrandSchema}
                        initialValues={site.brand}
                        submitLabel="Save brand details"
                        submitVariant="default"
                        className="flex flex-col gap-5"
                        onSubmit={(data) => patchSite('brand', data)}
                      />
                    </div>
                  </section>
                </TabsContent>
              )}
              {can('site:navigation') && (
                <TabsContent value="navigation">
                  <section className="border border-border rounded-md bg-background">
                    <div className="px-5 py-4 border-b border-border">
                      <h2 className="text-sm font-semibold text-foreground">
                        Header navigation &amp; footer links
                      </h2>
                    </div>
                    <div className="p-5 sm:p-6">
                      <DynamicForm
                        schema={siteNavigationSchema}
                        initialValues={site.navigation}
                        submitLabel="Save navigation"
                        submitVariant="default"
                        className="flex flex-col gap-5"
                        onSubmit={(data) => patchSite('navigation', data)}
                      />
                    </div>
                  </section>
                </TabsContent>
              )}
              {can('site:settings') && (
                <TabsContent value="seo">
                  <section className="border border-border rounded-md bg-background">
                    <div className="px-5 py-4 border-b border-border">
                      <h2 className="text-sm font-semibold text-foreground">Default SEO metadata</h2>
                    </div>
                    <div className="p-5 sm:p-6">
                      <DynamicForm
                        schema={siteSeoSchema}
                        initialValues={site.seo}
                        submitLabel="Save SEO settings"
                        submitVariant="default"
                        className="flex flex-col gap-5"
                        onSubmit={(data) => patchSite('seo', data)}
                      />
                    </div>
                  </section>
                </TabsContent>
              )}
            </Tabs>
          )}

          {/* TAB: Collections */}
          {tab === 'collections' && (
            <div className="flex flex-col gap-6">
              {collections.length === 0 && (
                <section className="border border-border rounded-md bg-background">
                  <EmptyState
                    illustration="layers"
                    title="No collections defined"
                    description="Structured collections for this website will appear here once defined in its seed or theme pack."
                  />
                </section>
              )}
              {collections.map((col) => {
                const { schema, fieldMeta } = buildZodFromFieldSpecs(col.fields);
                return (
                  <section key={col.id} className="border border-border rounded-md bg-background">
                    <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-semibold text-foreground">{col.name}</h2>
                        <p className="text-xs text-muted-foreground mt-0.5">{col.description}</p>
                      </div>
                      <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
                        {col.items.length} records
                      </span>
                    </div>
                    <div className="p-5 sm:p-6 flex flex-col gap-5">
                      {col.items.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {col.items.map((item) => (
                            <div
                              key={item.id}
                              className="rounded border border-border bg-muted/40 p-3 flex items-start justify-between gap-2 text-xs"
                            >
                              <pre className="whitespace-pre-wrap font-mono text-[11px] text-foreground overflow-hidden min-w-0">
                                {JSON.stringify(item.data, null, 2)}
                              </pre>
                              {can('collections:delete') && (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="Delete item"
                                  className="text-destructive hover:bg-status-suspended-bg shrink-0"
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
                      )}
                      {can('collections:write') && (
                        <DynamicForm
                          title={`Add ${col.name} record`}
                          schema={schema}
                          fieldMeta={fieldMeta}
                          submitLabel="Add record"
                          submitVariant="default"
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
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {/* TAB: Inquiries */}
          {tab === 'inquiries' && (
            <section className="border border-border rounded-md bg-background overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1">
                  {INQUIRY_FILTERS.map((f) => {
                    const active = inquiryFilter === f.id;
                    const count =
                      f.id === 'all'
                        ? inquiries.length
                        : inquiries.filter((i) => i.status === f.id).length;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setInquiryFilter(f.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                          active
                            ? 'bg-foreground text-background'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                      >
                        {f.label}{' '}
                        <span className="font-mono tabular-nums opacity-70">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredInquiries.length === 0 ? (
                <EmptyState
                  illustration="inbox"
                  title={
                    inquiries.length === 0
                      ? 'No inquiries received yet'
                      : `No ${inquiryFilter} inquiries`
                  }
                  description={
                    inquiries.length === 0
                      ? 'Validated leads submitted through your website contact form will appear here.'
                      : 'Switch status filters to view leads in other workflow stages.'
                  }
                />
              ) : (
                <div className="divide-y divide-border">
                  {filteredInquiries.map((inq) => (
                    <div key={inq.id} className="p-5 flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-semibold text-[13px] text-foreground">
                            {inq.fullName}
                          </span>{' '}
                          <span className="text-xs text-muted-foreground">
                            {inq.companyName} · {inq.email}
                          </span>
                        </div>
                        <Badge
                          variant={
                            inq.status === 'new'
                              ? 'review'
                              : inq.status === 'closed'
                                ? 'draft'
                                : 'secondary'
                          }
                          className="font-mono uppercase"
                        >
                          {inq.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {inq.projectDetails}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {getAvailableTransitions(INQUIRY_WORKFLOW, inq.status, permissions).map(
                          (rule) => (
                            <Button
                              key={rule.to}
                              variant="outline"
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
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB: Team & RBAC */}
          {tab === 'team' && (
            <div className="flex flex-col gap-6">
              <section className="border border-border rounded-md bg-background overflow-hidden">
                <div className="px-5 py-4 border-b border-border">
                  <h2 className="text-sm font-semibold text-foreground">Team members</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Effective permissions are strictly clamped to this website&apos;s platform ceiling.
                  </p>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Member</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-right">Custom Perms</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="text-xs font-medium">{m.user.name}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">
                          {m.user.email}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono uppercase">
                            {m.roleKey}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono tabular-nums text-[11px] text-muted-foreground">
                          {m.customPermissions?.length ?? 0}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="xs"
                            disabled={Boolean(m.user.isPlatformAdmin) && !isPlatformAdmin}
                            onClick={() =>
                              setResetTarget({
                                userId: m.userId,
                                name: m.user.name,
                                email: m.user.email,
                              })
                            }
                          >
                            <KeyRound className="h-3 w-3" aria-hidden="true" />
                            Reset password
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </section>

              <section className="border border-border rounded-md bg-background">
                <div className="px-5 py-4 border-b border-border">
                  <h2 className="text-sm font-semibold text-foreground">Add or assign member</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Assign a role and optional custom permissions validated with <code className="font-mono">@autoweb/form-engine</code>.
                  </p>
                </div>
                <div className="p-5 sm:p-6">
                  <DynamicForm
                    schema={inviteMemberSchema}
                    fieldMeta={inviteMemberFieldMeta}
                    initialValues={{ roleKey: 'editor' }}
                    submitting={inviting}
                    submitLabel="Save member role"
                    submitVariant="default"
                    className="flex flex-col gap-5"
                    extraContent={
                      <div className="pt-4 border-t border-border">
                        <PermissionMatrix
                          title="Extra custom permissions (clamped to ceiling)"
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
                </div>
              </section>
            </div>
          )}

          {/* TAB: Audit Log */}
          {tab === 'audit' && (
            <section className="border border-border rounded-md bg-background overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Audit log</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Immutable record of content, workflow, RBAC, and configuration changes.
                  </p>
                </div>
                <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
                  {auditLogs.length} events
                </span>
              </div>
              {auditLogs.length === 0 ? (
                <EmptyState
                  illustration="activity"
                  title="No audit events yet"
                  description="Actions performed in Studio will be logged here with actor and timestamp."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Action</TableHead>
                      <TableHead>Summary</TableHead>
                      <TableHead>Actor</TableHead>
                      <TableHead className="text-right">Timestamp</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {auditLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell>
                          <Badge variant="secondary" className="font-mono">
                            {log.action}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-foreground">{log.summary}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">
                          {log.actorEmail}
                        </TableCell>
                        <TableCell className="text-right font-mono tabular-nums text-[10px] text-muted-foreground whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </section>
          )}
        </main>
      </div>

      {/* Reset Password Dialog (Zod-Form) */}
      <Dialog
        open={Boolean(resetTarget)}
        onOpenChange={(open) => !open && setResetTarget(null)}
      >
        <DialogContent className="max-w-md">
          {resetTarget && (
            <>
              <DialogHeader>
                <DialogTitle>Reset password</DialogTitle>
                <DialogDescription>
                  Set a new password for <strong>{resetTarget.name}</strong> ({resetTarget.email}). This action is recorded in the audit log.
                </DialogDescription>
              </DialogHeader>
              <DynamicForm
                schema={resetPasswordFormSchema}
                fieldMeta={resetPasswordFieldMeta}
                columns={1}
                submitting={resettingPw}
                submitLabel="Update password"
                submitVariant="default"
                onCancel={() => setResetTarget(null)}
                className="flex flex-col gap-4 pt-2"
                onSubmit={async (values) => {
                  setResettingPw(true);
                  try {
                    const res = await fetch(`/api/admin/sites/${site.id}/members`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        userId: resetTarget.userId,
                        newPassword: values.newPassword,
                      }),
                    });
                    const json = (await res.json()) as { ok?: boolean; message?: string };
                    if (!res.ok || !json.ok) {
                      flash('err', json.message || 'Could not reset password.');
                      return;
                    }
                    flash('ok', `Password updated for ${resetTarget.email}.`);
                    setResetTarget(null);
                    await refresh();
                  } finally {
                    setResettingPw(false);
                  }
                }}
              />
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Command Palette (Ctrl/⌘ + K) */}
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} items={commandItems} />

      <FloatingToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
