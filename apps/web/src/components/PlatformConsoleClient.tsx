'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe,
  LayoutGrid,
  LogOut,
  Menu,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Settings2,
  Shield,
} from 'lucide-react';
import { z } from 'zod';
import { PERMISSIONS, type Permission, type SiteRecord } from '@autoweb/core';
import { DynamicForm } from '@autoweb/form-engine';
import { SITE_WORKFLOW, getAvailableTransitions } from '@autoweb/workflow';
import { PermissionMatrix } from '@/components/PermissionMatrix';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CommandPalette, type CommandItem } from '@/components/ui/command-palette';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  SheetContent,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FloatingToast, type ToastNotice } from '@/components/ui/toast-notice';
import { PALETTE_PRESETS, SITE_TEMPLATES, getPaletteById } from '@/lib/templates';

type PlatformTab = 'sites' | 'templates' | 'create';
type SortKey = 'name' | 'status' | 'modules' | 'team' | 'updated';
type SortDir = 'asc' | 'desc';

const PAGE_SIZE = 10;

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
    label: 'Client brand name',
    placeholder: 'e.g. Northwind Advisory',
  },
  slug: {
    label: 'URL slug',
    placeholder: 'e.g. northwind-advisory',
    description: 'Accessible at /sites/<slug>',
  },
  domain: {
    label: 'Custom domain (optional)',
    placeholder: 'e.g. northwind.com',
  },
  tagline: {
    label: 'Tagline (optional)',
    placeholder: 'Short positioning tagline',
  },
  ownerName: {
    label: 'Client owner name (optional)',
    placeholder: 'Full name',
  },
  ownerEmail: {
    label: 'Client owner email (optional)',
    widget: 'email' as const,
    placeholder: 'owner@client.com',
  },
  ownerPassword: {
    label: 'Initial owner password (optional)',
    widget: 'password' as const,
    placeholder: 'Minimum 8 characters',
    colSpan: 2 as const,
    description: 'Creates an isolated owner account scoped strictly to this website.',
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

function SortIcon({
  column,
  sortKey,
  sortDir,
}: {
  column: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
}) {
  if (sortKey !== column) {
    return <ArrowUpDown className="h-3 w-3 opacity-40" aria-hidden="true" />;
  }
  return sortDir === 'asc' ? (
    <ArrowUp className="h-3 w-3 text-foreground" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3 w-3 text-foreground" aria-hidden="true" />
  );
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
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  // Filters, sorting, pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [themeFilter, setThemeFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('updated');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [pageIndex, setPageIndex] = useState(0);

  // Entitlements drawer
  const [drawerSite, setDrawerSite] = useState<SiteRecord | null>(null);
  const [entitlementDraft, setEntitlementDraft] = useState<Permission[]>([]);
  const [savingEntitlements, setSavingEntitlements] = useState(false);

  // Lifecycle transition confirmation modal
  const [pendingTransition, setPendingTransition] = useState<{
    site: SiteRecord;
    targetState: 'active' | 'suspended';
    label: string;
  } | null>(null);
  const [transitioning, setTransitioning] = useState(false);

  // Provision website state
  const [selectedTemplateId, setSelectedTemplateId] = useState(SITE_TEMPLATES[0].id);
  const [selectedPaletteId, setSelectedPaletteId] = useState(SITE_TEMPLATES[0].recommendedPaletteId);
  const [allowedPermissions, setAllowedPermissions] = useState<Permission[]>([
    ...SITE_TEMPLATES[0].defaultPermissions,
  ]);
  const [creating, setCreating] = useState(false);

  const flash = (kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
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

  function toggleSort(column: SortKey) {
    if (sortKey === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(column);
      setSortDir(column === 'updated' ? 'desc' : 'asc');
    }
    setPageIndex(0);
  }

  function resetFilters() {
    setSearchQuery('');
    setStatusFilter('all');
    setThemeFilter('all');
    setPageIndex(0);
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

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = rows.filter(({ site }) => {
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

    const mult = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return a.site.brand.shortName.localeCompare(b.site.brand.shortName) * mult;
        case 'status': {
          const sa = a.site.status === 'suspended' ? 'suspended' : 'active';
          const sb = b.site.status === 'suspended' ? 'suspended' : 'active';
          return sa.localeCompare(sb) * mult;
        }
        case 'modules': {
          const ma = a.site.allowedPermissions?.length ?? PERMISSIONS.length;
          const mb = b.site.allowedPermissions?.length ?? PERMISSIONS.length;
          return (ma - mb) * mult;
        }
        case 'team':
          return (a.memberCount - b.memberCount) * mult;
        case 'updated':
        default:
          return a.site.updatedAt.localeCompare(b.site.updatedAt) * mult;
      }
    });
  }, [rows, searchQuery, statusFilter, themeFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const pagedRows = useMemo(
    () =>
      filteredAndSorted.slice(
        safePageIndex * PAGE_SIZE,
        safePageIndex * PAGE_SIZE + PAGE_SIZE
      ),
    [filteredAndSorted, safePageIndex]
  );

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
    { id: 'sites', label: 'Websites', icon: Globe, count: rows.length },
    { id: 'templates', label: 'Templates', icon: LayoutGrid, count: SITE_TEMPLATES.length },
    { id: 'create', label: 'New website', icon: Plus },
  ];

  const commandItems: CommandItem[] = useMemo(
    () => [
      {
        id: 'nav-sites',
        label: 'Client Websites',
        group: 'Navigation',
        icon: Globe,
        hint: String(rows.length),
        onSelect: () => setTab('sites'),
      },
      {
        id: 'nav-templates',
        label: 'Template Gallery',
        group: 'Navigation',
        icon: LayoutGrid,
        hint: String(SITE_TEMPLATES.length),
        onSelect: () => setTab('templates'),
      },
      {
        id: 'nav-create',
        label: 'Provision New Website',
        group: 'Navigation',
        icon: Plus,
        onSelect: () => setTab('create'),
      },
      ...rows.map((r) => ({
        id: `site-${r.site.id}`,
        label: `Open Studio: ${r.site.brand.shortName}`,
        group: 'Websites',
        icon: Settings2,
        hint: `/sites/${r.site.slug}`,
        onSelect: () => router.push(`/admin/sites/${r.site.slug}`),
      })),
    ],
    [rows, router]
  );

  const activeTemplate = SITE_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? SITE_TEMPLATES[0];

  const sidebarBody = (
    <div className="flex flex-col h-full">
      <div className="h-14 px-4 border-b border-border flex items-center gap-2.5 shrink-0">
        <div className="h-6 w-6 rounded bg-foreground text-background font-mono text-[10px] font-semibold flex items-center justify-center shrink-0">
          AW
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold tracking-[-0.015em] leading-none truncate">
            Auto-web
          </div>
          <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground mt-1">
            Platform
          </div>
        </div>
      </div>

      <nav className="flex-1 py-4 flex flex-col gap-0.5" aria-label="Platform navigation">
        <div className="px-4 pb-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
          Console
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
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
      </nav>

      <div className="p-4 border-t border-border flex flex-col gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-7 w-7 rounded-full border border-border bg-background text-foreground font-mono text-[10px] font-medium flex items-center justify-center shrink-0">
            {getInitials(userEmail)}
          </div>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-foreground truncate">{userEmail}</div>
            <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              Super-Admin
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="xs"
          onClick={logout}
          className="justify-start text-muted-foreground hover:text-foreground px-1.5"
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
          <DialogTitle className="sr-only">Platform navigation</DialogTitle>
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
              {tab === 'sites' && 'Client Websites'}
              {tab === 'templates' && 'Template Gallery'}
              {tab === 'create' && 'Provision Website'}
            </h1>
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
            <Button size="xs" onClick={() => setTab('create')}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">New website</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-7xl w-full mx-auto">
          {/* Hairline KPI Ledger Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-border rounded-md bg-background divide-y lg:divide-y-0 lg:divide-x divide-border">
            {[
              { label: 'Websites', value: rows.length, hint: 'Provisioned tenants' },
              { label: 'Active', value: activeCount, hint: 'Public & editable' },
              { label: 'Suspended', value: suspendedCount, hint: 'Locked via workflow' },
              { label: 'Templates', value: SITE_TEMPLATES.length, hint: 'Starter blueprints' },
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

          {/* TAB: Client Websites Table */}
          {tab === 'sites' && (
            <section className="border border-border rounded-md bg-background overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                  <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search
                      className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <Input
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setPageIndex(0);
                      }}
                      placeholder="Filter by name, slug, or domain..."
                      className="pl-8 h-8 text-xs"
                    />
                  </div>
                  <div className="w-32">
                    <Select
                      value={statusFilter}
                      onValueChange={(v) => {
                        setStatusFilter(v as 'all' | 'active' | 'suspended');
                        setPageIndex(0);
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="suspended">Suspended</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-40">
                    <Select
                      value={themeFilter}
                      onValueChange={(v) => {
                        setThemeFilter(v);
                        setPageIndex(0);
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Theme" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All themes</SelectItem>
                        {uniqueThemes.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <span className="font-mono tabular-nums text-[11px] text-muted-foreground shrink-0">
                  {filteredAndSorted.length} {filteredAndSorted.length === 1 ? 'site' : 'sites'}
                </span>
              </div>

              {filteredAndSorted.length === 0 ? (
                <EmptyState
                  illustration={rows.length === 0 ? 'sites' : 'search'}
                  title={
                    rows.length === 0
                      ? 'No client websites provisioned yet'
                      : 'No websites match your filters'
                  }
                  description={
                    rows.length === 0
                      ? 'Start from a reusable template or blank canvas to provision your first isolated tenant website.'
                      : 'Adjust your search query or clear the active status and theme filters.'
                  }
                  action={
                    rows.length === 0 ? (
                      <Button size="xs" onClick={() => setTab('templates')}>
                        Browse templates
                      </Button>
                    ) : (
                      <Button variant="outline" size="xs" onClick={resetFilters}>
                        Reset filters
                      </Button>
                    )
                  }
                />
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1 hover:text-foreground"
                          >
                            Website
                            <SortIcon column="name" sortKey={sortKey} sortDir={sortDir} />
                          </button>
                        </TableHead>
                        <TableHead className="hidden md:table-cell">Slug</TableHead>
                        <TableHead className="hidden xl:table-cell">Custom Domain</TableHead>
                        <TableHead className="hidden lg:table-cell">Theme</TableHead>
                        <TableHead>
                          <button
                            type="button"
                            onClick={() => toggleSort('status')}
                            className="inline-flex items-center gap-1 hover:text-foreground"
                          >
                            Status
                            <SortIcon column="status" sortKey={sortKey} sortDir={sortDir} />
                          </button>
                        </TableHead>
                        <TableHead className="hidden sm:table-cell">
                          <button
                            type="button"
                            onClick={() => toggleSort('modules')}
                            className="inline-flex items-center gap-1 hover:text-foreground"
                          >
                            Modules
                            <SortIcon column="modules" sortKey={sortKey} sortDir={sortDir} />
                          </button>
                        </TableHead>
                        <TableHead className="hidden md:table-cell">
                          <button
                            type="button"
                            onClick={() => toggleSort('team')}
                            className="inline-flex items-center gap-1 hover:text-foreground"
                          >
                            Team
                            <SortIcon column="team" sortKey={sortKey} sortDir={sortDir} />
                          </button>
                        </TableHead>
                        <TableHead className="hidden lg:table-cell">
                          <button
                            type="button"
                            onClick={() => toggleSort('updated')}
                            className="inline-flex items-center gap-1 hover:text-foreground"
                          >
                            Updated
                            <SortIcon column="updated" sortKey={sortKey} sortDir={sortDir} />
                          </button>
                        </TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pagedRows.map(({ site, memberCount }) => {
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
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="h-7 w-7 rounded border border-border bg-muted text-foreground font-mono text-[10px] font-medium flex items-center justify-center shrink-0">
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
                            <TableCell className="hidden md:table-cell font-mono text-[11px] text-muted-foreground">
                              /{site.slug}
                            </TableCell>
                            <TableCell className="hidden xl:table-cell font-mono text-[11px] text-foreground">
                              {site.domains.length > 0 ? site.domains[0] : '—'}
                            </TableCell>
                            <TableCell className="hidden lg:table-cell">
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {site.themeId}
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    status === 'suspended'
                                      ? 'bg-status-suspended-text'
                                      : 'bg-status-published-text'
                                  }`}
                                />
                                {status === 'suspended' ? 'Suspended' : 'Active'}
                              </span>
                            </TableCell>
                            <TableCell className="hidden sm:table-cell font-mono tabular-nums text-[11px] text-muted-foreground">
                              {allowedCount}/{PERMISSIONS.length}
                            </TableCell>
                            <TableCell className="hidden md:table-cell font-mono tabular-nums text-[11px] text-muted-foreground">
                              {memberCount}
                            </TableCell>
                            <TableCell className="hidden lg:table-cell text-[11px] text-muted-foreground whitespace-nowrap">
                              {formatDate(site.updatedAt)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="inline-flex items-center justify-end gap-1">
                                <Button variant="default" size="xs" asChild>
                                  <Link href={`/admin/sites/${site.slug}`}>
                                    Studio
                                  </Link>
                                </Button>
                                <Button variant="outline" size="icon-sm" asChild title="Open live site">
                                  <a
                                    href={`/sites/${site.slug}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`Open live site for ${site.brand.shortName}`}
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                  </a>
                                </Button>
                                <Button
                                  variant="outline"
                                  size="icon-sm"
                                  title="Module permission ceiling"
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
                                    variant="outline"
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

                  {totalPages > 1 && (
                    <div className="px-5 py-3 border-t border-border flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
                      <span className="font-mono tabular-nums">
                        Showing {safePageIndex * PAGE_SIZE + 1}–
                        {Math.min((safePageIndex + 1) * PAGE_SIZE, filteredAndSorted.length)} of{' '}
                        {filteredAndSorted.length}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={safePageIndex === 0}
                          onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                        >
                          <ChevronLeft className="h-3 w-3" aria-hidden="true" />
                          Prev
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={safePageIndex >= totalPages - 1}
                          onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                        >
                          Next
                          <ChevronRight className="h-3 w-3" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* TAB: Template Gallery */}
          {tab === 'templates' && (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {SITE_TEMPLATES.map((tpl) => {
                const palette = getPaletteById(tpl.recommendedPaletteId);
                return (
                  <article
                    key={tpl.id}
                    className="rounded-md border border-border bg-background overflow-hidden flex flex-col hover:border-foreground/40 transition-colors"
                  >
                    <div
                      className="h-24 p-4 flex flex-col justify-between border-b border-border"
                      style={{ backgroundColor: palette.tokens.surface }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="h-1.5 w-10 rounded-sm"
                          style={{ backgroundColor: palette.tokens.navy }}
                        />
                        <span
                          className="h-2.5 w-7 rounded-sm"
                          style={{ backgroundColor: palette.tokens.primary }}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2 items-end">
                        <div className="col-span-2 flex flex-col gap-1.5">
                          <span
                            className="h-2 w-full rounded-sm"
                            style={{ backgroundColor: palette.tokens.onSurface }}
                          />
                          <span
                            className="h-1.5 w-2/3 rounded-sm"
                            style={{ backgroundColor: palette.tokens.outline }}
                          />
                        </div>
                        <span
                          className="h-7 rounded-sm"
                          style={{ backgroundColor: palette.tokens.navy }}
                        />
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="font-semibold text-[13px] tracking-[-0.01em] text-foreground">
                            {tpl.name}
                          </h2>
                          <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                            {tpl.starterSections.length} sec
                          </span>
                        </div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          {tpl.category}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed pt-0.5">
                          {tpl.description}
                        </p>
                      </div>

                      <div className="flex flex-col gap-3 pt-3 border-t border-border">
                        <div className="flex flex-wrap gap-1">
                          {tpl.sectionPreview.map((sec) => (
                            <Badge key={sec} variant="secondary" className="font-normal">
                              {sec}
                            </Badge>
                          ))}
                        </div>
                        <Button
                          size="xs"
                          className="w-full"
                          onClick={() => {
                            setSelectedTemplateId(tpl.id);
                            setSelectedPaletteId(tpl.recommendedPaletteId);
                            setAllowedPermissions([...tpl.defaultPermissions]);
                            setTab('create');
                          }}
                        >
                          Use template
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* TAB: Provision Website */}
          {tab === 'create' && (
            <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-4 border border-border rounded-md bg-muted/40 p-5 flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                    Selected Blueprint
                  </span>
                  <h2 className="text-sm font-semibold text-foreground">{activeTemplate.name}</h2>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {activeTemplate.description}
                  </p>
                  <Button
                    variant="outline"
                    size="xs"
                    className="mt-2 self-start"
                    onClick={() => setTab('templates')}
                  >
                    Change template
                  </Button>
                </div>

                <div className="border-t border-border pt-4 flex flex-col gap-2.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                    Color Palette
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {PALETTE_PRESETS.map((pal) => {
                      const active = selectedPaletteId === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() => setSelectedPaletteId(pal.id)}
                          className={`flex items-center justify-between gap-2 rounded border px-3 py-2 text-xs transition-colors ${
                            active
                              ? 'border-foreground bg-background font-medium text-foreground'
                              : 'border-border bg-transparent text-muted-foreground hover:text-foreground hover:bg-background/60'
                          }`}
                        >
                          <span>{pal.name}</span>
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="h-3 w-3 rounded-sm border border-black/10"
                              style={{ backgroundColor: pal.tokens.primary }}
                            />
                            <span
                              className="h-3 w-3 rounded-sm border border-black/10"
                              style={{ backgroundColor: pal.tokens.navy }}
                            />
                            <span
                              className="h-3 w-3 rounded-sm border border-black/10"
                              style={{ backgroundColor: pal.tokens.accent }}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="xl:col-span-8 border border-border rounded-md bg-background p-5 sm:p-6">
                <div className="pb-4 mb-5 border-b border-border">
                  <h2 className="text-sm font-semibold text-foreground">
                    Tenant details &amp; initial access
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Validated with <code className="font-mono">@autoweb/form-engine</code>. Permissions selected below become this client&apos;s hard ceiling.
                  </p>
                </div>

                <DynamicForm
                  schema={createSiteFormSchema}
                  fieldMeta={createSiteFieldMeta}
                  submitting={creating}
                  submitLabel="Provision website"
                  submitVariant="default"
                  onCancel={() => setTab('sites')}
                  className="flex flex-col gap-5"
                  extraContent={
                    <div className="pt-4 border-t border-border">
                      <PermissionMatrix
                        title="Allowed modules / permission ceiling"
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
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Command Palette (Ctrl/⌘ + K) */}
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} items={commandItems} />

      {/* Entitlements Drawer */}
      <Dialog open={Boolean(drawerSite)} onOpenChange={(open) => !open && setDrawerSite(null)}>
        <SheetContent>
          {drawerSite && (
            <>
              <div className="p-5 border-b border-border flex flex-col gap-1 pr-10">
                <DialogTitle className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-foreground" aria-hidden="true" />
                  <span>{drawerSite.brand.shortName}</span>
                </DialogTitle>
                <DialogDescription className="font-mono text-[11px]">
                  /sites/{drawerSite.slug}
                  {drawerSite.domains[0] ? ` · ${drawerSite.domains[0]}` : ''}
                </DialogDescription>
              </div>

              <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
                <div className="rounded border border-[#FDE68A] bg-status-warning-bg p-3 flex items-start gap-2.5 text-xs text-status-warning-text">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    Disabling a permission clamps every user inside this tenant&apos;s Studio immediately, including tenant owners.
                  </p>
                </div>

                <PermissionMatrix
                  title="Module entitlements"
                  selected={entitlementDraft}
                  onChange={setEntitlementDraft}
                  variant="switch"
                  columns={1}
                />
              </div>

              <div className="p-4 border-t border-border flex items-center justify-end gap-2">
                <Button variant="outline" size="xs" onClick={() => setDrawerSite(null)}>
                  Cancel
                </Button>
                <Button
                  size="xs"
                  disabled={savingEntitlements || entitlementDraft.length === 0}
                  onClick={saveEntitlements}
                >
                  {savingEntitlements ? 'Saving...' : 'Save changes'}
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Dialog>

      {/* Lifecycle Confirmation Dialog */}
      <Dialog
        open={Boolean(pendingTransition)}
        onOpenChange={(open) => !open && setPendingTransition(null)}
      >
        <DialogContent className="max-w-md">
          {pendingTransition && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {pendingTransition.label}: {pendingTransition.site.brand.shortName}?
                </DialogTitle>
                <DialogDescription className="mt-1.5">
                  {pendingTransition.targetState === 'suspended'
                    ? 'Visitors will see a temporary unavailable notice instead of the live website. Recorded in the audit log via site-lifecycle workflow.'
                    : 'The website will become publicly reachable again immediately and recorded in the audit log.'}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="pt-3 border-t border-border">
                <Button variant="outline" size="xs" onClick={() => setPendingTransition(null)}>
                  Cancel
                </Button>
                <Button
                  variant={pendingTransition.targetState === 'suspended' ? 'destructive' : 'default'}
                  size="xs"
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

      <FloatingToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
