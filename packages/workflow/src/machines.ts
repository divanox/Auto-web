import type { ContentStatus, InquiryStatus, SiteStatus } from '@autoweb/core';
import type { WorkflowMachine } from './engine.ts';

export const SITE_WORKFLOW: WorkflowMachine<SiteStatus> = {
  id: 'site-lifecycle',
  initialState: 'active',
  states: ['active', 'suspended'],
  transitions: {
    active: [
      { to: 'suspended', label: 'Suspend Website', requiredPermission: 'site:delete' },
    ],
    suspended: [
      { to: 'active', label: 'Reactivate Website', requiredPermission: 'site:delete' },
    ],
  },
};

export const PAGE_WORKFLOW: WorkflowMachine<ContentStatus> = {
  id: 'page-publishing',
  initialState: 'draft',
  states: ['draft', 'in_review', 'approved', 'published'],
  transitions: {
    draft: [
      { to: 'in_review', label: 'Submit for Review', requiredPermission: 'pages:write' },
      { to: 'published', label: 'Publish Directly', requiredPermission: 'pages:publish' },
    ],
    in_review: [
      { to: 'approved', label: 'Approve', requiredPermission: 'pages:publish' },
      { to: 'published', label: 'Approve & Publish', requiredPermission: 'pages:publish' },
      { to: 'draft', label: 'Request Changes', requiredPermission: 'pages:publish' },
    ],
    approved: [
      { to: 'published', label: 'Publish Live', requiredPermission: 'pages:publish' },
      { to: 'draft', label: 'Return to Draft', requiredPermission: 'pages:write' },
    ],
    published: [
      { to: 'draft', label: 'Unpublish to Draft', requiredPermission: 'pages:publish' },
    ],
  },
};

export const INQUIRY_WORKFLOW: WorkflowMachine<InquiryStatus> = {
  id: 'inquiry-pipeline',
  initialState: 'new',
  states: ['new', 'contacted', 'qualified', 'proposal', 'closed'],
  transitions: {
    new: [
      { to: 'contacted', label: 'Mark Contacted', requiredPermission: 'inquiries:manage' },
      { to: 'closed', label: 'Close', requiredPermission: 'inquiries:manage' },
    ],
    contacted: [
      { to: 'qualified', label: 'Qualify Lead', requiredPermission: 'inquiries:manage' },
      { to: 'closed', label: 'Close', requiredPermission: 'inquiries:manage' },
    ],
    qualified: [
      { to: 'proposal', label: 'Proposal Sent', requiredPermission: 'inquiries:manage' },
      { to: 'closed', label: 'Close', requiredPermission: 'inquiries:manage' },
    ],
    proposal: [
      { to: 'closed', label: 'Close', requiredPermission: 'inquiries:manage' },
      { to: 'qualified', label: 'Re-open', requiredPermission: 'inquiries:manage' },
    ],
    closed: [
      { to: 'new', label: 'Re-open', requiredPermission: 'inquiries:manage' },
    ],
  },
};
