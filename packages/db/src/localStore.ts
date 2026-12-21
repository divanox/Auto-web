import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AuditLogRecord,
  CollectionDefRecord,
  CollectionItemRecord,
  InquiryRecord,
  MembershipRecord,
  PageRecord,
  PageSectionRecord,
  PasswordResetOtpRecord,
  SiteRecord,
  UserRecord,
} from '@autoweb/core';

export interface LocalStoreData {
  sites: SiteRecord[];
  pages: PageRecord[];
  sections: PageSectionRecord[];
  collections: CollectionDefRecord[];
  collectionItems: CollectionItemRecord[];
  inquiries: InquiryRecord[];
  users: UserRecord[];
  memberships: MembershipRecord[];
  auditLogs: AuditLogRecord[];
  passwordResetOtps: PasswordResetOtpRecord[];
}

export function createId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

function emptyData(): LocalStoreData {
  return {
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
}

export function getStoreFilePath(): string {
  if (process.env.AUTOWEB_DATA_FILE) {
    return path.resolve(process.env.AUTOWEB_DATA_FILE);
  }
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'autoweb-data', 'autoweb-db.json');
  }
  return path.resolve(process.cwd(), '.data', 'autoweb-db.json');
}

export function readLocalStore(): LocalStoreData {
  const filePath = getStoreFilePath();
  if (!fs.existsSync(filePath)) {
    return emptyData();
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  return { ...emptyData(), ...(JSON.parse(raw) as Partial<LocalStoreData>) };
}

export function writeLocalStore(data: LocalStoreData): void {
  const filePath = getStoreFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}
