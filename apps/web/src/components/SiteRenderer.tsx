import type { CSSProperties } from 'react';
import {
  sanitizeSafeUrl,
  type PageSectionRecord,
  type SiteRecord,
} from '@autoweb/core';
import { tokensToCssVariables } from '@autoweb/theme-sdk';
import { getThemePack } from '@/lib/themeRegistry';

interface SiteRendererProps {
  site: SiteRecord;
  sections: PageSectionRecord[];
  mode: 'published' | 'draft';
}

function getBrandInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function SiteRenderer({ site, sections, mode }: SiteRendererProps) {
  const theme = getThemePack(site.themeId);
  const cssVars = tokensToCssVariables(site.theme) as CSSProperties;
  const visible = sections.filter((s) => (mode === 'draft' ? true : s.isVisible));

  return (
    <div style={cssVars} className="min-h-screen flex flex-col bg-[var(--aw-surface)] text-[var(--aw-on-surface)]">
      {mode === 'draft' && (
        <div className="bg-[var(--aw-accent)] text-white px-6 py-2 text-center text-xs font-semibold">
          DRAFT PREVIEW — Viewing unpublished edits for {site.brand.shortName}. Live visitors see published content only.
        </div>
      )}

      {/* World 3 — 100% White-Label Public Header */}
      <header className="sticky top-0 z-40 bg-[var(--aw-surface)]/95 backdrop-blur border-b border-[var(--aw-outline)]">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <a href="#home" className="inline-flex items-center gap-3">
            {site.brand.logoIconUrl ? (
              <img
                src={sanitizeSafeUrl(site.brand.logoIconUrl)}
                alt={site.brand.shortName}
                className="h-9 w-auto object-contain"
              />
            ) : (
              <span className="h-8 w-8 rounded-md bg-[var(--aw-primary)] text-white text-xs font-semibold inline-flex items-center justify-center">
                {getBrandInitials(site.brand.shortName)}
              </span>
            )}
            <span className="text-sm font-semibold tracking-tight text-[var(--aw-on-surface)]">
              {site.brand.shortName}
            </span>
          </a>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
            {site.navigation.primaryLinks.map((link) => (
              <a
                key={link.label}
                href={sanitizeSafeUrl(link.href)}
                className="text-sm font-medium text-[var(--aw-on-surface-muted)] hover:text-[var(--aw-on-surface)] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <a
              href={sanitizeSafeUrl(site.navigation.ctaHref)}
              className="hidden sm:inline-flex items-center justify-center rounded-md bg-[var(--aw-primary)] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[var(--aw-primary-container)] transition-colors"
            >
              {site.navigation.ctaLabel}
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {visible.map((section) => {
          const def = theme.sections.find((s) => s.slug === section.templateSlug);
          if (!def) {
            return (
              <div
                key={section.id}
                className="max-w-6xl mx-auto px-6 py-10 text-center text-sm text-slate-500 border-b border-dashed"
              >
                Unknown section template: <code>{section.templateSlug}</code>
              </div>
            );
          }
          const Renderer = def.Renderer;
          const content =
            mode === 'draft' ? section.draftContent : section.publishedContent;
          return (
            <div key={section.id} className={!section.isVisible ? 'opacity-50' : undefined}>
              <Renderer
                content={content}
                ctx={{
                  siteId: site.id,
                  siteSlug: site.slug,
                  brand: site.brand,
                  navigation: site.navigation,
                  tokens: site.theme,
                  surface: section.config.surface ?? def.defaultSurface,
                  layout: section.config.layout,
                }}
              />
            </div>
          );
        })}
      </main>

      {/* World 3 — 100% White-Label Public Footer */}
      <footer className="bg-[var(--aw-navy)] text-[#DAE2FD]">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-700/70">
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className="inline-flex items-center gap-3">
                {site.brand.logoIconUrl ? (
                  <span className="h-9 w-9 rounded-md bg-white p-1 inline-flex items-center justify-center">
                    <img
                      src={sanitizeSafeUrl(site.brand.logoIconUrl)}
                      alt={site.brand.shortName}
                      className="h-full w-auto object-contain"
                    />
                  </span>
                ) : (
                  <span className="h-9 w-9 rounded-md bg-[var(--aw-primary)] text-white text-xs font-semibold inline-flex items-center justify-center">
                    {getBrandInitials(site.brand.shortName)}
                  </span>
                )}
                <div className="flex flex-col leading-tight">
                  <span className="text-sm font-semibold">{site.brand.shortName}</span>
                  <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[var(--aw-accent-soft)]">
                    {site.brand.tagline}
                  </span>
                </div>
              </div>
              <p className="text-sm text-[#C4C5D7] max-w-sm leading-relaxed">
                {site.brand.positioning}
              </p>
            </div>

            {site.navigation.footerGroups.map((group) => (
              <div key={group.title} className="lg:col-span-2 flex flex-col gap-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#DAE2FD]">
                  {group.title}
                </h3>
                <ul className="flex flex-col gap-2">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={sanitizeSafeUrl(link.href)}
                        className="text-sm text-[#C4C5D7] hover:text-white transition-colors"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="lg:col-span-2 flex flex-col gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#DAE2FD]">
                Contact
              </h3>
              <ul className="flex flex-col gap-2 text-sm text-[#C4C5D7]">
                {site.brand.contactChannels.map((ch) => (
                  <li key={ch.id} className="break-words">
                    {ch.href ? (
                      <a href={sanitizeSafeUrl(ch.href)} className="hover:text-white transition-colors">
                        {ch.value}
                      </a>
                    ) : (
                      ch.value
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#C4C5D7]">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <span>{site.brand.copyrightNotice}</span>
              {site.brand.registrationLabel && site.brand.registrationValue && (
                <span className="font-mono text-[11px] opacity-80">
                  {site.brand.registrationLabel}: {site.brand.registrationValue}
                </span>
              )}
            </div>
            {site.navigation.legalDocuments.length > 0 && (
              <div className="flex items-center gap-5 text-xs text-[#C4C5D7]">
                {site.navigation.legalDocuments.map((doc) => (
                  <span key={doc.id}>{doc.title}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
