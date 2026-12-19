import { hasPermission, type Permission } from '@autoweb/core';

export interface WorkflowRule<TState extends string> {
  to: TState;
  label: string;
  requiredPermission: Permission;
}

export interface WorkflowMachine<TState extends string> {
  id: string;
  initialState: TState;
  states: readonly TState[];
  transitions: Record<TState, readonly WorkflowRule<TState>[]>;
}

export type TransitionResult<TState extends string> =
  | { allowed: true; nextState: TState; label: string }
  | { allowed: false; reason: string; statusCode: 400 | 403 };

export function getAvailableTransitions<TState extends string>(
  machine: WorkflowMachine<TState>,
  currentState: TState,
  actorPermissions: readonly Permission[]
): WorkflowRule<TState>[] {
  const rules = machine.transitions[currentState] ?? [];
  return rules.filter((rule) =>
    hasPermission(actorPermissions, rule.requiredPermission)
  );
}

export function transition<TState extends string>(params: {
  machine: WorkflowMachine<TState>;
  currentState: TState;
  targetState: TState;
  actorPermissions: readonly Permission[];
}): TransitionResult<TState> {
  const { machine, currentState, targetState, actorPermissions } = params;
  const rules = machine.transitions[currentState] ?? [];
  const rule = rules.find((item) => item.to === targetState);

  if (!rule) {
    return {
      allowed: false,
      statusCode: 400,
      reason: `Transition from "${currentState}" to "${targetState}" is not allowed in "${machine.id}".`,
    };
  }

  if (!hasPermission(actorPermissions, rule.requiredPermission)) {
    return {
      allowed: false,
      statusCode: 403,
      reason: `Missing permission "${rule.requiredPermission}" to move "${machine.id}" to "${targetState}".`,
    };
  }

  return { allowed: true, nextState: rule.to, label: rule.label };
}
