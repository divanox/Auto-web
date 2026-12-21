'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Layers,
  Monitor,
  Plus,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import { z } from 'zod';
import type {
  ContentStatus,
  PageRecord,
  PageSectionRecord,
  Permission,
  SiteRecord,
  SurfaceVariant,
} from '@autoweb/core';
import { DynamicForm } from '@autoweb/form-engine';
import { corporateB2bTheme } from '@autoweb/theme-corporate-b2b';
import { tokensToCssVariables } from '@autoweb/theme-sdk';
import { PAGE_WORKFLOW, getAvailableTransitions } from '@autoweb/workflow';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { PreviewFrame } from '@/components/PreviewFrame';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export interface PageWithSections extends PageRecord {
  sections: PageSectionRecord[];
}

type ViewportMode = 'desktop' | 'tablet' | 'mobile';

const newPageSchema = z.object({
  title: z.string().trim().min(2, 'Page title is required.'),
  slug: z
    .string()
    .trim()
    .min(1, 'Page slug is required.')
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers, and hyphens only.'),
});

function statusBadgeVariant(status: ContentStatus) {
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

function statusLabel(status: ContentStatus): string {
  switch (status) {
    case 'in_review':
      return 'In Review';
    case 'approved':
      return 'Approved';
    case 'published':
      return 'Published';
    default:
      return 'Draft';
  }
}

export function PagesAndSectionsBuilder({
  site,
  pages,
  permissions,
  onBack,
  onRefresh,
  flash,
}: {
  site: SiteRecord;
  pages: PageWithSections[];
  permissions: Permission[];
  onBack: () => void;
  onRefresh: () => Promise<void>;
  flash: (kind: 'ok' | 'err', text: string) => void;
}) {
  const canWrite = permissions.includes('pages:write');
  const [activePageId, setActivePageId] = useState<string>(pages[0]?.id ?? '');
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    pages[0]?.sections[0]?.id ?? null
  );
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [newPageOpen, setNewPageOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [liveDraftById, setLiveDraftById] = useState<Record<string, Record<string, unknown>>>({});
  const canvasOuterRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [artboardHeight, setArtboardHeight] = useState(720);

  const targetWidth = viewport === 'mobile' ? 390 : viewport === 'tablet' ? 768 : 1280;
  const scale =
    availableWidth > 0 ? Math.min(1, Math.max(0.35, availableWidth / targetWidth)) : 1;

  useEffect(() => {
    const outer = canvasOuterRef.current;
    if (!outer) return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (width > 0) setAvailableWidth(width);
    });
    ro.observe(outer);
    return () => ro.disconnect();
  }, []);

  const activePage = useMemo(
    () => pages.find((p) => p.id === activePageId) ?? pages[0] ?? null,
    [pages, activePageId]
  );

  useEffect(() => {
    if (!activePage) return;
    if (activePageId !== activePage.id) {
      setActivePageId(activePage.id);
    }
    if (
      !selectedSectionId ||
      !activePage.sections.some((s) => s.id === selectedSectionId)
    ) {
      setSelectedSectionId(activePage.sections[0]?.id ?? null);
    }
  }, [activePage, activePageId, selectedSectionId]);

  const selectedSection = useMemo(
    () => activePage?.sections.find((s) => s.id === selectedSectionId) ?? null,
    [activePage, selectedSectionId]
  );

  const selectedDef = useMemo(
    () =>
      selectedSection
        ? corporateB2bTheme.sections.find((d) => d.slug === selectedSection.templateSlug) ?? null
        : null,
    [selectedSection]
  );

  async function callPagesApi(
    payload: Record<string, unknown>,
    okMessage: string
  ): Promise<Record<string, unknown> | null> {
    const res = await fetch(`/api/admin/sites/${site.id}/pages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      message?: string;
      [key: string]: unknown;
    };
    if (!res.ok || !json.ok) {
      flash('err', json.message || 'Action failed.');
      return null;
    }
    flash('ok', okMessage);
    await onRefresh();
    return json;
  }

  async function handleReorder(sectionId: string, direction: -1 | 1) {
    if (!activePage) return;
    const ids = activePage.sections.map((s) => s.id);
    const idx = ids.indexOf(sectionId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ids.length) return;
    const nextIds = [...ids];
    const [moved] = nextIds.splice(idx, 1);
    nextIds.splice(targetIdx, 0, moved);
    await callPagesApi(
      { action: 'reorder_sections', pageId: activePage.id, orderedSectionIds: nextIds },
      'Section order updated.'
    );
  }

  const cssVars = useMemo(() => tokensToCssVariables(site.theme) as CSSProperties, [site.theme]);

  if (!activePage) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 gap-4">
        <Layers className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">No pages found for this website.</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onBack}>
            Back to Studio
          </Button>
          {canWrite && (
            <Button variant="brand" size="sm" onClick={() => setNewPageOpen(true)}>
              Create First Page
            </Button>
          )}
        </div>
        <Dialog open={newPageOpen} onOpenChange={setNewPageOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Page</DialogTitle>
              <DialogDescription>Add a new page to {site.brand.shortName}.</DialogDescription>
            </DialogHeader>
            <DynamicForm
              schema={newPageSchema}
              columns={1}
              submitLabel="Create Page"
              className="flex flex-col gap-4"
              onSubmit={async (values) => {
                const json = await callPagesApi(
                  { action: 'create_page', title: values.title, slug: values.slug },
                  `Created page "${values.title}".`
                );
                if (json?.page && typeof json.page === 'object' && 'id' in json.page) {
                  setActivePageId(String((json.page as { id: string }).id));
                  setNewPageOpen(false);
                }
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  const availableTransitions = getAvailableTransitions(
    PAGE_WORKFLOW,
    activePage.status,
    permissions
  );

  return (
    <div className="fixed inset-0 h-dvh w-full flex flex-col bg-background overflow-hidden">
      {/* Top Studio Builder Toolbar (h-14) */}
      <header className="h-14 shrink-0 bg-card border-b border-border px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            aria-label="Back to Site Overview"
            title="Back to Site Overview"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <span className="text-xs font-semibold text-foreground hidden md:inline truncate">
            {site.brand.shortName}
          </span>
          <span className="text-muted-foreground hidden md:inline">/</span>

          <div className="w-40">
            <Select
              value={activePage.id}
              onValueChange={(id) => {
                setActivePageId(id);
                setIsDirty(false);
              }}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pages.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.title} {p.isHomePage ? '(Home)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {canWrite && (
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setNewPageOpen(true)}
              title="New Page"
              aria-label="Create new page"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}

          <Badge variant={statusBadgeVariant(activePage.status)}>
            {statusLabel(activePage.status)}
          </Badge>

          <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isDirty ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            {isDirty ? 'Unsaved edits' : 'Saved'}
          </span>
        </div>

        {/* Viewport Switcher */}
        <Tabs
          value={viewport}
          onValueChange={(v) => setViewport(v as ViewportMode)}
          className="hidden sm:block"
        >
          <TabsList className="h-8">
            <TabsTrigger value="desktop" aria-label="Desktop preview" className="px-2">
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            </TabsTrigger>
            <TabsTrigger value="tablet" aria-label="Tablet preview" className="px-2">
              <Tablet className="h-3.5 w-3.5" aria-hidden="true" />
            </TabsTrigger>
            <TabsTrigger value="mobile" aria-label="Mobile preview" className="px-2">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Right Actions: Preview + Workflow Transitions */}
        <div className="flex items-center gap-2 shrink-0">
          {selectedSection && selectedDef && canWrite && (
            <Button
              variant="outline"
              size="xs"
              type="submit"
              form="builder-inspector-form"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Draft'}
            </Button>
          )}
          <Button variant="outline" size="xs" asChild>
            <a href={`/preview/${site.slug}`} target="_blank" rel="noreferrer">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Preview</span>
            </a>
          </Button>
          {availableTransitions.slice(0, 2).map((rule) => (
            <Button
              key={rule.to}
              variant={rule.to === 'published' ? 'brand' : 'default'}
              size="xs"
              onClick={() =>
                void callPagesApi(
                  {
                    action: 'transition_page',
                    pageId: activePage.id,
                    targetState: rule.to,
                  },
                  `Page moved to ${statusLabel(rule.to)}.`
                )
              }
            >
              {rule.label}
            </Button>
          ))}
        </div>
      </header>

      {/* 3-Pane Studio Workspace */}
      <div className="flex-1 min-h-0 flex">
        {/* LEFT PANE: Ordered Section Tree */}
        <aside className="w-64 shrink-0 bg-card border-r border-border flex flex-col min-h-0">
          <div className="p-3 border-b border-border flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Sections ({activePage.sections.length})
            </span>
            {canWrite && (
              <Button variant="outline" size="xs" onClick={() => setPickerOpen(true)}>
                <Plus className="h-3 w-3" aria-hidden="true" />
                Add
              </Button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
            {activePage.sections.length === 0 && (
              <div className="p-4 text-center text-xs text-muted-foreground">
                No sections yet. Click &ldquo;Add&rdquo; to insert one.
              </div>
            )}
            {activePage.sections.map((sec, index) => {
              const def = corporateB2bTheme.sections.find((d) => d.slug === sec.templateSlug);
              const active = sec.id === selectedSectionId;
              const surface = sec.config.surface ?? def?.defaultSurface ?? 'light';

              return (
                <div
                  key={sec.id}
                  onClick={() => {
                    setSelectedSectionId(sec.id);
                    setIsDirty(false);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedSectionId(sec.id);
                      setIsDirty(false);
                    }
                  }}
                  className={`group rounded border px-2.5 py-2 cursor-pointer transition-colors flex flex-col gap-1.5 ${
                    active
                      ? 'border-foreground bg-muted'
                      : 'border-transparent hover:bg-muted/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="text-xs font-medium text-foreground truncate">
                        {def?.label ?? sec.templateSlug}
                      </span>
                    </div>
                    {!sec.isVisible && (
                      <EyeOff className="h-3 w-3 text-muted-foreground shrink-0" aria-hidden="true" />
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <Badge
                      variant={surface === 'dark' ? 'default' : 'secondary'}
                      className="text-[9px] px-1.5 py-0 uppercase font-mono"
                    >
                      {surface}
                    </Badge>
                    {canWrite && (
                      <div
                        className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="h-5 w-5"
                          disabled={index === 0}
                          aria-label="Move section up"
                          onClick={() => void handleReorder(sec.id, -1)}
                        >
                          <ArrowUp className="h-3 w-3" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="h-5 w-5"
                          disabled={index === activePage.sections.length - 1}
                          aria-label="Move section down"
                          onClick={() => void handleReorder(sec.id, 1)}
                        >
                          <ArrowDown className="h-3 w-3" aria-hidden="true" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 border-t border-border bg-muted/40 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Workflow State</span>
              <Badge variant={statusBadgeVariant(activePage.status)}>
                {statusLabel(activePage.status)}
              </Badge>
            </div>
            <div className="text-[10px] font-mono text-muted-foreground truncate">
              {activePage.updatedBy ? `Updated by ${activePage.updatedBy}` : 'Ready for edits'}
            </div>
          </div>
        </aside>

        {/* CENTER PANE: Live Interactive Isolated Viewport Preview */}
        <main className="flex-1 min-w-0 bg-muted overflow-y-auto p-5">
          <div ref={canvasOuterRef} className="w-full flex justify-center">
            <div
              style={{
                width: `${Math.round(targetWidth * scale)}px`,
                height: `${Math.round((artboardHeight + 36) * scale)}px`,
              }}
              className="relative shrink-0"
            >
              <div
                style={{
                  width: `${targetWidth}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }}
                className="bg-white rounded-md border border-border overflow-hidden"
              >
                <div className="h-9 bg-slate-100 border-b border-border px-4 flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                  <span>{site.domains[0] || `/sites/${site.slug}`}</span>
                  <span>
                    {viewport.toUpperCase()} ({targetWidth}PX · {Math.round(scale * 100)}%)
                  </span>
                </div>

                {activePage.sections.length === 0 ? (
                  <EmptyState
                    illustration="layers"
                    title="This page has no sections yet"
                    description="Add a schema-validated section from the theme pack to start composing this page."
                    action={
                      canWrite ? (
                        <Button size="xs" onClick={() => setPickerOpen(true)}>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add first section
                        </Button>
                      ) : undefined
                    }
                  />
                ) : (
                  <PreviewFrame
                    title={`${site.brand.shortName} ${viewport} preview`}
                    width={targetWidth}
                    cssVars={cssVars}
                    onHeightChange={setArtboardHeight}
                  >
                    <div>
                      {activePage.sections.map((sec) => {
                        const def = corporateB2bTheme.sections.find(
                          (d) => d.slug === sec.templateSlug
                        );
                        if (!def) return null;
                        const Renderer = def.Renderer;
                        const isSelected = sec.id === selectedSectionId;
                        const content = liveDraftById[sec.id] ?? sec.draftContent;

                        return (
                          <div
                            key={sec.id}
                            onClick={() => {
                              setSelectedSectionId(sec.id);
                              setIsDirty(false);
                            }}
                            className={`relative cursor-pointer transition-all ${
                              !sec.isVisible ? 'opacity-40' : ''
                            } ${
                              isSelected
                                ? 'ring-2 ring-inset ring-foreground z-10'
                                : 'hover:ring-1 hover:ring-inset hover:ring-foreground/30'
                            }`}
                          >
                            {isSelected && (
                              <div className="absolute top-2 left-2 z-20 rounded bg-foreground px-2 py-0.5 font-mono text-[10px] text-background">
                                {def.label}
                              </div>
                            )}
                            <div className="pointer-events-none">
                              <Renderer
                                content={content}
                                ctx={{
                                  siteId: site.id,
                                  siteSlug: site.slug,
                                  brand: site.brand,
                                  navigation: site.navigation,
                                  tokens: site.theme,
                                  surface: sec.config.surface ?? def.defaultSurface,
                                  layout: sec.config.layout,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </PreviewFrame>
                )}
              </div>
            </div>
          </div>
        </main>

        {/* RIGHT PANE: Section Inspector (Zod-Form) */}
        <aside className="w-80 xl:w-96 shrink-0 bg-card border-l border-border flex flex-col min-h-0">
          {selectedSection && selectedDef ? (
            <>
              <div className="p-3.5 border-b border-border flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground truncate">
                    {selectedDef.label}
                  </div>
                  <div className="font-mono text-[10px] text-muted-foreground">
                    v{selectedSection.version} · {selectedSection.templateSlug}
                  </div>
                </div>
                {canWrite && (
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Duplicate section"
                      aria-label="Duplicate section"
                      onClick={() =>
                        void callPagesApi(
                          { action: 'duplicate_section', sectionId: selectedSection.id },
                          'Section duplicated.'
                        )
                      }
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title={selectedSection.isVisible ? 'Hide section' : 'Show section'}
                      aria-label={selectedSection.isVisible ? 'Hide section' : 'Show section'}
                      onClick={() =>
                        void callPagesApi(
                          {
                            action: 'update_section',
                            sectionId: selectedSection.id,
                            templateSlug: selectedSection.templateSlug,
                            themeId: site.themeId,
                            isVisible: !selectedSection.isVisible,
                          },
                          selectedSection.isVisible ? 'Section hidden.' : 'Section visible.'
                        )
                      }
                    >
                      {selectedSection.isVisible ? (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Delete section"
                      aria-label="Delete section"
                      className="text-destructive hover:bg-status-suspended-bg"
                      onClick={() => {
                        void callPagesApi(
                          { action: 'delete_section', sectionId: selectedSection.id },
                          'Section removed.'
                        );
                        setSelectedSectionId(null);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                {/* Surface Variant Toggle */}
                {canWrite && (
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
                    <span className="text-xs font-medium text-foreground">Surface Tone</span>
                    <Tabs
                      value={selectedSection.config.surface ?? selectedDef.defaultSurface}
                      onValueChange={(nextSurface) => {
                        void callPagesApi(
                          {
                            action: 'update_section',
                            sectionId: selectedSection.id,
                            templateSlug: selectedSection.templateSlug,
                            themeId: site.themeId,
                            surface: nextSurface as SurfaceVariant,
                          },
                          `Surface switched to ${nextSurface}.`
                        );
                      }}
                    >
                      <TabsList className="h-7">
                        <TabsTrigger value="light" className="text-[11px] px-2.5">
                          Light
                        </TabsTrigger>
                        <TabsTrigger value="dark" className="text-[11px] px-2.5">
                          Dark
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>
                )}

                {selectedSection.templateSlug === 'hero' && (
                  <div className="rounded border border-border bg-muted/50 px-3 py-2 text-[11px] text-muted-foreground leading-relaxed">
                    Brand tagline is managed centrally in{' '}
                    <button
                      type="button"
                      onClick={onBack}
                      className="font-medium text-foreground underline underline-offset-2"
                    >
                      Brand, Nav &amp; SEO → Brand &amp; contacts
                    </button>
                    .
                  </div>
                )}

                <DynamicForm
                  key={selectedSection.id}
                  formId="builder-inspector-form"
                  schema={selectedDef.schema}
                  fieldMeta={selectedDef.fieldMeta}
                  initialValues={selectedSection.draftContent}
                  columns={1}
                  submitting={saving}
                  submitLabel="Save Draft Changes"
                  hideFooter={!canWrite}
                  className="flex flex-col gap-4"
                  onValuesChange={(values) => {
                    setIsDirty(true);
                    setLiveDraftById((prev) => ({
                      ...prev,
                      [selectedSection.id]: values,
                    }));
                  }}
                  onSubmit={async (data) => {
                    setSaving(true);
                    try {
                      const ok = await callPagesApi(
                        {
                          action: 'update_section',
                          sectionId: selectedSection.id,
                          templateSlug: selectedSection.templateSlug,
                          themeId: site.themeId,
                          draftContent: data,
                        },
                        `Saved draft for "${selectedDef.label}".`
                      );
                      if (ok) {
                        setIsDirty(false);
                        setLiveDraftById((prev) => {
                          const copy = { ...prev };
                          delete copy[selectedSection.id];
                          return copy;
                        });
                      }
                    } finally {
                      setSaving(false);
                    }
                  }}
                />
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-muted-foreground">
              Select a section on the canvas or left panel to inspect and edit its fields.
            </div>
          )}
        </aside>
      </div>

      {/* Section Picker Modal (shadcn Dialog) */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Section</DialogTitle>
            <DialogDescription>
              Choose a schema-validated section from the {site.themeId} theme pack.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pt-2">
            {corporateB2bTheme.sections.map((def) => (
              <button
                key={def.slug}
                type="button"
                onClick={async () => {
                  const json = await callPagesApi(
                    {
                      action: 'add_section',
                      pageId: activePage.id,
                      templateSlug: def.slug,
                      themeId: site.themeId,
                    },
                    `Added "${def.label}".`
                  );
                  if (json?.section && typeof json.section === 'object' && 'id' in json.section) {
                    setSelectedSectionId(String((json.section as { id: string }).id));
                  }
                  setPickerOpen(false);
                }}
                className="rounded-md border border-border bg-card p-3.5 text-left hover:border-client-brand hover:bg-client-brand-soft/40 transition-colors flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">{def.label}</span>
                  <Badge variant="outline" className="font-mono text-[9px] uppercase">
                    {def.category}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {def.description}
                </p>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* New Page Modal (shadcn Dialog + Zod-Form) */}
      <Dialog open={newPageOpen} onOpenChange={setNewPageOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Page</DialogTitle>
            <DialogDescription>
              Pages start in Draft state and follow the publishing workflow.
            </DialogDescription>
          </DialogHeader>
          <DynamicForm
            schema={newPageSchema}
            columns={1}
            submitLabel="Create Page"
            onCancel={() => setNewPageOpen(false)}
            className="flex flex-col gap-4"
            onSubmit={async (values) => {
              const json = await callPagesApi(
                { action: 'create_page', title: values.title, slug: values.slug },
                `Created page "${values.title}".`
              );
              if (json?.page && typeof json.page === 'object' && 'id' in json.page) {
                setActivePageId(String((json.page as { id: string }).id));
                setNewPageOpen(false);
              }
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
