import bcrypt from 'bcryptjs';
import {
  PERMISSIONS,
  canAccessMemberHierarchy,
  normalizeDomain,
  resolveEffectivePermissions,
  resolveMembershipPermissions,
  type AuditLogRecord,
  type CollectionDefRecord,
  type CollectionItemRecord,
  type ContentStatus,
  type InquiryRecord,
  type InquiryStatus,
  type MembershipRecord,
  type PageRecord,
  type PageSectionRecord,
  type PasswordResetOtpRecord,
  type Permission,
  type PublicUser,
  type SiteBrand,
  type SiteNavigation,
  type SiteRecord,
  type SiteSeedPack,
  type SiteSeoDefaults,
  type SiteThemeTokens,
  type SystemRoleKey,
  type TenantAuthContext,
  type UserRecord,
} from '@autoweb/core';
import {
  createId,
  nowIso,
  readLocalStore,
  writeLocalStore,
  type LocalStoreData,
} from './localStore.ts';
import { MongoDocumentModel, connectMongo, isMongoConfigured } from './mongoAdapter.ts';

type CollectionBucket = keyof LocalStoreData;

async function loadState(): Promise<LocalStoreData> {
  if (!isMongoConfigured()) {
    return readLocalStore();
  }
  await connectMongo();
  const rows = await MongoDocumentModel.find({}).lean<
    Array<{ _id: string; kind: string; payload: unknown }>
  >();
  const state: LocalStoreData = {
    sites: [],
    pages: [],
    sections: [],
    collections: [],
    collectionItems: [],
    inquiries: [],
    users: [],
    memberships: [],
    auditLogs: [],
    passwordResetOtps: [],
  };
  for (const row of rows) {
    if (row.kind in state) {
      const bucket = state[row.kind as CollectionBucket] as unknown[];
      bucket.push(row.payload);
    }
  }
  return state;
}

async function persistRecord<T extends { id: string; siteId?: string }>(
  kind: CollectionBucket,
  record: T,
  state: LocalStoreData
): Promise<void> {
  const bucket = state[kind] as unknown as T[];
  const idx = bucket.findIndex((item) => item.id === record.id);
  if (idx >= 0) bucket[idx] = record;
  else bucket.push(record);

  if (!isMongoConfigured()) {
    writeLocalStore(state);
    return;
  }

  await connectMongo();
  await MongoDocumentModel.findOneAndUpdate(
    { _id: record.id },
    {
      _id: record.id,
      kind,
      siteId: record.siteId ?? record.id,
      payload: record,
      updatedAt: nowIso(),
    },
    { upsert: true, new: true }
  );
}

async function removeRecord(
  kind: CollectionBucket,
  id: string,
  state: LocalStoreData
): Promise<void> {
  const bucket = state[kind] as unknown as Array<{ id: string }>;
  const idx = bucket.findIndex((item) => item.id === id);
  if (idx >= 0) bucket.splice(idx, 1);

  if (!isMongoConfigured()) {
    writeLocalStore(state);
    return;
  }
  await connectMongo();
  await MongoDocumentModel.deleteOne({ _id: id });
}

export function toPublicUser(user: UserRecord): PublicUser {
  const { passwordHash: _pw, ...pub } = user;
  void _pw;
  return pub;
}

// --- Users & Auth ---

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const state = await loadState();
  const normalized = email.trim().toLowerCase();
  return state.users.find((u) => u.email === normalized) ?? null;
}

export async function findUserById(id: string): Promise<PublicUser | null> {
  const state = await loadState();
  const user = state.users.find((u) => u.id === id);
  return user ? toPublicUser(user) : null;
}

