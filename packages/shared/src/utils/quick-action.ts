import {
  QuickAction,
  QuickActionBundle,
  QuickActionGroup,
  UserQuickActionPreference,
} from '../types/quick-action';

export function normalizeQuickActionList(raw: unknown): QuickAction[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as QuickAction[];
  const obj = raw as { data?: QuickAction[]; actions?: QuickAction[] };
  if (Array.isArray(obj.actions)) return obj.actions;
  if (Array.isArray(obj.data)) return obj.data;
  return [];
}

export function normalizeQuickActionBundle(raw: unknown): QuickActionBundle {
  if (!raw || typeof raw !== 'object') {
    return { actions: [] };
  }
  const data = raw as Record<string, unknown>;
  const nested = data.data as Record<string, unknown> | undefined;
  const source = nested ?? data;

  return {
    actions: normalizeQuickActionList(source.actions ?? source),
    groups: Array.isArray(source.groups) ? (source.groups as QuickActionGroup[]) : undefined,
    preferences: source.preferences as UserQuickActionPreference | undefined,
  };
}

/** 过滤启用项 */
export function filterActiveQuickActions(actions: QuickAction[]): QuickAction[] {
  return actions.filter((a) => a.isActive !== false);
}

/** 应用用户偏好：隐藏 + 自定义排序 */
export function applyQuickActionPreferences(
  actions: QuickAction[],
  preferences?: UserQuickActionPreference,
): QuickAction[] {
  const hidden = new Set(preferences?.hiddenActionIds ?? []);
  const visible = filterActiveQuickActions(actions).filter((a) => !hidden.has(a.id));
  const customOrder = preferences?.customOrder ?? [];
  if (!customOrder.length) {
    return sortQuickActionsByDefault(visible);
  }

  const orderMap = new Map(customOrder.map((id, index) => [id, index]));
  return [...visible].sort((a, b) => {
    const aOrder = orderMap.has(a.id) ? orderMap.get(a.id)! : 1000 + a.sortOrder;
    const bOrder = orderMap.has(b.id) ? orderMap.get(b.id)! : 1000 + b.sortOrder;
    return aOrder - bOrder;
  });
}

export function sortQuickActionsByDefault(actions: QuickAction[]): QuickAction[] {
  return [...actions].sort((a, b) => a.sortOrder - b.sortOrder);
}

export interface QuickActionGroupView {
  group: QuickActionGroup | null;
  actions: QuickAction[];
}

export function groupQuickActions(
  actions: QuickAction[],
  groups: QuickActionGroup[] = [],
): QuickActionGroupView[] {
  const groupMap = new Map(groups.map((g) => [g.id, g]));
  const buckets = new Map<string, QuickAction[]>();

  for (const action of actions) {
    const key = action.groupId || '__ungrouped__';
    const list = buckets.get(key) ?? [];
    list.push(action);
    buckets.set(key, list);
  }

  const views: QuickActionGroupView[] = [];

  const sortedGroups = [...groups].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const group of sortedGroups) {
    const items = buckets.get(group.id);
    if (items?.length) {
      views.push({ group, actions: sortQuickActionsByDefault(items) });
      buckets.delete(group.id);
    }
  }

  const ungrouped = buckets.get('__ungrouped__');
  if (ungrouped?.length) {
    views.push({
      group: null,
      actions: sortQuickActionsByDefault(ungrouped),
    });
  }

  for (const [groupId, items] of buckets) {
    if (groupId === '__ungrouped__') continue;
    views.push({
      group: groupMap.get(groupId) ?? { id: groupId, name: items[0]?.groupName || '未命名分组', sortOrder: 999 },
      actions: sortQuickActionsByDefault(items),
    });
  }

  return views;
}

export function getQuickActionSendText(action: QuickAction): string {
  if (action.actionType === 'MESSAGE') {
    return action.message || action.label || action.name;
  }
  return action.label || action.name;
}
