'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Database,
  ExternalLink,
  Eye,
  FileText,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  Navigation,
  Palette,
  Plus,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  ROLE_DESCRIPTIONS,
  SYSTEM_ROLE_KEYS,
  type AuditLogRecord,
  type CollectionDefRecord,
  type CollectionItemRecord,
  type InquiryRecord,
  type MembershipRecord,
  type PageRecord,
  type PageSectionRecord,
  type Permission,
  type PublicUser,
  type SiteRecord,
  type SystemRoleKey,
} from '@autoweb/core';
import { DynamicForm, buildZodFromFieldSpecs } from '@autoweb/form-engine';
import { corporateB2bTheme } from '@autoweb/theme-corporate-b2b';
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
import { PermissionMatrix } from '@/components/PermissionMatrix';

type TabKey =
  | 'overview'
  | 'theme'
  | 'brand'
  | 'pages'
  | 'collections'
  | 'inquiries'
  | 'team'
  | 'audit';

interface PageWithSections extends PageRecord {
  sections: PageSectionRecord[];
}

interface CollectionWithItems extends CollectionDefRecord {
  items: CollectionItemRecord[];
}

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
  const [selectedSection, setSelectedSection] = useState<PageSectionRecord | null>(null);
  const [collections, setCollections] = useState<CollectionWithItems[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [members, setMembers] = useState<Array<MembershipRecord & { user: PublicUser }>>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  const [invite, setInvite] = useState<{
    email: string;
    name: string;
    password: string;
    roleKey: SystemRoleKey;
    customPermissions: Permission[];
  }>({ email: '', name: '', password: '', roleKey: 'editor', customPermissions: [] });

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

  async function pageAction(payload: Record<string, unknown>, okMessage: string) {
    const res = await fetch(`/api/admin/sites/${site.id}/pages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { ok?: boolean; message?: string };
    if (!res.ok || !json.ok) {
      flash('err', json.message || 'Action failed.');
      return;
    }
    flash('ok', okMessage);
    setSelectedSection(null);
    await refresh();
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  const navTabs: Array<{ id: TabKey; label: string; icon: typeof LayoutDashboard; show: boolean }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, show: true },
    { id: 'theme', label: 'Theme Studio', icon: Palette, show: can('site:theme') },
    { id: 'brand', label: 'Brand, Nav & SEO', icon: Navigation, show: can('site:settings') || can('site:navigation') },
    { id: 'pages', label: 'Pages & Sections', icon: FileText, show: can('pages:read') },
    { id: 'collections', label: 'Collections', icon: Database, show: can('collections:read') },
    { id: 'inquiries', label: 'Inquiries', icon: Inbox, show: can('inquiries:read') },
    { id: 'team', label: 'Team & RBAC', icon: Shield, show: can('users:manage') },
    { id: 'audit', label: 'Audit Log', icon: History, show: can('audit:read') },
  ];

  const homePage = pages[0];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Isolated Single-Tenant Sidebar */}
      <aside className="w-64 shrink-0 bg-[#0B1326] text-[#DAE2FD] flex flex-col border-r border-[#434655]">
        <div className="p-5 border-b border-[#434655] flex flex-col gap-2">
          {isPlatformAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#B7C4FF] hover:text-white"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              Back to Platform Console
            </Link>
          )}
          <div className="text-sm font-bold truncate text-white">{site.brand.shortName}</div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#C4C5D7]">
            Site Studio · Role: {roleKey}
          </span>
        </div>

        <nav className="flex-1 p-3 flex flex-col gap-1">
          {navTabs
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
                    setSelectedSection(null);
                  }}
                  className={`flex items-center gap-2.5 rounded px-3 py-2 text-sm font-medium text-left transition-colors ${
                    active
                      ? 'bg-[#0037B0] text-white'
                      : 'text-[#C4C5D7] hover:bg-[#171F33] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="p-4 border-t border-[#434655] flex flex-col gap-2 text-xs">
          <div className="truncate text-[#C4C5D7]">{userEmail}</div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-lg font-semibold truncate">{site.brand.legalName}</h1>
            <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 font-mono text-[11px] text-slate-600">
              {site.themeId}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`/preview/${site.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Draft Preview
            </a>
            <a
              href={`/sites/${site.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded bg-[#0037B0] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Live Site
            </a>
          </div>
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

        <div className="p-6 max-w-5xl w-full flex flex-col gap-6">
          {tab === 'overview' && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Pages', value: pages.length },
                  { label: 'Sections', value: homePage?.sections.length ?? 0 },
                  { label: 'Collections', value: collections.length },
                  { label: 'Inquiries', value: inquiries.length },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col gap-1"
                  >
                    <span className="text-xs font-medium text-slate-500 uppercase">
                      {stat.label}
                    </span>
                    <span className="text-2xl font-bold">{stat.value}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-6 flex flex-col gap-3">
                <h2 className="text-base font-semibold">Allowed Permissions</h2>
                <p className="text-sm text-slate-600">{ROLE_DESCRIPTIONS[roleKey]}</p>
                <div className="flex flex-wrap gap-2">
                  {permissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded bg-slate-100 border border-slate-200 px-2.5 py-1 font-mono text-xs text-slate-700"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'theme' && (
            <DynamicForm
              title="Theme Studio"
              description="Customize color tokens and radius preset using safe CSS variables."
              schema={themeTokensSchema}
              fieldMeta={themeTokensFieldMeta}
              initialValues={site.theme}
              submitLabel="Save Theme Tokens"
              onSubmit={(data) => patchSite('theme', data)}
            />
          )}

          {tab === 'brand' && (
            <div className="flex flex-col gap-6">
              {can('site:settings') && (
                <DynamicForm
                  title="Brand Identity & Contact Details"
                  schema={siteBrandSchema}
                  initialValues={site.brand}
                  submitLabel="Save Brand Details"
                  onSubmit={(data) => patchSite('brand', data)}
                />
              )}
              {can('site:navigation') && (
                <DynamicForm
                  title="Header Navigation & Footer Groups"
                  schema={siteNavigationSchema}
                  initialValues={site.navigation}
                  submitLabel="Save Navigation"
                  onSubmit={(data) => patchSite('navigation', data)}
                />
              )}
              {can('site:settings') && (
                <DynamicForm
                  title="Default SEO Metadata"
                  schema={siteSeoSchema}
                  initialValues={site.seo}
                  submitLabel="Save SEO Settings"
                  onSubmit={(data) => patchSite('seo', data)}
                />
              )}
            </div>
          )}

          {tab === 'pages' && homePage && (
            <div className="flex flex-col gap-6">
              <div className="rounded-lg border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold">{homePage.title} Page</h2>
                    <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 font-mono text-xs text-blue-800 uppercase">
                      {homePage.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Edits save as drafts first. Publishing pushes them to the live site.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {getAvailableTransitions(PAGE_WORKFLOW, homePage.status, permissions).map(
                    (rule) => (
                      <button
                        key={rule.to}
                        type="button"
                        onClick={() =>
                          pageAction(
                            {
                              action: 'transition_page',
                              pageId: homePage.id,
                              targetState: rule.to,
                            },
                            `Page moved to "${rule.to}".`
                          )
                        }
                        className="rounded bg-[#0037B0] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                      >
                        {rule.label}
                      </button>
                    )
                  )}
                </div>
              </div>

              {selectedSection ? (
                (() => {
                  const def = corporateB2bTheme.sections.find(
                    (s) => s.slug === selectedSection.templateSlug
                  );
                  if (!def) return null;
                  return (
                    <DynamicForm
                      title={`Edit Section: ${def.label}`}
                      schema={def.schema}
                      fieldMeta={def.fieldMeta}
                      initialValues={selectedSection.draftContent}
                      submitLabel="Save Draft"
                      onCancel={() => setSelectedSection(null)}
                      onSubmit={(draftContent) =>
                        pageAction(
                          {
                            action: 'update_section',
                            sectionId: selectedSection.id,
                            templateSlug: selectedSection.templateSlug,
                            themeId: site.themeId,
                            draftContent,
                          },
                          `Saved draft for "${def.label}".`
                        )
                      }
                    />
                  );
                })()
              ) : (
                <div className="flex flex-col gap-3">
                  {homePage.sections.map((sec) => {
                    const def = corporateB2bTheme.sections.find(
                      (s) => s.slug === sec.templateSlug
                    );
                    return (
                      <div
                        key={sec.id}
                        className="rounded-lg border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-400">
                              #{sec.order + 1}
                            </span>
                            <span className="font-semibold text-sm">
                              {def?.label ?? sec.templateSlug}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                              {sec.config.surface ?? 'light'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{def?.description}</p>
                        </div>
                        {can('pages:write') && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedSection(sec)}
                              className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium hover:border-blue-700"
                            >
                              Edit Content
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                pageAction(
                                  {
                                    action: 'update_section',
                                    sectionId: sec.id,
                                    templateSlug: sec.templateSlug,
                                    themeId: site.themeId,
                                    surface: sec.config.surface === 'dark' ? 'light' : 'dark',
                                  },
                                  'Toggled surface.'
                                )
                              }
                              className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                            >
                              Flip Surface
                            </button>
                            <button
                              type="button"
                              aria-label="Delete section"
                              onClick={() =>
                                pageAction(
                                  { action: 'delete_section', sectionId: sec.id },
                                  'Section removed.'
                                )
                              }
                              className="p-1.5 rounded text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {can('pages:write') && (
                    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-4 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-600 mr-2">
                        Add Section:
                      </span>
                      {corporateB2bTheme.sections.map((def) => (
                        <button
                          key={def.slug}
                          type="button"
                          onClick={() =>
                            pageAction(
                              {
                                action: 'add_section',
                                pageId: homePage.id,
                                templateSlug: def.slug,
                                themeId: site.themeId,
                              },
                              `Added "${def.label}".`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium hover:border-blue-700"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          {def.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'collections' && (
            <div className="flex flex-col gap-6">
              {collections.length === 0 && (
                <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No collections defined for this website yet.
                </div>
              )}
              {collections.map((col) => {
                const { schema, fieldMeta } = buildZodFromFieldSpecs(col.fields);
                return (
                  <div
                    key={col.id}
                    className="rounded-lg border border-slate-200 bg-white p-6 flex flex-col gap-5"
                  >
                    <div>
                      <h2 className="text-lg font-semibold">{col.name}</h2>
                      <p className="text-sm text-slate-500">{col.description}</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {col.items.map((item) => (
                        <div
                          key={item.id}
                          className="rounded border border-slate-200 bg-slate-50 p-3 flex items-start justify-between gap-2 text-xs"
                        >
                          <pre className="whitespace-pre-wrap font-mono text-slate-700 overflow-hidden">
                            {JSON.stringify(item.data, null, 2)}
                          </pre>
                          {can('collections:delete') && (
                            <button
                              type="button"
                              aria-label="Delete item"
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
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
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
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'inquiries' && (
            <div className="flex flex-col gap-3">
              {inquiries.length === 0 && (
                <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No inquiries received yet.
                </div>
              )}
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-sm">{inq.fullName}</span>{' '}
                      <span className="text-xs text-slate-500">
                        ({inq.companyName} · {inq.email})
                      </span>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs uppercase text-slate-700">
                      {inq.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{inq.projectDetails}</p>
                  <div className="flex flex-wrap gap-2">
                    {getAvailableTransitions(INQUIRY_WORKFLOW, inq.status, permissions).map(
                      (rule) => (
                        <button
                          key={rule.to}
                          type="button"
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
                          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium hover:border-blue-700"
                        >
                          {rule.label}
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'team' && (
            <div className="flex flex-col gap-6">
              <div className="rounded-lg border border-slate-200 bg-white p-6 flex flex-col gap-3">
                <h2 className="text-base font-semibold">Team Members</h2>
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between border-b border-slate-100 pb-2 text-sm"
                  >
                    <div>
                      <span className="font-medium">{m.user.name}</span>{' '}
                      <span className="text-slate-500">({m.user.email})</span>
                    </div>
                    <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-xs uppercase text-blue-800">
                      {m.roleKey}
                    </span>
                  </div>
                ))}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch(`/api/admin/sites/${site.id}/members`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(invite),
                  });
                  const json = (await res.json()) as { ok?: boolean; message?: string };
                  if (!res.ok || !json.ok) {
                    flash('err', json.message || 'Could not assign member.');
                    return;
                  }
                  flash('ok', `Assigned ${invite.roleKey} to ${invite.email}.`);
                  setInvite({
                    email: '',
                    name: '',
                    password: '',
                    roleKey: 'editor',
                    customPermissions: [],
                  });
                  await refresh();
                }}
                className="rounded-lg border border-slate-200 bg-white p-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                <h3 className="sm:col-span-2 text-base font-semibold">Add / Assign Member</h3>
                <input
                  required
                  placeholder="Full Name"
                  value={invite.name}
                  onChange={(e) => setInvite({ ...invite, name: e.target.value })}
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder="Email"
                  value={invite.email}
                  onChange={(e) => setInvite({ ...invite, email: e.target.value })}
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="password"
                  placeholder="Initial password (min 8 chars)"
                  value={invite.password}
                  onChange={(e) => setInvite({ ...invite, password: e.target.value })}
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={invite.roleKey}
                  onChange={(e) =>
                    setInvite({ ...invite, roleKey: e.target.value as SystemRoleKey })
                  }
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                >
                  {SYSTEM_ROLE_KEYS.map((role) => (
                    <option key={role} value={role}>
                      {role} — {ROLE_DESCRIPTIONS[role]}
                    </option>
                  ))}
                </select>
                <div className="sm:col-span-2">
                  <PermissionMatrix
                    title="Extra Custom Permissions (clamped to allowed ceiling)"
                    selected={invite.customPermissions}
                    ceiling={isPlatformAdmin ? undefined : site.allowedPermissions}
                    onChange={(customPermissions) =>
                      setInvite({ ...invite, customPermissions })
                    }
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    className="rounded bg-[#0037B0] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    Save Member Role
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'audit' && (
            <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
              {auditLogs.length === 0 && (
                <div className="p-6 text-sm text-slate-500">No audit events yet.</div>
              )}
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <span className="font-mono text-xs text-blue-700 mr-2">
                      {log.action}
                    </span>
                    <span>{log.summary}</span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono">
                    {log.actorEmail} · {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
