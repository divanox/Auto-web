import type { ComponentType } from 'react';
import { z } from 'zod';
import {
  sanitizeHexColor,
  type SiteBrand,
  type SiteNavigation,
  type SiteThemeTokens,
  type SurfaceVariant,
} from '@autoweb/core';
import type { FieldMetaMap } from '@autoweb/form-engine';

export interface SectionRenderContext {
  siteId: string;
  siteSlug: string;
  brand: SiteBrand;
  navigation: SiteNavigation;
  tokens: SiteThemeTokens;
  surface: SurfaceVariant;
  layout?: string;
}

export interface SectionDefinition<
  TSchema extends z.ZodObject<Record<string, z.ZodTypeAny>> = z.ZodObject<
    Record<string, z.ZodTypeAny>
  >,
> {
  slug: string;
  label: string;
  category: 'hero' | 'content' | 'services' | 'proof' | 'conversion';
  description: string;
  schema: TSchema;
  fieldMeta?: FieldMetaMap;
  defaultContent: z.infer<TSchema>;
  defaultSurface: SurfaceVariant;
  Renderer: ComponentType<{
    content: z.infer<TSchema>;
    ctx: SectionRenderContext;
  }>;
}

export interface ThemePack {
  id: string;
  name: string;
  description: string;
  defaultTokens: SiteThemeTokens;
  tokenSchema: z.ZodObject<Record<string, z.ZodTypeAny>>;
  tokenFieldMeta: FieldMetaMap;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sections: Array<SectionDefinition<any>>;
}

export function defineSection<
  TSchema extends z.ZodObject<Record<string, z.ZodTypeAny>>,
>(def: SectionDefinition<TSchema>): SectionDefinition<TSchema> {
  return def;
}

export function defineThemePack(pack: ThemePack): ThemePack {
  return pack;
}

export const themeTokensSchema = z.object({
  primary: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Valid hex color required'),
  primaryContainer: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  navy: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  navySurface: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  surface: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  surfaceLow: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  onSurface: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  onSurfaceMuted: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  outline: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  accent: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  accentDeep: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  accentSoft: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  radiusPreset: z.enum(['sharp', 'rounded', 'soft']),
});

export const themeTokensFieldMeta: FieldMetaMap = {
  primary: { label: 'Primary Brand Color', widget: 'color' },
  primaryContainer: { label: 'Primary Hover Color', widget: 'color' },
  navy: { label: 'Dark Surface Background', widget: 'color' },
  navySurface: { label: 'Dark Card Surface', widget: 'color' },
  surface: { label: 'Light Background', widget: 'color' },
  surfaceLow: { label: 'Light Alternate Section', widget: 'color' },
  onSurface: { label: 'Primary Text Color', widget: 'color' },
  onSurfaceMuted: { label: 'Muted Text Color', widget: 'color' },
  outline: { label: 'Border Color', widget: 'color' },
  accent: { label: 'Brand Accent Color', widget: 'color' },
  accentDeep: { label: 'Accessible Accent Text', widget: 'color' },
  accentSoft: { label: 'Soft Accent Highlight', widget: 'color' },
  radiusPreset: {
    label: 'Corner Radius Preset',
    widget: 'select',
    options: [
      { value: 'sharp', label: 'Sharp (4px)' },
      { value: 'rounded', label: 'Rounded (8px)' },
      { value: 'soft', label: 'Soft (14px)' },
    ],
  },
};

export function tokensToCssVariables(tokens: SiteThemeTokens): Record<string, string> {
  const radius =
    tokens.radiusPreset === 'sharp' ? '4px' : tokens.radiusPreset === 'soft' ? '14px' : '8px';

  return {
    '--aw-primary': sanitizeHexColor(tokens.primary, '#0037B0'),
    '--aw-primary-container': sanitizeHexColor(tokens.primaryContainer, '#1D4ED8'),
    '--aw-navy': sanitizeHexColor(tokens.navy, '#0B1326'),
    '--aw-navy-surface': sanitizeHexColor(tokens.navySurface, '#131B2E'),
    '--aw-surface': sanitizeHexColor(tokens.surface, '#FAF8FF'),
    '--aw-surface-low': sanitizeHexColor(tokens.surfaceLow, '#F2F3FF'),
    '--aw-on-surface': sanitizeHexColor(tokens.onSurface, '#131B2E'),
    '--aw-on-surface-muted': sanitizeHexColor(tokens.onSurfaceMuted, '#434655'),
    '--aw-outline': sanitizeHexColor(tokens.outline, '#C4C5D7'),
    '--aw-accent': sanitizeHexColor(tokens.accent, '#F2650C'),
    '--aw-accent-deep': sanitizeHexColor(tokens.accentDeep, '#C2410C'),
    '--aw-accent-soft': sanitizeHexColor(tokens.accentSoft, '#FBA31D'),
    '--aw-radius': radius,
  };
}

export const siteBrandSchema = z.object({
  legalName: z.string().trim().min(2),
  shortName: z.string().trim().min(2),
  tagline: z.string().trim().min(2),
  positioning: z.string().trim().min(5),
  logoIconUrl: z.string().trim().min(1),
  logoWordmarkUrl: z.string().trim().optional(),
  copyrightNotice: z.string().trim().min(2),
  registrationLabel: z.string().trim().optional(),
  registrationValue: z.string().trim().optional(),
  contactChannels: z.array(
    z.object({
      id: z.string().trim().min(1),
      label: z.string().trim().min(1),
      value: z.string().trim().min(1),
      href: z.string().trim().optional(),
      icon: z.string().trim().min(1),
    })
  ),
});

export const siteNavigationSchema = z.object({
  primaryLinks: z.array(
    z.object({
      label: z.string().trim().min(1),
      href: z.string().trim().min(1),
    })
  ),
  ctaLabel: z.string().trim().min(1),
  ctaHref: z.string().trim().min(1),
  footerGroups: z.array(
    z.object({
      title: z.string().trim().min(1),
      links: z.array(
        z.object({
          label: z.string().trim().min(1),
          href: z.string().trim().min(1),
        })
      ),
    })
  ),
});

export const siteSeoSchema = z.object({
  title: z.string().trim().min(2),
  titleTemplate: z.string().trim().min(2),
  description: z.string().trim().min(10),
  locale: z.string().trim().min(2),
});

export const publicInquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.'),
  email: z.string().trim().email('Please enter a valid business email.'),
  companyName: z.string().trim().min(2, 'Please enter your company name.'),
  phone: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      const digits = val.replace(/\D/g, '');
      return /^[+\d\s().-]+$/.test(val) && digits.length >= 7 && digits.length <= 15;
    }, 'Please enter a valid phone number (7 to 15 digits).')
    .optional(),
  service: z.string().trim().min(1, 'Please select a service.'),
  projectDetails: z.string().trim().min(10, 'Please share at least 10 characters.'),
  website: z.string().optional(),
});
