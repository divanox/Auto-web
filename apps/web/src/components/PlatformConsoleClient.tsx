'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Crown,
  ExternalLink,
  Globe,
  LayoutGrid,
  LogOut,
  Plus,
  Settings2,
} from 'lucide-react';
import {
  PERMISSIONS,
  SYSTEM_ROLE_KEYS,
  type Permission,
  type SiteRecord,
} from '@autoweb/core';
import { PermissionMatrix } from '@/components/PermissionMatrix';
import { PALETTE_PRESETS, SITE_TEMPLATES, getPaletteById } from '@/lib/templates';

type PlatformTab = 'sites' | 'templates' | 'create';

interface PlatformSiteRow {
  site: SiteRecord;
  memberCount: number;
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
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
  const [entitlementDraft, setEntitlementDraft] = useState<Permission[]>([]);

  const [newTenant, setNewTenant] = useState<{
    brandName: string;
    slug: string;
    domain: string;
    tagline: string;
    templateId: string;
    paletteId: string;
    ownerName: string;
    ownerEmail: string;
    ownerPassword: string;
    allowedPermissions: Permission[];
  }>({
    brandName: '',
    slug: '',
    domain: '',
    tagline: '',
    templateId: SITE_TEMPLATES[0].id,
    paletteId: SITE_TEMPLATES[0].recommendedPaletteId,
    ownerName: '',
    ownerEmail: '',
    ownerPassword: '',
    allowedPermissions: [...SITE_TEMPLATES[0].defaultPermissions],
  });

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

  const navItems: Array<{ id: PlatformTab; label: string; icon: typeof Globe }> = [
    { id: 'sites', label: 'Client Websites', icon: Globe },
    { id: 'templates', label: 'Template Gallery', icon: LayoutGrid },
    { id: 'create', label: 'Create Website', icon: Plus },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Platform-ONLY Sidebar (zero tenant tabs mixed in) */}
      <aside className="w-64 shrink-0 bg-[#0B1326] text-[#DAE2FD] flex flex-col border-r border-[#434655]">
        <div className="p-5 border-b border-[#434655] flex flex-col gap-1">
          <div className="inline-flex items-center gap-2 text-[#FBA31D]">
            <Crown className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-widest font-semibold">
              Auto-web Platform
            </span>
          </div>
          <span className="text-xs text-[#C4C5D7]">Super-Admin Console</span>
        </div>

        <nav className="flex-1 p-3 flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 rounded px-3 py-2 text-sm font-medium text-left transition-colors ${
                  active
                    ? 'bg-[#0037B0] text-white'
                    : 'text-[#C4C5D7] hover:bg-[#171F33] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#434655] flex flex-col gap-2 text-xs">
          <div className="truncate text-[#C4C5D7]">{userEmail}</div>
          <div className="font-mono uppercase text-[#B7C4FF]">Platform Super-Admin</div>
          <button
            type="button"
            onClick={logout}
            className="mt-1 inline-flex items-center gap-1.5 text-slate-300 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Platform Area */}
      <main className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold">
              {tab === 'sites' && 'Client Websites'}
              {tab === 'templates' && 'Template Gallery'}
              {tab === 'create' && 'Create New Website'}
            </h1>
            <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 font-mono text-[10px] uppercase text-amber-800">
              Platform Console
            </span>
          </div>

          <button
            type="button"
            onClick={() => setTab('create')}
            className="inline-flex items-center gap-1.5 rounded bg-[#0037B0] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Website
          </button>
        </header>

        {toast && (
          <div
            role="status"
            className={`mx-6 mt-4 rounded border px-4 py-2.5 text-sm ${
              toast.kind === 'ok'
                ? 'border-blue-300 bg-blue-50 text-blue-900'
                : 'border-red-300 bg-red-50 text-red-800'
            }`}
          >
            {toast.text}
          </div>
        )}