export async function createUser(params: {
  email: string;
  name: string;
  password: string;
  isPlatformAdmin?: boolean;
}): Promise<PublicUser> {
  const state = await loadState();
  const email = params.email.trim().toLowerCase();
  if (state.users.some((u) => u.email === email)) {
    throw new Error('A user with this email already exists.');
  }
  const timestamp = nowIso();
  const user: UserRecord = {
    id: createId(),
    email,
    name: params.name.trim(),
    passwordHash: await bcrypt.hash(params.password, 10),
    isActive: true,
    isPlatformAdmin: Boolean(params.isPlatformAdmin),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await persistRecord('users', user, state);
  return toPublicUser(user);
}

export async function promoteUserToPlatformAdmin(userId: string): Promise<void> {
  const state = await loadState();
  const user = state.users.find((u) => u.id === userId);
  if (!user || user.isPlatformAdmin) return;
  await persistRecord(
    'users',
    { ...user, isPlatformAdmin: true, updatedAt: nowIso() },
    state
  );
}

export async function updateUserPassword(
  userId: string,
  newPassword: string
): Promise<void> {
  const state = await loadState();
  const user = state.users.find((u) => u.id === userId);
  if (!user) throw new Error('User not found.');
  await persistRecord(
    'users',
    {
      ...user,
      passwordHash: await bcrypt.hash(newPassword, 10),
      updatedAt: nowIso(),
    },
    state
  );
}

export async function verifyUserPassword(
  email: string,
  password: string
): Promise<PublicUser | null> {
  const user = await findUserByEmail(email);
  if (!user || !user.isActive) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  return ok ? toPublicUser(user) : null;
}

// --- Password Reset OTP ---

export async function getLatestPasswordResetOtpRequestTime(
  email: string
): Promise<string | null> {
  const state = await loadState();
  const normalized = email.trim().toLowerCase();
  const latest = state.passwordResetOtps
    .filter((r) => r.email === normalized)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return latest?.createdAt ?? null;
}

export async function createPasswordResetOtp(params: {
  userId: string;
  email: string;
  otpCode: string;
  ttlMinutes?: number;
  maxAttempts?: number;
}): Promise<PasswordResetOtpRecord> {
  const state = await loadState();
  const normalized = params.email.trim().toLowerCase();

  // Invalidate any prior unconsumed OTPs for this user/email so only the latest works.
  const previousIds = state.passwordResetOtps
    .filter((r) => !r.consumedAt && (r.userId === params.userId || r.email === normalized))
    .map((r) => r.id);
  for (const oldId of previousIds) {
    await removeRecord('passwordResetOtps', oldId, state);
  }

  const timestamp = nowIso();
  const ttlMs = (params.ttlMinutes ?? 10) * 60_000;
  const record: PasswordResetOtpRecord = {
    id: createId(),
    userId: params.userId,
    email: normalized,
    otpHash: await bcrypt.hash(params.otpCode, 10),
    expiresAt: new Date(Date.now() + ttlMs).toISOString(),
    attempts: 0,
    maxAttempts: params.maxAttempts ?? 5,
    createdAt: timestamp,
  };
  await persistRecord('passwordResetOtps', record, state);
  return record;
}

export type ConsumeOtpResult =
  | { ok: true; userId: string }
  | { ok: false; reason: 'not_found' | 'expired' | 'max_attempts' | 'invalid'; remainingAttempts?: number };

export async function consumeOrFailPasswordResetOtp(
  email: string,
  otpCode: string
): Promise<ConsumeOtpResult> {
  const state = await loadState();
  const normalized = email.trim().toLowerCase();
  const record = state.passwordResetOtps
    .filter((r) => r.email === normalized && !r.consumedAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  if (!record) return { ok: false, reason: 'not_found' };
  if (Date.parse(record.expiresAt) <= Date.now()) {
    return { ok: false, reason: 'expired' };
  }
  if (record.attempts >= record.maxAttempts) {
    return { ok: false, reason: 'max_attempts', remainingAttempts: 0 };
  }

  const matches = await bcrypt.compare(otpCode.trim(), record.otpHash);
  if (!matches) {
    const nextAttempts = record.attempts + 1;
    await persistRecord(
      'passwordResetOtps',
      { ...record, attempts: nextAttempts },
      state
    );
    const remaining = Math.max(0, record.maxAttempts - nextAttempts);
    if (remaining === 0) {
      return { ok: false, reason: 'max_attempts', remainingAttempts: 0 };
    }
    return { ok: false, reason: 'invalid', remainingAttempts: remaining };
  }

  await persistRecord(
    'passwordResetOtps',
    { ...record, consumedAt: nowIso() },
    state
  );
  return { ok: true, userId: record.userId };
}

export async function listAllSitesForUser(userId: string): Promise<
  Array<{
    site: SiteRecord;
    roleKey: SystemRoleKey;
    permissions: Permission[];
    isPlatformAdmin: boolean;
  }>
> {
  const state = await loadState();
  const user = state.users.find((u) => u.id === userId && u.isActive);
  if (!user) return [];

  if (user.isPlatformAdmin) {
    return state.sites.map((site) => ({
      site,
      roleKey: 'owner' as SystemRoleKey,
      permissions: [...PERMISSIONS],
      isPlatformAdmin: true,
    }));
  }

  const memberships = state.memberships.filter((m) => m.userId === userId);
  const out: Array<{
    site: SiteRecord;
    roleKey: SystemRoleKey;
    permissions: Permission[];
    isPlatformAdmin: boolean;
  }> = [];
  for (const m of memberships) {
    const site = state.sites.find((s) => s.id === m.siteId);
    if (site) {
      out.push({
        site,
        roleKey: m.roleKey,
        permissions: resolveEffectivePermissions({
          roleKey: m.roleKey,
          customPermissions: m.customPermissions,
          siteAllowedPermissions: site.allowedPermissions,
          isPlatformAdmin: false,
        }),
        isPlatformAdmin: false,
      });
    }
  }
  return out;
}

export async function getTenantAuthContext(
  userId: string,
  siteId: string
): Promise<TenantAuthContext | null> {
  const state = await loadState();
  const user = state.users.find((u) => u.id === userId && u.isActive);
  if (!user) return null;
  const site = state.sites.find((s) => s.id === siteId);
  if (!site) return null;

  if (user.isPlatformAdmin) {
    return {
      user: toPublicUser(user),
      siteId,
      roleKey: 'owner',
      isPlatformAdmin: true,
      permissions: [...PERMISSIONS],
    };
  }

  const membership = state.memberships.find(
    (m) => m.userId === userId && m.siteId === siteId
  );
  if (!membership) return null;
  return {
    user: toPublicUser(user),
    siteId,
    roleKey: membership.roleKey,
    isPlatformAdmin: false,
    permissions: resolveMembershipPermissions(
      membership,
      site.allowedPermissions,
      false
    ),
  };
}

export async function assignMembership(params: {
  userId: string;
  siteId: string;
  roleKey: SystemRoleKey;
  customPermissions?: Permission[];
}): Promise<MembershipRecord> {
  const state = await loadState();
  const existing = state.memberships.find(
    (m) => m.userId === params.userId && m.siteId === params.siteId
  );
  const record: MembershipRecord = existing
    ? {
        ...existing,
        roleKey: params.roleKey,
        customPermissions: params.customPermissions ?? existing.customPermissions,
      }
    : {
        id: createId(),
        userId: params.userId,
        siteId: params.siteId,
        roleKey: params.roleKey,
        customPermissions: params.customPermissions,
        createdAt: nowIso(),
      };
  await persistRecord('memberships', record, state);
  return record;
}

export async function listSiteMembers(siteId: string): Promise<
  Array<MembershipRecord & { user: PublicUser }>
> {
  const state = await loadState();
  return state.memberships
    .filter((m) => m.siteId === siteId)
    .map((m) => {
      const user = state.users.find((u) => u.id === m.userId);
      return user ? { ...m, user: toPublicUser(user) } : null;
    })
    .filter((row): row is MembershipRecord & { user: PublicUser } => row !== null);
}

/**
 * Returns IDs, membership IDs, and emails of users above the caller's hierarchy
 * (including all platform super-admins) so lower roles cannot see them in member
 * lists or audit logs.
 */
export async function getHiddenHierarchyActors(params: {
  siteId: string;
  actorIsPlatformAdmin: boolean;
  actorRoleKey: SystemRoleKey;
}): Promise<{ userIds: Set<string>; membershipIds: Set<string>; emails: Set<string> }> {
  const userIds = new Set<string>();
  const membershipIds = new Set<string>();
  const emails = new Set<string>();
  if (params.actorIsPlatformAdmin) {
    return { userIds, membershipIds, emails };
  }

  const state = await loadState();
  for (const user of state.users) {
    if (user.isPlatformAdmin) {
      userIds.add(user.id);
      emails.add(user.email.toLowerCase());
    }
  }
  for (const membership of state.memberships) {
    if (membership.siteId !== params.siteId) continue;
    const memberUser = state.users.find((u) => u.id === membership.userId);
    const allowed = canAccessMemberHierarchy({
      actorIsPlatformAdmin: false,
      actorRoleKey: params.actorRoleKey,
      targetIsPlatformAdmin: Boolean(memberUser?.isPlatformAdmin),
      targetRoleKey: membership.roleKey,
    });
    if (!allowed) {
      userIds.add(membership.userId);
      membershipIds.add(membership.id);
      if (memberUser) emails.add(memberUser.email.toLowerCase());
    }
  }
  return { userIds, membershipIds, emails };
}

// --- Sites ---

export async function listSites(): Promise<SiteRecord[]> {
  const state = await loadState();
  return state.sites;
}

export async function getSiteById(siteId: string): Promise<SiteRecord | null> {
  const state = await loadState();
  return state.sites.find((s) => s.id === siteId) ?? null;
}

export async function getSiteBySlug(slug: string): Promise<SiteRecord | null> {
  const state = await loadState();
  return state.sites.find((s) => s.slug === slug.toLowerCase()) ?? null;
}

export async function resolveSiteByHost(hostHeader: string | null): Promise<SiteRecord | null> {
  const state = await loadState();
  const domain = normalizeDomain(hostHeader);
  if (!domain) return null;
  return (
    state.sites.find((s) =>
      s.domains.some((d) => normalizeDomain(d) === domain)
    ) ?? null
  );
}

export async function createSite(params: {
  slug: string;
  domains: string[];
  themeId: string;
  allowedPermissions: Permission[];
  brand: SiteBrand;
  theme: SiteThemeTokens;
  navigation: SiteNavigation;
  seo: SiteSeoDefaults;
  starterSections?: Array<{
    templateSlug: string;
    config: PageSectionRecord['config'];
    content: Record<string, unknown>;
  }>;
}): Promise<SiteRecord> {
  const state = await loadState();
  const cleanSlug = params.slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!cleanSlug) throw new Error('A valid site slug is required.');
  if (state.sites.some((s) => s.slug === cleanSlug)) {
    throw new Error(`Site with slug "${cleanSlug}" already exists.`);
  }

  const timestamp = nowIso();
  const site: SiteRecord = {
    id: createId(),
    slug: cleanSlug,
    domains: params.domains.map((d) => normalizeDomain(d)).filter(Boolean),
    themeId: params.themeId,
    status: 'active',
    allowedPermissions: Array.from(new Set(params.allowedPermissions)),
    brand: params.brand,
    theme: params.theme,
    navigation: params.navigation,
    seo: params.seo,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await persistRecord('sites', site, state);

  const homePage: PageRecord = {
    id: createId(),
    siteId: site.id,
    title: 'Home',
    slug: '',
    isHomePage: true,
    order: 0,
    status: 'published',
    seo: { title: params.seo.title, description: params.seo.description },
    publishedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await persistRecord('pages', homePage, state);

  const sections = params.starterSections ?? [];
  for (let i = 0; i < sections.length; i += 1) {
    const sec = sections[i];
    await persistRecord(
      'sections',
      {
        id: createId(),
        siteId: site.id,
        pageId: homePage.id,
        templateSlug: sec.templateSlug,
        order: i,
        isVisible: true,
        config: sec.config,
        draftContent: sec.content,
        publishedContent: sec.content,
        version: 1,
        updatedAt: timestamp,
      },
      state
    );
  }

  return site;
}

export async function updateSite(
  siteId: string,
  patch: Partial<
    Pick<
      SiteRecord,
      | 'brand'
      | 'theme'
      | 'navigation'
      | 'seo'
      | 'domains'
      | 'webhookUrl'
      | 'status'
      | 'allowedPermissions'
    >
  >
): Promise<SiteRecord> {
  const state = await loadState();
  const current = state.sites.find((s) => s.id === siteId);
  if (!current) throw new Error('Site not found.');
  const updated: SiteRecord = {
    ...current,
    ...patch,
    updatedAt: nowIso(),
  };
  await persistRecord('sites', updated, state);
  return updated;
}

// --- Pages & Sections ---

export async function listPages(siteId: string): Promise<PageRecord[]> {
  const state = await loadState();
  return state.pages
    .filter((p) => p.siteId === siteId)
    .sort((a, b) => a.order - b.order);
}

export async function getPageBySlug(
  siteId: string,
  slug: string
): Promise<PageRecord | null> {
  const state = await loadState();
  const clean = slug.toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) {
    return (
      state.pages.find((p) => p.siteId === siteId && p.isHomePage) ??
      state.pages.find((p) => p.siteId === siteId) ??
      null
    );
  }
  return state.pages.find((p) => p.siteId === siteId && p.slug === clean) ?? null;
}

export async function getPageById(
  siteId: string,
  pageId: string
): Promise<PageRecord | null> {
  const state = await loadState();
  return state.pages.find((p) => p.siteId === siteId && p.id === pageId) ?? null;
}

export async function createPage(params: {
  siteId: string;
  title: string;
  slug: string;
  seo?: { title: string; description: string };
  actorEmail: string;
}): Promise<PageRecord> {
  const state = await loadState();
  const slug = params.slug.trim().toLowerCase().replace(/^\/+|\/+$/g, '') || 'page';
  if (state.pages.some((p) => p.siteId === params.siteId && p.slug === slug)) {
    throw new Error(`Page with slug "${slug}" already exists.`);
  }
  const timestamp = nowIso();
  const page: PageRecord = {
    id: createId(),
    siteId: params.siteId,
    title: params.title.trim(),
    slug,
    isHomePage: !state.pages.some((p) => p.siteId === params.siteId),
    order: state.pages.filter((p) => p.siteId === params.siteId).length,
    status: 'draft',
    seo: params.seo ?? { title: params.title.trim(), description: '' },
    updatedBy: params.actorEmail,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await persistRecord('pages', page, state);
  return page;
}

export async function updatePageStatus(
  siteId: string,
  pageId: string,
  status: ContentStatus,
  actorEmail: string
): Promise<PageRecord> {
  const state = await loadState();
  const page = state.pages.find((p) => p.siteId === siteId && p.id === pageId);
  if (!page) throw new Error('Page not found.');

  const timestamp = nowIso();
  const updated: PageRecord = {
    ...page,
    status,
    publishedAt: status === 'published' ? timestamp : page.publishedAt,
    updatedBy: actorEmail,
    updatedAt: timestamp,
  };
  await persistRecord('pages', updated, state);

  if (status === 'published') {
    const sections = state.sections.filter(
      (s) => s.siteId === siteId && s.pageId === pageId
    );
    for (const sec of sections) {
      const published: PageSectionRecord = {
        ...sec,
        publishedContent: sec.draftContent,
        version: sec.version + 1,
        updatedAt: timestamp,
      };
      await persistRecord('sections', published, state);
    }
  }

  return updated;
}

export async function listPageSections(
  siteId: string,
  pageId: string
): Promise<PageSectionRecord[]> {
  const state = await loadState();
  return state.sections
    .filter((s) => s.siteId === siteId && s.pageId === pageId)
    .sort((a, b) => a.order - b.order);
}

export async function addPageSection(params: {
  siteId: string;
  pageId: string;
  templateSlug: string;
  config?: PageSectionRecord['config'];
  content: Record<string, unknown>;
}): Promise<PageSectionRecord> {
  const state = await loadState();
  const existingCount = state.sections.filter(
    (s) => s.siteId === params.siteId && s.pageId === params.pageId
  ).length;
  const record: PageSectionRecord = {
    id: createId(),
    siteId: params.siteId,
    pageId: params.pageId,
    templateSlug: params.templateSlug,
    order: existingCount,
    isVisible: true,
    config: params.config ?? { surface: 'light' },
    draftContent: params.content,
    publishedContent: params.content,
    version: 1,
    updatedAt: nowIso(),
  };
  await persistRecord('sections', record, state);
  return record;
}

export async function updatePageSection(
  siteId: string,
  sectionId: string,
  patch: Partial<Pick<PageSectionRecord, 'draftContent' | 'config' | 'isVisible' | 'order'>>
): Promise<PageSectionRecord> {
  const state = await loadState();
  const current = state.sections.find(
    (s) => s.siteId === siteId && s.id === sectionId
  );
  if (!current) throw new Error('Section not found.');
  const updated: PageSectionRecord = {
    ...current,
    ...patch,
    updatedAt: nowIso(),
  };
  await persistRecord('sections', updated, state);
  return updated;
}

export async function deletePageSection(
  siteId: string,
  sectionId: string
): Promise<void> {
  const state = await loadState();
  const current = state.sections.find(
    (s) => s.siteId === siteId && s.id === sectionId
  );
  if (!current) return;
  await removeRecord('sections', sectionId, state);
}

export async function reorderPageSections(
  siteId: string,
  pageId: string,
  orderedSectionIds: string[]
): Promise<PageSectionRecord[]> {
  const state = await loadState();
  const pageSections = state.sections
    .filter((s) => s.siteId === siteId && s.pageId === pageId)
    .sort((a, b) => a.order - b.order);

  const byId = new Map(pageSections.map((s) => [s.id, s]));
  const timestamp = nowIso();
  const updatedList: PageSectionRecord[] = [];

  for (let i = 0; i < orderedSectionIds.length; i += 1) {
    const sec = byId.get(orderedSectionIds[i]);
    if (!sec) continue;
    byId.delete(sec.id);
    const updated: PageSectionRecord = { ...sec, order: i, updatedAt: timestamp };
    await persistRecord('sections', updated, state);
    updatedList.push(updated);
  }
  for (const leftover of byId.values()) {
    const updated: PageSectionRecord = {
      ...leftover,
      order: updatedList.length,
      updatedAt: timestamp,
    };
    await persistRecord('sections', updated, state);
    updatedList.push(updated);
  }
  return updatedList;
}

export async function duplicatePageSection(
  siteId: string,
  sectionId: string
): Promise<PageSectionRecord> {
  const state = await loadState();
  const current = state.sections.find(
    (s) => s.siteId === siteId && s.id === sectionId
  );
  if (!current) throw new Error('Section not found.');
  const siblings = state.sections
    .filter((s) => s.siteId === siteId && s.pageId === current.pageId)
    .sort((a, b) => a.order - b.order);
  const timestamp = nowIso();
  const copy: PageSectionRecord = {
    ...current,
    id: createId(),
    order: current.order + 1,
    draftContent: JSON.parse(JSON.stringify(current.draftContent)) as Record<string, unknown>,
    publishedContent: JSON.parse(JSON.stringify(current.publishedContent)) as Record<string, unknown>,
    version: 1,
    updatedAt: timestamp,
  };
  await persistRecord('sections', copy, state);

  // Shift subsequent siblings down cleanly
  let cursor = 0;
  for (const s of siblings) {
    if (s.id === current.id) {
      if (s.order !== cursor) {
        await persistRecord('sections', { ...s, order: cursor, updatedAt: timestamp }, state);
      }
      cursor += 2;
      continue;
    }
    if (s.order !== cursor) {
      await persistRecord('sections', { ...s, order: cursor, updatedAt: timestamp }, state);
    }
    cursor += 1;
  }
  return copy;
}

// --- Collections & DynamicData ---

export async function listCollections(siteId: string): Promise<CollectionDefRecord[]> {
  const state = await loadState();
  return state.collections.filter((c) => c.siteId === siteId);
}

export async function listCollectionItems(
  siteId: string,
  collectionSlug: string
): Promise<CollectionItemRecord[]> {
  const state = await loadState();
  return state.collectionItems
    .filter((i) => i.siteId === siteId && i.collectionSlug === collectionSlug)
    .sort((a, b) => a.order - b.order);
}

export async function createCollectionItem(params: {
  siteId: string;
  collectionSlug: string;
  data: Record<string, unknown>;
  status?: ContentStatus;
}): Promise<CollectionItemRecord> {
  const state = await loadState();
  const count = state.collectionItems.filter(
    (i) => i.siteId === params.siteId && i.collectionSlug === params.collectionSlug
  ).length;
  const timestamp = nowIso();
  const record: CollectionItemRecord = {
    id: createId(),
    siteId: params.siteId,
    collectionSlug: params.collectionSlug,
    data: params.data,
    order: count,
    status: params.status ?? 'draft',
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await persistRecord('collectionItems', record, state);
  return record;
}

export async function deleteCollectionItem(
  siteId: string,
  itemId: string
): Promise<void> {
  const state = await loadState();
  const current = state.collectionItems.find(
    (i) => i.siteId === siteId && i.id === itemId
  );
  if (!current) return;
  await removeRecord('collectionItems', itemId, state);
}

// --- Inquiries ---

export async function createInquiry(params: {
  siteId: string;
  fullName: string;
  email: string;
  companyName: string;
  phone?: string;
  service: string;
  projectDetails: string;
}): Promise<InquiryRecord> {
  const state = await loadState();
  const timestamp = nowIso();
  const record: InquiryRecord = {
    id: createId(),
    siteId: params.siteId,
    fullName: params.fullName,
    email: params.email,
    companyName: params.companyName,
    phone: params.phone,
    service: params.service,
    projectDetails: params.projectDetails,
    status: 'new',
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await persistRecord('inquiries', record, state);
  return record;
}

export async function listInquiries(siteId: string): Promise<InquiryRecord[]> {
  const state = await loadState();
  return state.inquiries
    .filter((i) => i.siteId === siteId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateInquiryStatus(
  siteId: string,
  inquiryId: string,
  status: InquiryStatus,
  notes?: string
): Promise<InquiryRecord> {
  const state = await loadState();
  const current = state.inquiries.find(
    (i) => i.siteId === siteId && i.id === inquiryId
  );
  if (!current) throw new Error('Inquiry not found.');
  const updated: InquiryRecord = {
    ...current,
    status,
    notes: notes ?? current.notes,
    updatedAt: nowIso(),
  };
  await persistRecord('inquiries', updated, state);
  return updated;
}

// --- Audit Logs ---

export async function writeAuditLog(
  entry: Omit<AuditLogRecord, 'id' | 'createdAt'>
): Promise<AuditLogRecord> {
  const state = await loadState();
  const record: AuditLogRecord = {
    id: createId(),
    ...entry,
    createdAt: nowIso(),
  };
  await persistRecord('auditLogs', record, state);
  return record;
}

export async function listAuditLogs(
  siteId: string,
  limit = 50
): Promise<AuditLogRecord[]> {
  const state = await loadState();
  return state.auditLogs
    .filter((l) => l.siteId === siteId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

// --- Idempotent Site Seeder ---

export async function seedSiteFromPack(
  pack: SiteSeedPack,
  ownerUserId?: string
): Promise<SiteRecord> {
  const existing = await getSiteBySlug(pack.site.slug);
  if (existing) {
    if (ownerUserId) {
      await assignMembership({
        userId: ownerUserId,
        siteId: existing.id,
        roleKey: 'owner',
      });
    }
    return existing;
  }

  const state = await loadState();
  const timestamp = nowIso();
  const site: SiteRecord = {
    ...pack.site,
    id: createId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await persistRecord('sites', site, state);

  for (const pagePack of pack.pages) {
    const page: PageRecord = {
      id: createId(),
      siteId: site.id,
      title: pagePack.title,
      slug: pagePack.slug,
      isHomePage: pagePack.isHomePage,
      order: pagePack.order,
      status: pagePack.status,
      seo: pagePack.seo,
      publishedAt: pagePack.status === 'published' ? timestamp : undefined,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    await persistRecord('pages', page, state);

    for (const secPack of pagePack.sections) {
      const sec: PageSectionRecord = {
        id: createId(),
        siteId: site.id,
        pageId: page.id,
        templateSlug: secPack.templateSlug,
        order: secPack.order,
        isVisible: secPack.isVisible,
        config: secPack.config,
        draftContent: secPack.content,
        publishedContent: secPack.content,
        version: 1,
        updatedAt: timestamp,
      };
      await persistRecord('sections', sec, state);
    }
  }

  for (const colPack of pack.collections) {
    const col: CollectionDefRecord = {
      id: createId(),
      siteId: site.id,
      slug: colPack.slug,
      name: colPack.name,
      description: colPack.description,
      fields: colPack.fields,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    await persistRecord('collections', col, state);

    for (let i = 0; i < colPack.items.length; i += 1) {
      const item: CollectionItemRecord = {
        id: createId(),
        siteId: site.id,
        collectionSlug: colPack.slug,
        data: colPack.items[i],
        order: i,
        status: 'published',
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      await persistRecord('collectionItems', item, state);
    }
  }

  if (ownerUserId) {
    await assignMembership({
      userId: ownerUserId,
      siteId: site.id,
      roleKey: 'owner',
    });
  }

  return site;
}
