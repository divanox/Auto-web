import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { SiteSeedPack } from '@autoweb/core';
import {
  assignMembership,
  consumeOrFailPasswordResetOtp,
  createInquiry,
  createPasswordResetOtp,
  createUser,
  getTenantAuthContext,
  listInquiries,
  listPageSections,
  listPages,
  seedSiteFromPack,
  updatePageSection,
  updatePageStatus,
  updateUserPassword,
  verifyUserPassword,
} from '../src/index.ts';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'autoweb-db-test-'));
const dbFile = path.join(tmpDir, 'test-db.json');

const sampleSeed = (slug: string): SiteSeedPack => ({
  site: {
    slug,
    domains: [`${slug}.local`],
    themeId: 'corporate-b2b',
    brand: {
      legalName: `${slug.toUpperCase()} CORP`,
      shortName: slug.toUpperCase(),
      tagline: 'TEST TAGLINE',
      positioning: 'Test positioning copy.',
      logoIconUrl: '/icon.png',
      copyrightNotice: `© ${slug}`,
      contactChannels: [],
    },
    theme: {
      primary: '#0037B0',
      primaryContainer: '#1D4ED8',
      navy: '#0B1326',
      navySurface: '#131B2E',
      surface: '#FAF8FF',
      surfaceLow: '#F2F3FF',
      onSurface: '#131B2E',
      onSurfaceMuted: '#434655',
      outline: '#C4C5D7',
      accent: '#F2650C',
      accentDeep: '#C2410C',
      accentSoft: '#FBA31D',
      radiusPreset: 'rounded',
    },
    navigation: {
      primaryLinks: [{ label: 'Home', href: '/' }],
      ctaLabel: 'Contact',
      ctaHref: '#contact',
      footerGroups: [],
      legalDocuments: [],
    },
    seo: {
      title: slug,
      titleTemplate: `%s | ${slug}`,
      description: 'Test SEO description for unit testing.',
      locale: 'en_IN',
    },
  },
  pages: [
    {
      title: 'Home',
      slug: '',
      isHomePage: true,
      order: 0,
      status: 'published',
      seo: { title: 'Home', description: 'Home page' },
      sections: [
        {
          templateSlug: 'cta-band',
          order: 0,
          isVisible: true,
          config: { surface: 'dark' },
          content: { headline: 'Original Live Headline' },
        },
      ],
    },
  ],
  collections: [],
});

describe('@autoweb/db local adapter & tenant isolation', () => {
  before(() => {
    delete process.env.MONGODB_URI;
    process.env.AUTOWEB_DATA_FILE = dbFile;
  });

  after(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    delete process.env.AUTOWEB_DATA_FILE;
  });

  it('seeds sites idempotently, isolates inquiries per site, and separates draft vs published', async () => {
    const owner = await createUser({
      email: 'owner@test.local',
      name: 'Owner User',
      password: 'strongpassword',
    });
    const verified = await verifyUserPassword('owner@test.local', 'strongpassword');
    assert.ok(verified);
    assert.equal(await verifyUserPassword('owner@test.local', 'wrong'), null);

    const siteA = await seedSiteFromPack(sampleSeed('alpha'), owner.id);
    const siteA2 = await seedSiteFromPack(sampleSeed('alpha'), owner.id);
    assert.equal(siteA.id, siteA2.id);

    const siteB = await seedSiteFromPack(sampleSeed('beta'));
    await assignMembership({ userId: owner.id, siteId: siteB.id, roleKey: 'viewer' });

    const ctxA = await getTenantAuthContext(owner.id, siteA.id);
    const ctxB = await getTenantAuthContext(owner.id, siteB.id);
    assert.equal(ctxA?.roleKey, 'owner');
    assert.equal(ctxB?.roleKey, 'viewer');

    await createInquiry({
      siteId: siteA.id,
      fullName: 'Lead Alpha',
      email: 'a@example.org',
      companyName: 'Alpha Inc',
      service: 'general',
      projectDetails: 'Interested in alpha site services.',
    });
    assert.equal((await listInquiries(siteA.id)).length, 1);
    assert.equal((await listInquiries(siteB.id)).length, 0);

    const [pageA] = await listPages(siteA.id);
    const [secA] = await listPageSections(siteA.id, pageA.id);

    // Edit draft — publishedContent must stay untouched until publish!
    await updatePageSection(siteA.id, secA.id, {
      draftContent: { headline: 'Draft Headline' },
    });
    const [afterDraft] = await listPageSections(siteA.id, pageA.id);
    assert.equal(afterDraft.draftContent.headline, 'Draft Headline');
    assert.equal(afterDraft.publishedContent.headline, 'Original Live Headline');

    // Publish promotes draft → published and bumps version
    await updatePageStatus(siteA.id, pageA.id, 'published', owner.email);
    const [afterPublish] = await listPageSections(siteA.id, pageA.id);
    assert.equal(afterPublish.publishedContent.headline, 'Draft Headline');
    assert.equal(afterPublish.version, 2);
  });

  it('handles password reset OTP hashing, invalidation, attempt limits, expiry, and single-use consumption', async () => {
    const user = await createUser({
      email: 'reset@test.local',
      name: 'Reset User',
      password: 'old-password-123',
    });

    // Older OTP is invalidated when a newer one is issued
    await createPasswordResetOtp({
      userId: user.id,
      email: user.email,
      otpCode: '111111',
      ttlMinutes: 10,
      maxAttempts: 2,
    });
    await createPasswordResetOtp({
      userId: user.id,
      email: user.email,
      otpCode: '222222',
      ttlMinutes: 10,
      maxAttempts: 2,
    });

    const wrongOld = await consumeOrFailPasswordResetOtp(user.email, '111111');
    assert.equal(wrongOld.ok, false);
    if (!wrongOld.ok) assert.equal(wrongOld.reason, 'invalid');

    const secondWrongLocks = await consumeOrFailPasswordResetOtp(user.email, '333333');
    assert.equal(secondWrongLocks.ok, false);
    if (!secondWrongLocks.ok) assert.equal(secondWrongLocks.reason, 'max_attempts');

    // Fresh OTP succeeds once, updates password, and cannot be reused
    await createPasswordResetOtp({
      userId: user.id,
      email: user.email,
      otpCode: '654321',
      ttlMinutes: 10,
      maxAttempts: 5,
    });
    const ok = await consumeOrFailPasswordResetOtp(user.email, '654321');
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.userId, user.id);
      await updateUserPassword(ok.userId, 'new-password-456');
    }

    assert.equal(await verifyUserPassword(user.email, 'old-password-123'), null);
    assert.ok(await verifyUserPassword(user.email, 'new-password-456'));

    const reuse = await consumeOrFailPasswordResetOtp(user.email, '654321');
    assert.equal(reuse.ok, false);
    if (!reuse.ok) assert.equal(reuse.reason, 'not_found');

    // Expired OTP is rejected
    await createPasswordResetOtp({
      userId: user.id,
      email: user.email,
      otpCode: '999999',
      ttlMinutes: -1,
    });
    const expired = await consumeOrFailPasswordResetOtp(user.email, '999999');
    assert.equal(expired.ok, false);
    if (!expired.ok) assert.equal(expired.reason, 'expired');
  });
});