        <div className="p-6 max-w-6xl w-full flex flex-col gap-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Client Websites', value: rows.length },
              {
                label: 'Active',
                value: rows.filter((r) => r.site.status !== 'suspended').length,
              },
              { label: 'Templates', value: SITE_TEMPLATES.length },
              { label: 'RBAC Roles', value: SYSTEM_ROLE_KEYS.length },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col gap-1"
              >
                <span className="text-xs font-medium text-slate-500 uppercase">
                  {stat.label}
                </span>
                <span className="text-2xl font-bold text-slate-900">{stat.value}</span>
              </div>
            ))}
          </div>

          {/* Tab: Client Websites */}
          {tab === 'sites' && (
            <div className="rounded-lg border border-slate-200 bg-white p-6 flex flex-col gap-4">
              <div>
                <h2 className="text-base font-semibold">Provisioned Tenant Sites</h2>
                <p className="text-sm text-slate-500">
                  Manage which modules each client is allowed to access, suspend/reactivate, or open a site&apos;s dedicated Tenant Studio.
                </p>
              </div>

              {rows.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center flex flex-col items-center gap-3">
                  <p className="text-sm text-slate-600">No client websites yet.</p>
                  <button
                    type="button"
                    onClick={() => setTab('templates')}
                    className="rounded bg-[#0037B0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    Browse Templates
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {rows.map(({ site, memberCount }) => {
                    const isSuspended = site.status === 'suspended';
                    const allowedCount =
                      site.allowedPermissions?.length ?? PERMISSIONS.length;
                    const editingThis = editingSiteId === site.id;

                    return (
                      <div
                        key={site.id}
                        className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-sm text-slate-900">
                                {site.brand.shortName}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                                  isSuspended
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {isSuspended ? 'suspended' : 'active'}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500">
                                {allowedCount}/{PERMISSIONS.length} perms · {memberCount}{' '}
                                {memberCount === 1 ? 'member' : 'members'}
                              </span>
                            </div>
                            <p className="font-mono text-xs text-slate-500 mt-0.5 truncate">
                              /sites/{site.slug} · domains:{' '}
                              {site.domains.join(', ') || 'none'}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/admin/sites/${site.slug}`}
                              className="inline-flex items-center gap-1.5 rounded bg-[#0037B0] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                            >
                              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Open Site Studio
                            </Link>
                            <a
                              href={`/sites/${site.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              Live
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingThis) {
                                  setEditingSiteId(null);
                                } else {
                                  setEditingSiteId(site.id);
                                  setEntitlementDraft(
                                    site.allowedPermissions ?? [...PERMISSIONS]
                                  );
                                }
                              }}
                              className="rounded border border-blue-300 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-100"
                            >
                              {editingThis ? 'Close' : 'Permissions'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const nextStatus = isSuspended ? 'active' : 'suspended';
                                const res = await fetch(`/api/platform/sites/${site.id}`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: nextStatus }),
                                });
                                if (res.ok) {
                                  flash('ok', `${site.brand.shortName} set to ${nextStatus}.`);
                                  await reload();
                                } else {
                                  flash('err', 'Failed to update status.');
                                }
                              }}
                              className={`rounded px-2.5 py-1.5 text-xs font-medium ${
                                isSuspended
                                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                  : 'border border-red-300 bg-white text-red-700 hover:bg-red-50'
                              }`}
                            >
                              {isSuspended ? 'Reactivate' : 'Suspend'}
                            </button>
                          </div>
                        </div>

                        {editingThis && (
                          <div className="pt-3 border-t border-slate-200 flex flex-col gap-4">
                            <PermissionMatrix
                              title={`Allowed Modules for ${site.brand.shortName}`}
                              selected={entitlementDraft}
                              onChange={setEntitlementDraft}
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingSiteId(null)}
                                className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch(`/api/platform/sites/${site.id}`, {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                      allowedPermissions: entitlementDraft,
                                    }),
                                  });
                                  if (res.ok) {
                                    flash('ok', `Updated permissions for ${site.brand.shortName}.`);
                                    setEditingSiteId(null);
                                    await reload();
                                  } else {
                                    flash('err', 'Select at least one permission.');
                                  }
                                }}
                                className="rounded bg-[#0037B0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                              >
                                Save Ceiling
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab: Template Gallery */}
          {tab === 'templates' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {SITE_TEMPLATES.map((tpl) => {
                const palette = getPaletteById(tpl.recommendedPaletteId);
                return (
                  <div
                    key={tpl.id}
                    className="rounded-lg border border-slate-200 bg-white overflow-hidden flex flex-col hover:border-[#0037B0] transition-colors"
                  >
                    <div
                      className="h-32 p-3 flex flex-col justify-between border-b border-slate-200"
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
                          className="h-9 rounded"
                          style={{ backgroundColor: palette.tokens.navy }}
                        />
                      </div>
                      <div className="flex gap-1">
                        <span
                          className="h-1.5 w-6 rounded-full"
                          style={{ backgroundColor: palette.tokens.accent }}
                        />
                        <span
                          className="h-1.5 w-10 rounded-full"
                          style={{ backgroundColor: palette.tokens.outline }}
                        />
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="flex flex-col gap-1.5">
                        <h3 className="font-semibold text-sm text-slate-900">{tpl.name}</h3>
                        <span className="font-mono text-[10px] uppercase text-slate-500">
                          {tpl.category} · {tpl.starterSections.length} sections
                        </span>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {tpl.description}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                        <div className="flex flex-wrap gap-1">
                          {tpl.sectionPreview.map((sec) => (
                            <span
                              key={sec}
                              className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600"
                            >
                              {sec}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setNewTenant((prev) => ({
                              ...prev,
                              templateId: tpl.id,
                              paletteId: tpl.recommendedPaletteId,
                              allowedPermissions: [...tpl.defaultPermissions],
                            }));
                            setTab('create');
                          }}
                          className="w-full rounded bg-[#0037B0] py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                        >
                          Use This Template
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab: Create New Website */}
          {tab === 'create' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/platform/sites', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(newTenant),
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
                flash('ok', `Created "${json.site.brand.shortName}".`);
                setNewTenant({
                  brandName: '',
                  slug: '',
                  domain: '',
                  tagline: '',
                  templateId: SITE_TEMPLATES[0].id,
                  paletteId: SITE_TEMPLATES[0].recommendedPaletteId,
                  ownerName: '',
                  ownerEmail: '',
                  ownerPassword: '',
                  allowedPermissions: [...SITE_TEMPLATES[0].defaultPermissions],
                });
                await reload();
                setTab('sites');
              }}
              className="rounded-lg border border-slate-200 bg-white p-6 flex flex-col gap-5"
            >
              <div>
                <h2 className="text-lg font-semibold">Launch New Client Website</h2>
                <p className="text-sm text-slate-500">
                  Selected template:{' '}
                  <span className="font-semibold text-slate-900">
                    {SITE_TEMPLATES.find((t) => t.id === newTenant.templateId)?.name}
                  </span>{' '}
                  ·{' '}
                  <button
                    type="button"
                    onClick={() => setTab('templates')}
                    className="text-[#0037B0] underline"
                  >
                    Change template
                  </button>
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-slate-900">Color Palette</span>
                <div className="flex flex-wrap gap-2">
                  {PALETTE_PRESETS.map((pal) => {
                    const active = newTenant.paletteId === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => setNewTenant({ ...newTenant, paletteId: pal.id })}
                        className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium ${
                          active
                            ? 'border-[#0037B0] bg-blue-50 text-blue-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span className="inline-flex items-center -space-x-1">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white"
                            style={{ backgroundColor: pal.tokens.primary }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white"
                            style={{ backgroundColor: pal.tokens.navy }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white"
                            style={{ backgroundColor: pal.tokens.accent }}
                          />
                        </span>
                        <span>{pal.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Client Brand Name (e.g. Northwind Advisory)"
                  value={newTenant.brandName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewTenant((prev) => ({
                      ...prev,
                      brandName: val,
                      slug:
                        prev.slug ||
                        val
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-|-$/g, ''),
                    }));
                  }}
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="URL Slug (e.g. northwind-advisory)"
                  value={newTenant.slug}
                  onChange={(e) => setNewTenant({ ...newTenant, slug: e.target.value })}
                  className="rounded border border-slate-300 px-3 py-2 text-sm font-mono"
                />
                <input
                  placeholder="Custom Domain (optional, e.g. northwind.com)"
                  value={newTenant.domain}
                  onChange={(e) => setNewTenant({ ...newTenant, domain: e.target.value })}
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Tagline (optional)"
                  value={newTenant.tagline}
                  onChange={(e) => setNewTenant({ ...newTenant, tagline: e.target.value })}
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Client Owner Name (optional)"
                  value={newTenant.ownerName}
                  onChange={(e) => setNewTenant({ ...newTenant, ownerName: e.target.value })}
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  placeholder="Client Owner Email (optional)"
                  value={newTenant.ownerEmail}
                  onChange={(e) => setNewTenant({ ...newTenant, ownerEmail: e.target.value })}
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  placeholder="Client Owner Password (min 8 chars, optional)"
                  value={newTenant.ownerPassword}
                  onChange={(e) => setNewTenant({ ...newTenant, ownerPassword: e.target.value })}
                  className="rounded border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
                />
              </div>

              <PermissionMatrix
                title="Allowed Modules / Permission Ceiling for This Client"
                selected={newTenant.allowedPermissions}
                onChange={(allowedPermissions) =>
                  setNewTenant({ ...newTenant, allowedPermissions })
                }
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTab('sites')}
                  className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-[#0037B0] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Create Website
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
