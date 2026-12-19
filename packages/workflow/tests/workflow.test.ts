import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_ROLE_PERMISSIONS } from '@autoweb/core';
import {
  INQUIRY_WORKFLOW,
  PAGE_WORKFLOW,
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
});
