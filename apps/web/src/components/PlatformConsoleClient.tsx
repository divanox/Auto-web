'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Globe,
  LayoutGrid,
  LogOut,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Settings2,
  Shield,
} from 'lucide-react';
import { z } from 'zod';
import {
  PERMISSIONS,
  type Permission,
  type SiteRecord,
} from '@autoweb/core';
import { DynamicForm } from '@autoweb/form-engine';
import { SITE_WORKFLOW, getAvailableTransitions } from '@autoweb/workflow';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  SheetContent,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PALETTE_PRESETS, SITE_TEMPLATES, getPaletteById } from '@/lib/templates';

type PlatformTab = 'sites' | 'templates' | 'create';

interface PlatformSiteRow {
  site: SiteRecord;
  memberCount: number;
}

const createSiteFormSchema = z.object({
  brandName: z.string().trim().min(2, 'Brand name is required.'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required.')
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers, and hyphens only.'),
  domain: z.string().trim().optional(),
  tagline: z.string().trim().optional(),
  ownerName: z.string().trim().optional(),
  ownerEmail: z.string().trim().email('Enter a valid email.').optional().or(z.literal('')),
  ownerPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .optional()
    .or(z.literal('')),
});

const createSiteFieldMeta = {
  brandName: {
    label: 'Client Brand Name',
    placeholder: 'e.g. Northwind Advisory',
  },
  slug: {
    label: 'URL Slug',
    placeholder: 'e.g. northwind-advisory',
    description: 'Accessible at /sites/<slug>',
  },
  domain: {
    label: 'Custom Domain (optional)',
    placeholder: 'e.g. northwind.com',
  },
  tagline: {
    label: 'Tagline (optional)',
    placeholder: 'Short positioning tagline',
  },
  ownerName: {
    label: 'Client Owner Name (optional)',
    placeholder: 'Full name',
  },
  ownerEmail: {
    label: 'Client Owner Email (optional)',
    widget: 'email' as const,
    placeholder: 'owner@client.com',
  },
  ownerPassword: {
    label: 'Initial Owner Password (optional)',
    widget: 'password' as const,
    placeholder: 'Minimum 8 characters',
    colSpan: 2 as const,
    description: 'If provided with Owner Email, creates an isolated owner account for this website.',
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function PlatformConsoleClient({
  userEmail,
  initialSites,
}: {
  userEmail: string;
  initialSites: PlatformSiteRow[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<PlatformTab>('sites');
  const [rows, setRows] = useState<PlatformSiteRow[]>(initialSites);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [themeFilter, setThemeFilter] = useState<string>('all');

  // Permissions Sheet drawer
  const [drawerSite, setDrawerSite] = useState<SiteRecord | null>(null);
  const [entitlementDraft, setEntitlementDraft] = useState<Permission[]>([]);
  const [savingEntitlements, setSavingEntitlements] = useState(false);

  // Workflow Confirm Dialog (Suspend / Reactivate)
  const [pendingTransition, setPendingTransition] = useState<{
    site: SiteRecord;
    targetState: 'active' | 'suspended';
    label: string;
  } | null>(null);
  const [transitioning, setTransitioning] = useState(false);

  // Create Website wizard selections
  const [selectedTemplateId, setSelectedTemplateId] = useState(SITE_TEMPLATES[0].id);
  const [selectedPaletteId, setSelectedPaletteId] = useState(SITE_TEMPLATES[0].recommendedPaletteId);
  const [allowedPermissions, setAllowedPermissions] = useState<Permission[]>([
    ...SITE_TEMPLATES[0].defaultPermissions,
  ]);
  const [creating, setCreating] = useState(false);

  const flash = (kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4000);
  };

  async function reload() {
    const res = await fetch('/api/platform/sites');
    if (res.ok) {
      const json = (await res.json()) as { sites: PlatformSiteRow[] };
      setRows(json.sites ?? []);
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  const activeCount = useMemo(
    () => rows.filter((r) => r.site.status !== 'suspended').length,
    [rows]
  );
  const suspendedCount = useMemo(
    () => rows.filter((r) => r.site.status === 'suspended').length,
    [rows]
  );
  const uniqueThemes = useMemo(
    () => Array.from(new Set(rows.map((r) => r.site.themeId))),
    [rows]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter(({ site }) => {
      const st = site.status === 'suspended' ? 'suspended' : 'active';
      const matchSearch =
        !q ||
        site.brand.shortName.toLowerCase().includes(q) ||
        site.brand.legalName.toLowerCase().includes(q) ||
        site.slug.toLowerCase().includes(q) ||
        site.domains.some((d) => d.toLowerCase().includes(q));
      const matchStatus = statusFilter === 'all' || st === statusFilter;
      const matchTheme = themeFilter === 'all' || site.themeId === themeFilter;
      return matchSearch && matchStatus && matchTheme;
    });
  }, [rows, searchQuery, statusFilter, themeFilter]);

  function resetFilters() {
    setSearchQuery('');
    setStatusFilter('all');
    setThemeFilter('all');
  }

  async function saveEntitlements() {
    if (!drawerSite) return;
    setSavingEntitlements(true);
    try {
      const res = await fetch(`/api/platform/sites/${drawerSite.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowedPermissions: entitlementDraft }),
      });
      if (res.ok) {
        flash('ok', `Updated module entitlements for ${drawerSite.brand.shortName}.`);
        setDrawerSite(null);
        await reload();
      } else {
        const json = (await res.json()) as { message?: string };
        flash('err', json.message || 'Select at least one permission.');
      }
    } finally {
      setSavingEntitlements(false);
    }
  }

  async function executeSiteTransition() {
    if (!pendingTransition) return;
    setTransitioning(true);
    try {
      const { site, targetState } = pendingTransition;
      const res = await fetch(`/api/platform/sites/${site.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: targetState }),
      });
      if (res.ok) {
        flash('ok', `${site.brand.shortName} moved to ${targetState}.`);
        setPendingTransition(null);
        await reload();
      } else {
        const json = (await res.json()) as { message?: string };
        flash('err', json.message || 'Failed to update website status.');
      }
    } finally {
      setTransitioning(false);
    }
  }

  const navItems: Array<{ id: PlatformTab; label: string; icon: typeof Globe; count?: number }> = [
    { id: 'sites', label: 'Client Websites', icon: Globe, count: rows.length },
    { id: 'templates', label: 'Template Gallery', icon: LayoutGrid, count: SITE_TEMPLATES.length },
    { id: 'create', label: 'Create Website', icon: Plus },
  ];

  const activeTemplate = SITE_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? SITE_TEMPLATES[0];

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* World 1 — Neutral Hairline Platform Console Rail */}
      <aside className="w-60 shrink-0 bg-admin-sidebar text-on-admin-sidebar flex flex-col border-r border-border">
        <div className="h-14 px-4 border-b border-border flex items-center gap-2.5">
          <div className="h-7 w-7 rounded bg-foreground text-background font-mono text-[11px] font-semibold flex items-center justify-center shrink-0">
            AW
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold tracking-[-0.01em] leading-none truncate">
              Auto-web
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground mt-1">
              Console
            </div>
          </div>
        </div>

        <nav className="flex-1 py-4 flex flex-col gap-5" aria-label="Platform navigation">
          <div className="flex flex-col gap-0.5">
            <div className="px-4 pb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              Workspace
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-between gap-2 px-4 py-2 text-[12px] font-medium text-left transition-colors border-l-2 ${
                    active
                      ? 'border-foreground bg-admin-sidebar-hover text-foreground'
                      : 'border-transparent text-admin-sidebar-muted hover:bg-admin-sidebar-hover/60 hover:text-foreground'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="font-mono tabular-nums text-[10px] text-muted-foreground">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-border flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-7 w-7 rounded-full border border-border bg-background text-foreground font-mono text-[10px] font-medium flex items-center justify-center shrink-0">
              {getInitials(userEmail)}
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-foreground truncate">
                {userEmail}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Super-Admin
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="justify-start text-muted-foreground hover:text-foreground px-2"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-background border-b border-border px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-[15px] font-semibold tracking-[-0.015em] truncate">
              {tab === 'sites' && 'Client Websites'}
              {tab === 'templates' && 'Template Gallery'}
              {tab === 'create' && 'Create Website'}
            </h1>
            <span className="text-muted-foreground/50 hidden sm:inline">/</span>
            <span className="font-mono text-[11px] text-muted-foreground hidden sm:inline">
              Platform Console
            </span>
          </div>
          <Button size="sm" onClick={() => setTab('create')}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Create Website
          </Button>
        </header>

        <main className="flex-1 p-6 lg:p-8 flex flex-col gap-6 max-w-7xl w-full mx-auto">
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

          {/* Hairline KPI Ledger Strip (Real DB Counts) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-border rounded-md bg-background divide-y lg:divide-y-0 lg:divide-x divide-border">
            {[
              { label: 'Total Websites', value: rows.length, hint: 'Provisioned tenants' },
              { label: 'Active Websites', value: activeCount, hint: 'Live & editable' },
              { label: 'Suspended', value: suspendedCount, hint: 'Blocked via workflow' },
              { label: 'Templates', value: SITE_TEMPLATES.length, hint: 'Ready to provision' },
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

          {/* TAB: Client Websites Table */}
          {tab === 'sites' && (
            <Card>
              <CardHeader className="pb-4 gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle>Provisioned Client Websites</CardTitle>
                    <CardDescription className="mt-1">
                      Control module entitlements, run lifecycle transitions, or launch a tenant&apos;s isolated Site Studio.
                    </CardDescription>
                  </div>
                  <Badge variant="secondary" className="font-mono">
                    Showing {filteredRows.length} of {rows.length}
                  </Badge>
                </div>

                {/* Filter Toolbar */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search
                      className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by website name, slug, or custom domain..."
                      className="pl-8 text-xs"
                    />
                  </div>
                  <div className="w-40">
                    <Select
                      value={statusFilter}
                      onValueChange={(v) => setStatusFilter(v as 'all' | 'active' | 'suspended')}
                    >
                      <SelectTrigger className="text-xs">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="suspended">Suspended</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-44">
                    <Select value={themeFilter} onValueChange={setThemeFilter}>
                      <SelectTrigger className="text-xs">
                        <SelectValue placeholder="Theme" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Themes</SelectItem>
                        {uniqueThemes.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>

              <Separator />

              <CardContent className="p-0">
                {filteredRows.length === 0 ? (
                  <div className="p-12 text-center flex flex-col items-center gap-3">
                    <Globe className="h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {rows.length === 0
                          ? 'No client websites provisioned yet'
                          : 'No websites match your current filters'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {rows.length === 0
                          ? 'Pick a starter template or launch a blank site to get started.'
                          : 'Try clearing your search term or resetting the filter controls.'}
                      </p>
                    </div>
                    {rows.length === 0 ? (
                      <Button size="sm" onClick={() => setTab('templates')}>
                        Browse Templates
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" onClick={resetFilters}>
                        Reset Filters
                      </Button>
                    )}
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Website</TableHead>
                        <TableHead>URL Slug</TableHead>
                        <TableHead>Custom Domain</TableHead>
                        <TableHead>Theme</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Modules</TableHead>
                        <TableHead>Team</TableHead>
                        <TableHead>Updated</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRows.map(({ site, memberCount }) => {
                        const status = site.status === 'suspended' ? 'suspended' : 'active';
                        const allowedCount =
                          site.allowedPermissions?.length ?? PERMISSIONS.length;
                        const transitions = getAvailableTransitions(
                          SITE_WORKFLOW,
                          status,
                          PERMISSIONS
                        );

                        return (
                          <TableRow key={site.id}>
                            <TableCell>
                              <div className="flex items-center gap-2.5">
                                <div className="h-7 w-7 rounded border border-border bg-muted text-foreground font-mono font-medium text-[10px] flex items-center justify-center shrink-0">
                                  {getInitials(site.brand.shortName)}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-medium text-xs text-foreground truncate">
                                    {site.brand.shortName}
                                  </div>
                                  <div className="text-[11px] text-muted-foreground truncate max-w-[180px]">
                                    {site.brand.legalName}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              /sites/{site.slug}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-foreground">
                              {site.domains.length > 0 ? site.domains[0] : '—'}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="font-mono text-[10px]">
                                {site.themeId}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={status === 'suspended' ? 'suspended' : 'published'}>
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    status === 'suspended' ? 'bg-status-suspended-text' : 'bg-status-published-text'
                                  }`}
                                />
                                {status === 'suspended' ? 'Suspended' : 'Active'}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs text-foreground">
                              {allowedCount} / {PERMISSIONS.length}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {memberCount}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {formatDate(site.updatedAt)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="inline-flex items-center justify-end gap-1">
                                <Button variant="brand" size="xs" asChild>
                                  <Link href={`/admin/sites/${site.slug}`}>
                                    <Settings2 className="h-3 w-3" aria-hidden="true" />
                                    Studio
                                  </Link>
                                </Button>
                                <Button variant="outline" size="xs" asChild>
                                  <a
                                    href={`/sites/${site.slug}`}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                    Live
                                  </a>
                                </Button>
                                <Button
                                  variant="outline"
                                  size="icon-sm"
                                  title="Module Permissions Ceiling"
                                  aria-label={`Manage permissions for ${site.brand.shortName}`}
                                  onClick={() => {
                                    setDrawerSite(site);
                                    setEntitlementDraft(
                                      site.allowedPermissions ?? [...PERMISSIONS]
                                    );
                                  }}
                                >
                                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                                </Button>
                                {transitions.map((rule) => (
                                  <Button
                                    key={rule.to}
                                    variant={rule.to === 'suspended' ? 'outline' : 'secondary'}
                                    size="icon-sm"
                                    title={rule.label}
                                    aria-label={`${rule.label} ${site.brand.shortName}`}
                                    onClick={() =>
                                      setPendingTransition({
                                        site,
                                        targetState: rule.to,
                                        label: rule.label,
                                      })
                                    }
                                    className={
                                      rule.to === 'suspended'
                                        ? 'text-destructive hover:bg-status-suspended-bg'
                                        : 'text-status-published-text hover:bg-status-published-bg'
                                    }
                                  >
                                    {rule.to === 'suspended' ? (
                                      <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    ) : (
                                      <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    )}
                                  </Button>
                                ))}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}

          {/* TAB: Template Gallery */}
          {tab === 'templates' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {SITE_TEMPLATES.map((tpl) => {
                const palette = getPaletteById(tpl.recommendedPaletteId);
                return (
                  <Card
                    key={tpl.id}
                    className="overflow-hidden flex flex-col hover:border-client-brand transition-colors"
                  >
                    <div
                      className="h-28 p-3.5 flex flex-col justify-between border-b border-border"
                      style={{ backgroundColor: palette.tokens.surface }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="h-2 w-12 rounded-full"
                          style={{ backgroundColor: palette.tokens.navy }}
                        />
                        <span
                          className="h-3 w-8 rounded"
                          style={{ backgroundColor: palette.tokens.primary }}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 items-end">
                        <div className="col-span-2 flex flex-col gap-1">
                          <span
                            className="h-2.5 w-full rounded"
                            style={{ backgroundColor: palette.tokens.onSurface }}
                          />
                          <span
                            className="h-1.5 w-3/4 rounded"
                            style={{ backgroundColor: palette.tokens.outline }}
                          />
                        </div>
                        <span
                          className="h-8 rounded"
                          style={{ backgroundColor: palette.tokens.navy }}
                        />
                      </div>
                    </div>

                    <CardContent className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold text-sm text-foreground">{tpl.name}</h3>
                        </div>
                        <div className="font-mono text-[10px] uppercase text-muted-foreground">
                          {tpl.category} · {tpl.starterSections.length} starter sections
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {tpl.description}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2.5 pt-2 border-t border-border">
                        <div className="flex flex-wrap gap-1">
                          {tpl.sectionPreview.map((sec) => (
                            <Badge key={sec} variant="secondary" className="text-[10px] font-normal">
                              {sec}
                            </Badge>
                          ))}
                        </div>
                        <Button
                          variant="brand"
                          size="sm"
                          className="w-full"
                          onClick={() => {
                            setSelectedTemplateId(tpl.id);
                            setSelectedPaletteId(tpl.recommendedPaletteId);
                            setAllowedPermissions([...tpl.defaultPermissions]);
                            setTab('create');
                          }}
                        >
                          Use This Template
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* TAB: Create Website (Zod-Form + Template/Palette Picker + Permission Ceiling) */}
          {tab === 'create' && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">Provision New Client Website</CardTitle>
                    <CardDescription className="mt-1">
                      Template: <span className="font-semibold text-foreground">{activeTemplate.name}</span>
                    </CardDescription>
                  </div>
                  <Button variant="outline" size="xs" onClick={() => setTab('templates')}>
                    Change Template
                  </Button>
                </div>
              </CardHeader>
              <Separator />
              <CardContent className="p-5 flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-foreground">Color Palette</span>
                  <div className="flex flex-wrap gap-2">
                    {PALETTE_PRESETS.map((pal) => {
                      const active = selectedPaletteId === pal.id;
                      return (
                        <Button
                          key={pal.id}
                          type="button"
                          variant={active ? 'secondary' : 'outline'}
                          size="xs"
                          onClick={() => setSelectedPaletteId(pal.id)}
                          className={active ? 'border-client-brand bg-client-brand-soft text-client-brand' : ''}
                        >
                          <span className="inline-flex items-center -space-x-1">
                            <span
                              className="h-3 w-3 rounded-full border border-white"
                              style={{ backgroundColor: pal.tokens.primary }}
                            />
                            <span
                              className="h-3 w-3 rounded-full border border-white"
                              style={{ backgroundColor: pal.tokens.navy }}
                            />
                            <span
                              className="h-3 w-3 rounded-full border border-white"
                              style={{ backgroundColor: pal.tokens.accent }}
                            />
                          </span>
                          <span>{pal.name}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <DynamicForm
                  schema={createSiteFormSchema}
                  fieldMeta={createSiteFieldMeta}
                  submitting={creating}
                  submitLabel="Provision Website"
                  onCancel={() => setTab('sites')}
                  className="flex flex-col gap-5"
                  extraContent={
                    <div className="pt-2 border-t border-border">
                      <PermissionMatrix
                        title="Allowed Modules / Tenant Permission Ceiling"
                        selected={allowedPermissions}
                        onChange={setAllowedPermissions}
                      />
                    </div>
                  }
                  onSubmit={async (values) => {
                    if (allowedPermissions.length === 0) {
                      flash('err', 'Select at least one permission for this tenant.');
                      return;
                    }
                    setCreating(true);
                    try {
                      const res = await fetch('/api/platform/sites', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          ...values,
                          templateId: selectedTemplateId,
                          paletteId: selectedPaletteId,
                          allowedPermissions,
                        }),
                      });
                      const json = (await res.json()) as {
                        ok?: boolean;
                        site?: SiteRecord;
                        message?: string;
                      };
                      if (!res.ok || !json.ok || !json.site) {
                        flash('err', json.message || 'Could not create website.');
                        return;
                      }
                      flash('ok', `Provisioned "${json.site.brand.shortName}".`);
                      await reload();
                      setTab('sites');
                    } finally {
                      setCreating(false);
                    }
                  }}
                />
              </CardContent>
            </Card>
          )}
        </main>
      </div>

      {/* Permissions Ceiling Sheet Drawer (shadcn Dialog Sheet) */}
      <Dialog open={Boolean(drawerSite)} onOpenChange={(open) => !open && setDrawerSite(null)}>
        <SheetContent>
          {drawerSite && (
            <>
              <div className="p-5 border-b border-border flex flex-col gap-1 pr-10">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-client-brand" aria-hidden="true" />
                  <DialogTitle>{drawerSite.brand.shortName}</DialogTitle>
                </div>
                <DialogDescription className="font-mono text-[11px]">
                  /sites/{drawerSite.slug}
                  {drawerSite.domains[0] ? ` · ${drawerSite.domains[0]}` : ''}
                </DialogDescription>
              </div>

              <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
                <div className="rounded-md border border-amber-200 bg-status-warning-bg p-3 flex items-start gap-2.5 text-xs text-status-warning-text">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    Disabling a permission clamps every user inside this tenant&apos;s Studio immediately — even tenant owners cannot bypass the platform ceiling.
                  </p>
                </div>

                <PermissionMatrix
                  title="Module Entitlements"
                  selected={entitlementDraft}
                  onChange={setEntitlementDraft}
                  variant="switch"
                  columns={1}
                />
              </div>

              <div className="p-4 border-t border-border flex items-center justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setDrawerSite(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={savingEntitlements || entitlementDraft.length === 0}
                  onClick={saveEntitlements}
                >
                  {savingEntitlements ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Dialog>

      {/* Lifecycle Workflow Confirmation Modal (shadcn Dialog) */}
      <Dialog
        open={Boolean(pendingTransition)}
        onOpenChange={(open) => !open && setPendingTransition(null)}
      >
        <DialogContent className="max-w-md">
          {pendingTransition && (
            <>
              <DialogHeader>
                <div className="flex items-start gap-3">
                  <div
                    className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${
                      pendingTransition.targetState === 'suspended'
                        ? 'bg-status-suspended-bg text-status-suspended-text'
                        : 'bg-status-published-bg text-status-published-text'
                    }`}
                  >
                    {pendingTransition.targetState === 'suspended' ? (
                      <PauseCircle className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <PlayCircle className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                  <div>
                    <DialogTitle>
                      {pendingTransition.label}: {pendingTransition.site.brand.shortName}?
                    </DialogTitle>
                    <DialogDescription className="mt-1.5">
                      {pendingTransition.targetState === 'suspended'
                        ? 'Visitors will see a temporary unavailable notice instead of the live website. The status change is recorded in the audit log via the site-lifecycle workflow.'
                        : 'The website will become publicly reachable again immediately and status will be recorded in the audit log.'}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>
              <DialogFooter className="pt-3 border-t border-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPendingTransition(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant={pendingTransition.targetState === 'suspended' ? 'destructive' : 'brand'}
                  size="sm"
                  disabled={transitioning}
                  onClick={executeSiteTransition}
                >
                  {transitioning ? 'Updating...' : pendingTransition.label}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
