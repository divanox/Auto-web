import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_ROLE_PERMISSIONS } from '@autoweb/core';
import {
  INQUIRY_WORKFLOW,
  PAGE_WORKFLOW,
  SITE_WORKFLOW,
  getAvailableTransitions,
  transition,
} from '../src/index.ts';

describe('@autoweb/workflow state machine', () => {
  it('allows editor to submit draft for review but blocks publishing', () => {
    const submit = transition({
      machine: PAGE_WORKFLOW,
      currentState: 'draft',
      targetState: 'in_review',
      actorPermissions: DEFAULT_ROLE_PERMISSIONS.editor,
    });
    assert.equal(submit.allowed, true);

    const publish = transition({
      machine: PAGE_WORKFLOW,
      currentState: 'in_review',
      targetState: 'published',
      actorPermissions: DEFAULT_ROLE_PERMISSIONS.editor,
    });
    assert.equal(publish.allowed, false);
    if (!publish.allowed) assert.equal(publish.statusCode, 403);
  });

  it('allows reviewer to approve and publish in_review pages', () => {
    const publish = transition({
      machine: PAGE_WORKFLOW,
      currentState: 'in_review',
      targetState: 'published',
      actorPermissions: DEFAULT_ROLE_PERMISSIONS.reviewer,
    });
    assert.equal(publish.allowed, true);
    if (publish.allowed) assert.equal(publish.nextState, 'published');
  });

  it('rejects invalid transitions and filters available actions by permission', () => {
    const invalid = transition({
      machine: INQUIRY_WORKFLOW,
      currentState: 'new',
      targetState: 'proposal',
      actorPermissions: DEFAULT_ROLE_PERMISSIONS.admin,
    });
    assert.equal(invalid.allowed, false);
    if (!invalid.allowed) assert.equal(invalid.statusCode, 400);

    const editorActions = getAvailableTransitions(
      PAGE_WORKFLOW,
      'draft',
      DEFAULT_ROLE_PERMISSIONS.editor
    );
    assert.deepEqual(
      editorActions.map((a) => a.to),
      ['in_review']
    );
  });

  it('controls site suspend and reactivate lifecycle via SITE_WORKFLOW', () => {
    const blocked = transition({
      machine: SITE_WORKFLOW,
      currentState: 'active',
      targetState: 'suspended',
      actorPermissions: DEFAULT_ROLE_PERMISSIONS.admin,
    });
    assert.equal(blocked.allowed, false);
    if (!blocked.allowed) assert.equal(blocked.statusCode, 403);

    const suspend = transition({
      machine: SITE_WORKFLOW,
      currentState: 'active',
      targetState: 'suspended',
      actorPermissions: DEFAULT_ROLE_PERMISSIONS.owner,
    });
    assert.equal(suspend.allowed, true);
    if (suspend.allowed) assert.equal(suspend.nextState, 'suspended');

    const reactivate = transition({
      machine: SITE_WORKFLOW,
      currentState: 'suspended',
      targetState: 'active',
      actorPermissions: DEFAULT_ROLE_PERMISSIONS.owner,
    });
    assert.equal(reactivate.allowed, true);
    if (reactivate.allowed) assert.equal(reactivate.nextState, 'active');
  });
});
