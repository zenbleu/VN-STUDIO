import type {
  ConditionExpression,
  ConditionOperator,
  StoryVariable,
  VariableMutation,
} from '../types/project';

export type VariableStateMap = Record<string, string | number | boolean>;

export const OPERATOR_LABELS: Record<ConditionOperator, string> = {
  eq: 'equals',
  neq: 'does not equal',
  gt: 'is greater than',
  gte: 'is greater than or equal to',
  lt: 'is less than',
  lte: 'is less than or equal to',
  contains: 'contains',
};

export function createInitialVariableState(variables: StoryVariable[]): VariableStateMap {
  const state: VariableStateMap = {};
  for (const v of variables) {
    state[v.id] = v.initialValue;
  }
  return state;
}

export function evaluateCondition(
  condition: ConditionExpression | undefined,
  state: VariableStateMap,
  variables: StoryVariable[],
): boolean {
  if (!condition || !condition.variableId) return true;
  const def = variables.find((v) => v.id === condition.variableId);
  if (!def) return false;
  const current = state[condition.variableId] ?? def.initialValue;
  const target = condition.value;

  if (def.type === 'number') {
    const a = Number(current);
    const b = Number(target);
    if (Number.isNaN(a) || Number.isNaN(b)) return false;
    switch (condition.operator) {
      case 'eq':
        return a === b;
      case 'neq':
        return a !== b;
      case 'gt':
        return a > b;
      case 'gte':
        return a >= b;
      case 'lt':
        return a < b;
      case 'lte':
        return a <= b;
      case 'contains':
        return String(a).includes(String(b));
    }
  }

  if (def.type === 'boolean') {
    const a = current === true || String(current).toLowerCase() === 'true';
    const b = target === true || String(target).toLowerCase() === 'true';
    switch (condition.operator) {
      case 'eq':
        return a === b;
      case 'neq':
        return a !== b;
      default:
        return a === b;
    }
  }

  const a = String(current ?? '').toLowerCase();
  const b = String(target ?? '').toLowerCase();
  switch (condition.operator) {
    case 'eq':
      return a === b;
    case 'neq':
      return a !== b;
    case 'contains':
      return a.includes(b);
    default:
      return a === b;
  }
}

export function applyVariableMutation(
  mutation: VariableMutation,
  state: VariableStateMap,
  variables: StoryVariable[],
): VariableStateMap {
  const def = variables.find((v) => v.id === mutation.variableId);
  if (!def) return state;

  const next: VariableStateMap = { ...state };
  const current = next[mutation.variableId] ?? def.initialValue;

  if (def.type === 'number') {
    const base = Number(current) || 0;
    const val = Number(mutation.value) || 0;
    if (mutation.operation === 'set') next[mutation.variableId] = val;
    else if (mutation.operation === 'add') next[mutation.variableId] = base + val;
    else if (mutation.operation === 'subtract') next[mutation.variableId] = base - val;
    else next[mutation.variableId] = base;
    return next;
  }

  if (def.type === 'boolean') {
    const curBool = current === true || String(current).toLowerCase() === 'true';
    if (mutation.operation === 'toggle') next[mutation.variableId] = !curBool;
    else next[mutation.variableId] = mutation.value === true || String(mutation.value).toLowerCase() === 'true';
    return next;
  }

  if (mutation.operation === 'set') next[mutation.variableId] = String(mutation.value ?? '');
  else if (mutation.operation === 'add') next[mutation.variableId] = `${String(current ?? '')}${String(mutation.value ?? '')}`;
  return next;
}
