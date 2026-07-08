'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  QuickAction,
  QuickActionGroup,
  UserQuickActionPreference,
  quickActionApi,
  applyQuickActionPreferences,
  groupQuickActions,
  getQuickActionSendText,
  QuickActionGroupView,
} from '@agent/shared';

interface UseQuickActionsOptions {
  storeId?: string;
  userId?: string;
  maxDisplay?: number;
}

export function useQuickActions({ storeId, userId, maxDisplay = 8 }: UseQuickActionsOptions) {
  const [actions, setActions] = useState<QuickAction[]>([]);
  const [groups, setGroups] = useState<QuickActionGroup[]>([]);
  const [preferences, setPreferences] = useState<UserQuickActionPreference | undefined>();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await quickActionApi.getBundle({
        storeId,
        userId,
        includeBadges: true,
        includeGroups: true,
        includePreferences: Boolean(userId),
      });
      if (response.success && response.data) {
        setActions(response.data.actions);
        setGroups(response.data.groups ?? []);
        setPreferences(response.data.preferences);
      } else {
        setError(response.message || '加载快捷按钮失败');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载快捷按钮失败');
    } finally {
      setIsLoading(false);
    }
  }, [storeId, userId]);

  useEffect(() => {
    load();
  }, [load]);

  const displayActions = useMemo(
    () => applyQuickActionPreferences(actions, preferences).slice(0, maxDisplay),
    [actions, preferences, maxDisplay],
  );

  const groupedViews: QuickActionGroupView[] = useMemo(
    () => groupQuickActions(displayActions, groups),
    [displayActions, groups],
  );

  const executeAction = useCallback(async (
    action: QuickAction,
    onSendMessage: (text: string) => void | Promise<void>,
  ) => {
    if (action.actionType === 'MESSAGE') {
      await onSendMessage(getQuickActionSendText(action));
      return;
    }

    try {
      const response = await quickActionApi.executeQuickAction(action.key, storeId, action.parameters);
      if (action.actionType === 'SKILL' || action.actionType === 'WORKFLOW') {
        const text = typeof response.data === 'string'
          ? response.data
          : (response.data as { message?: string })?.message;
        if (text) {
          await onSendMessage(text);
          return;
        }
      }
      await onSendMessage(getQuickActionSendText(action));
    } catch {
      await onSendMessage(getQuickActionSendText(action));
    }
  }, [storeId]);

  const savePreferences = useCallback(async (next: Partial<UserQuickActionPreference>) => {
    if (!userId) return;
    const response = await quickActionApi.savePreferences({
      userId,
      storeId,
      hiddenActionIds: next.hiddenActionIds ?? preferences?.hiddenActionIds ?? [],
      customOrder: next.customOrder ?? preferences?.customOrder ?? [],
      collapsedGroupIds: next.collapsedGroupIds ?? preferences?.collapsedGroupIds ?? [],
    });
    if (response.success && response.data) {
      setPreferences(response.data);
    }
    return response;
  }, [userId, storeId, preferences]);

  return {
    actions,
    groups,
    preferences,
    displayActions,
    groupedViews,
    isLoading,
    error,
    reload: load,
    executeAction,
    savePreferences,
  };
}
