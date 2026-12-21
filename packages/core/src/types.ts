import type { Permission, SystemRoleKey } from './permissions.ts';

export type ContentStatus = 'draft' | 'in_review' | 'approved' | 'published';

export type InquiryStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'closed';

export type SurfaceVariant = 'light' | 'dark';

export interface SiteThemeTokens {
  primary: string;
  primaryContainer: string;
  navy: string;
  navySurface: string;
  surface: string;
  surfaceLow: string;
  onSurface: string;
  onSurfaceMuted: string;
  outline: string;
  accent: string;
  accentDeep: string;
  accentSoft: string;
  radiusPreset: 'sharp' | 'rounded' | 'soft';
}

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface FooterGroup {
  title: string;
  links: NavLinkItem[];
}

export interface ContactChannel {
  id: string;
  label: string;
  value: string;
  href?: string;
  icon: string;
}

export interface LegalNotice {
  id: string;
  title: string;
  notice: string;
  sections: Array<{ heading: string; body: string }>;
}

export interface SiteNavigation {
  primaryLinks: NavLinkItem[];
  ctaLabel: string;
  ctaHref: string;
  footerGroups: FooterGroup[];
  legalDocuments: LegalNotice[];
}

export interface SiteBrand {
  legalName: string;
  shortName: string;
  tagline: string;
  positioning: string;
  logoIconUrl: string;
  logoWordmarkUrl?: string;
  copyrightNotice: string;
  registrationLabel?: string;
  registrationValue?: string;
  contactChannels: ContactChannel[];
}

export interface SiteSeoDefaults {
  title: string;
  titleTemplate: string;
  description: string;
  locale: string;
}

export type SiteStatus = 'active' | 'suspended';

export interface SiteRecord {
  id: string;
  slug: string;
  domains: string[];
  themeId: string;
  status?: SiteStatus;
  /** Tenant-level ceiling set by Platform Super-Admin. Undefined = all permissions allowed. */
  allowedPermissions?: Permission[];
  brand: SiteBrand;
  theme: SiteThemeTokens;
  navigation: SiteNavigation;
  seo: SiteSeoDefaults;
  webhookUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PageSectionRecord {
  id: string;
  siteId: string;
  pageId: string;
  templateSlug: string;
  order: number;
  isVisible: boolean;
  config: {
    surface?: SurfaceVariant;
    layout?: string;
  };
  draftContent: Record<string, unknown>;
  publishedContent: Record<string, unknown>;
  version: number;
  updatedAt: string;
}

export interface PageRecord {
  id: string;
  siteId: string;
  title: string;
  slug: string;
  isHomePage: boolean;
  order: number;
  status: ContentStatus;
  seo: {
    title: string;
    description: string;
  };
  publishedAt?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionFieldDef {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'url' | 'email' | 'number' | 'boolean' | 'select';
  required?: boolean;
  placeholder?: string;
  options?: string[];
  defaultValue?: string | number | boolean;
}

export interface CollectionDefRecord {
  id: string;
  siteId: string;
  slug: string;
  name: string;
  description: string;
  fields: CollectionFieldDef[];
  createdAt: string;
  updatedAt: string;
}

export interface CollectionItemRecord {
  id: string;
  siteId: string;
  collectionSlug: string;
  data: Record<string, unknown>;
  order: number;
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface InquiryRecord {
  id: string;
  siteId: string;
  fullName: string;
  email: string;
  companyName: string;
  phone?: string;
  service: string;
  projectDetails: string;
  status: InquiryStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  isActive: boolean;
  isPlatformAdmin?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = Omit<UserRecord, 'passwordHash'>;

export interface MembershipRecord {
  id: string;
  userId: string;
  siteId: string;
  roleKey: SystemRoleKey;
  customPermissions?: Permission[];
  createdAt: string;
}

export interface PasswordResetOtpRecord {
  id: string;
  userId: string;
  email: string;
  otpHash: string;
  expiresAt: string;
  attempts: number;
  maxAttempts: number;
  consumedAt?: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  siteId: string;
  actorId: string;
  actorEmail: string;
  entityType: 'site' | 'page' | 'section' | 'collection' | 'inquiry' | 'membership' | 'user';
  entityId: string;
  action: string;
  summary: string;
  createdAt: string;
}

export interface TenantAuthContext {
  user: PublicUser;
  siteId: string;
  roleKey: SystemRoleKey;
  isPlatformAdmin: boolean;
  permissions: readonly Permission[];
}

export interface SiteSeedPack {
  site: Omit<SiteRecord, 'id' | 'createdAt' | 'updatedAt'>;
  pages: Array<{
    title: string;
    slug: string;
    isHomePage: boolean;
    order: number;
    status: ContentStatus;
    seo: { title: string; description: string };
    sections: Array<{
      templateSlug: string;
      order: number;
      isVisible: boolean;
      config: { surface?: SurfaceVariant; layout?: string };
      content: Record<string, unknown>;
    }>;
  }>;
  collections: Array<{
    slug: string;
    name: string;
    description: string;
    fields: CollectionFieldDef[];
    items: Array<Record<string, unknown>>;
  }>;
}
