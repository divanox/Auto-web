export const PERMISSIONS = [
  'site:read',
  'site:theme',
  'site:navigation',
  'site:settings',
  'site:delete',
  'pages:read',
  'pages:write',
  'pages:publish',
  'collections:read',
  'collections:write',
  'collections:delete',
  'inquiries:read',
  'inquiries:manage',
  'users:manage',
  'audit:read',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export interface PermissionGroup {
  label: string;
  items: Array<{ key: Permission; label: string }>;
}

export const PERMISSION_GROUPS: readonly PermissionGroup[] = [
  {
    label: 'Site & Branding',
    items: [
      { key: 'site:read', label: 'View Site Config' },
      { key: 'site:theme', label: 'Edit Theme Colors & Radius' },
      { key: 'site:navigation', label: 'Edit Navbar & Footer' },
      { key: 'site:settings', label: 'Edit Brand, Contacts & SEO' },
      { key: 'site:delete', label: 'Delete Site' },
    ],
  },
  {
    label: 'Pages & Workflow',
    items: [
      { key: 'pages:read', label: 'View Pages & Drafts' },
      { key: 'pages:write', label: 'Edit Drafts & Sections' },
      { key: 'pages:publish', label: 'Approve & Publish Live' },
    ],
  },
  {
    label: 'Dynamic Collections',
    items: [
      { key: 'collections:read', label: 'View Records' },
      { key: 'collections:write', label: 'Create & Edit Records' },
      { key: 'collections:delete', label: 'Delete Records' },
    ],
  },
  {
    label: 'Leads & Inquiries',
    items: [
      { key: 'inquiries:read', label: 'View Inquiries' },
      { key: 'inquiries:manage', label: 'Update Lead Pipeline' },
    ],
  },
  {
    label: 'Governance',
    items: [
      { key: 'users:manage', label: 'Manage Team & Roles' },
      { key: 'audit:read', label: 'View Audit Log' },
    ],
  },
];

export const SYSTEM_ROLE_KEYS = [
  'owner',
  'admin',
  'editor',
  'reviewer',
  'viewer',
] as const;

export type SystemRoleKey = (typeof SYSTEM_ROLE_KEYS)[number];

/**
 * Numeric privilege rank used to prevent lower-hierarchy members from viewing,
 * modifying, or escalating to higher-hierarchy accounts.
 */
export const ROLE_HIERARCHY_RANK: Record<SystemRoleKey, number> = {
  viewer: 1,
  editor: 2,
  reviewer: 3,
  admin: 4,
  owner: 5,
};

export const DEFAULT_ROLE_PERMISSIONS: Record<SystemRoleKey, readonly Permission[]> = {
  owner: [...PERMISSIONS],
  admin: PERMISSIONS.filter((p) => p !== 'site:delete'),
  editor: [
    'site:read',
    'pages:read',
    'pages:write',
    'collections:read',
    'collections:write',
    'inquiries:read',
  ],
  reviewer: [
    'site:read',
    'pages:read',
    'pages:publish',
    'collections:read',
    'inquiries:read',
    'inquiries:manage',
    'audit:read',
  ],
  viewer: ['site:read', 'pages:read', 'collections:read', 'inquiries:read'],
};

export const ROLE_DESCRIPTIONS: Record<SystemRoleKey, string> = {
  owner: 'Full control over site settings, members, content, publishing, and deletion.',
  admin: 'Manages theme, navigation, settings, pages, collections, inquiries, and team roles.',
  editor: 'Edits draft pages, sections, and collections. Submits changes for review.',
  reviewer: 'Reviews and publishes pages, manages inquiry pipeline, and inspects audit logs.',
  viewer: 'Read-only access to site configuration, pages, collections, and inquiries.',
};
