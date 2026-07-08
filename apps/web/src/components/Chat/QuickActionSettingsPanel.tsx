'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ActionType,
  CreateQuickActionDto,
  QuickAction,
  QuickActionBadgeSource,
  QuickActionGroup,
  QuickActionGroupView,
  quickActionApi,
  applyQuickActionPreferences,
  groupQuickActions,
} from '@agent/shared';
import { GripVertical, Plus, Trash2, Save, RefreshCw, Loader2 } from 'lucide-react';

const BADGE_SOURCES: { value: QuickActionBadgeSource; label: string }[] = [
  { value: 'none', label: '无角标' },
  { value: 'todo', label: '待办' },
  { value: 'workorder', label: '工单' },
  { value: 'review', label: '差评' },
  { value: 'invoice', label: '发票' },
  { value: 'custom', label: '自定义' },
];

const ACTION_TYPES: { value: ActionType; label: string }[] = [
  { value: 'MESSAGE', label: '发送预置问题' },
  { value: 'SKILL', label: '调用技能' },
  { value: 'WORKFLOW', label: '调用工作流' },
];

const emptyForm = (storeId?: string): CreateQuickActionDto => ({
  name: '',
  key: '',
  label: '',
  icon: 'sparkles',
  color: 'purple',
  actionType: 'MESSAGE',
  message: '',
  presetQuestions: [],
  sortOrder: 0,
  isActive: true,
  storeId,
  badgeSource: 'none',
});

interface QuickActionSettingsPanelProps {
  storeId?: string;
  userId?: string;
  canManage?: boolean;
}

export default function QuickActionSettingsPanel({
  storeId,
  userId,
  canManage = false,
}: QuickActionSettingsPanelProps) {
  const [actions, setActions] = useState<QuickAction[]>([]);
  const [groups, setGroups] = useState<QuickActionGroup[]>([]);
  const [customOrder, setCustomOrder] = useState<string[]>([]);
  const [form, setForm] = useState<CreateQuickActionDto>(emptyForm(storeId));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [presetInput, setPresetInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => {
    setIsLoading(true);
    try {
      const response = await quickActionApi.getBundle({
        storeId,
        userId,
        includeBadges: true,
        includeGroups: true,
        includePreferences: true,
      });
      if (response.success && response.data) {
        setActions(response.data.actions);
        setGroups(response.data.groups ?? []);
        setCustomOrder(response.data.preferences?.customOrder ?? []);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [storeId, userId]);

  const groupedViews: QuickActionGroupView[] = useMemo(() => {
    const ordered = customOrder.length
      ? [...actions].sort((a, b) => {
          const ai = customOrder.indexOf(a.id);
          const bi = customOrder.indexOf(b.id);
          return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
        })
      : actions;
    return groupQuickActions(applyQuickActionPreferences(ordered), groups);
  }, [actions, groups, customOrder]);

  const resetForm = () => {
    setForm(emptyForm(storeId));
    setEditingId(null);
    setPresetInput('');
  };

  const handleSaveAction = async () => {
    if (!canManage || !form.label.trim() || !form.key.trim()) return;
    setIsSaving(true);
    try {
      const payload: CreateQuickActionDto = {
        ...form,
        presetQuestions: form.presetQuestions?.filter(Boolean),
        message: form.actionType === 'MESSAGE' ? form.message : undefined,
      };
      if (editingId) {
        await quickActionApi.updateQuickAction(editingId, payload);
      } else {
        await quickActionApi.createQuickAction(payload);
      }
      await load();
      resetForm();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canManage || !confirm('确定删除该快捷按钮？')) return;
    await quickActionApi.deleteQuickAction(id);
    await load();
  };

  const handleEdit = (action: QuickAction) => {
    setEditingId(action.id);
    setForm({
      name: action.name,
      key: action.key,
      label: action.label,
      icon: action.icon,
      color: action.color,
      actionType: action.actionType,
      message: action.message,
      presetQuestions: action.presetQuestions ?? [],
      skillKey: action.skillKey,
      workflowKey: action.workflowKey,
      parameters: action.parameters,
      sortOrder: action.sortOrder,
      isActive: action.isActive,
      storeId: action.storeId,
      groupId: action.groupId,
      badgeSource: action.badgeSource ?? 'none',
      badgeParams: action.badgeParams,
    });
  };

  const moveAction = (id: string, direction: -1 | 1) => {
    const ids = actions.map((a) => a.id);
    const order = customOrder.length ? [...customOrder] : ids;
    const index = order.indexOf(id);
    if (index < 0) return;
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    [order[index], order[target]] = [order[target], order[index]];
    setCustomOrder(order);
  };

  const saveOrder = async () => {
    if (!customOrder.length) return;
    setIsSaving(true);
    try {
      if (canManage) {
        await quickActionApi.reorderQuickActions({ storeId, orderedIds: customOrder });
      }
      if (userId) {
        await quickActionApi.savePreferences({ userId, storeId, customOrder });
      }
      await load();
    } finally {
      setIsSaving(false);
    }
  };

  const addPresetQuestion = () => {
    const q = presetInput.trim();
    if (!q) return;
    setForm((prev) => ({
      ...prev,
      presetQuestions: [...(prev.presetQuestions ?? []), q],
    }));
    setPresetInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">聊天快捷按钮</h3>
          <p className="text-sm text-gray-500 mt-1">
            增删按钮、修改预置问题、配置待办角标；支持分组与用户自定义排序
          </p>
        </div>
        <button
          onClick={load}
          disabled={isLoading}
          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          刷新
        </button>
      </div>

      {canManage && (
        <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/50 space-y-4">
          <h4 className="text-sm font-medium text-gray-800">{editingId ? '编辑按钮' : '新增按钮'}</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              className="px-3 py-2 border rounded-lg text-sm"
              placeholder="显示名称 label"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value, name: e.target.value })}
            />
            <input
              className="px-3 py-2 border rounded-lg text-sm font-mono"
              placeholder="唯一 key（如 pending_reviews）"
              value={form.key}
              onChange={(e) => setForm({ ...form, key: e.target.value })}
            />
            <select
              className="px-3 py-2 border rounded-lg text-sm"
              value={form.actionType}
              onChange={(e) => setForm({ ...form, actionType: e.target.value as ActionType })}
            >
              {ACTION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <select
              className="px-3 py-2 border rounded-lg text-sm"
              value={form.badgeSource ?? 'none'}
              onChange={(e) => setForm({ ...form, badgeSource: e.target.value as QuickActionBadgeSource })}
            >
              {BADGE_SOURCES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <select
              className="px-3 py-2 border rounded-lg text-sm"
              value={form.groupId ?? ''}
              onChange={(e) => setForm({ ...form, groupId: e.target.value || undefined })}
            >
              <option value="">无分组</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
            <input
              type="number"
              className="px-3 py-2 border rounded-lg text-sm"
              placeholder="排序 sortOrder"
              value={form.sortOrder ?? 0}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
            />
          </div>

          {form.actionType === 'MESSAGE' && (
            <textarea
              className="w-full px-3 py-2 border rounded-lg text-sm"
              rows={2}
              placeholder="点击后发送的预置问题 message"
              value={form.message ?? ''}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          )}

          <div>
            <label className="text-xs text-gray-500 mb-1 block">猜你想问 · 预置问题列表</label>
            <div className="flex gap-2 mb-2">
              <input
                className="flex-1 px-3 py-2 border rounded-lg text-sm"
                placeholder="输入预置问题后回车添加"
                value={presetInput}
                onChange={(e) => setPresetInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addPresetQuestion())}
              />
              <button onClick={addPresetQuestion} className="px-3 py-2 text-sm border rounded-lg hover:bg-white">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(form.presetQuestions ?? []).map((q, i) => (
                <span key={`${q}-${i}`} className="inline-flex items-center gap-1 px-2 py-1 bg-white border rounded-full text-xs">
                  {q}
                  <button
                    onClick={() => setForm({
                      ...form,
                      presetQuestions: form.presetQuestions?.filter((_, idx) => idx !== i),
                    })}
                    className="text-gray-400 hover:text-red-500"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleSaveAction}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {editingId ? '保存修改' : '新增按钮'}
            </button>
            {editingId && (
              <button onClick={resetForm} className="px-4 py-2 text-sm border rounded-lg hover:bg-white">
                取消
              </button>
            )}
          </div>
        </div>
      )}

      <div className="border border-gray-100 rounded-xl overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">按钮列表（可拖拽排序）</span>
          <button
            onClick={saveOrder}
            disabled={isSaving || !customOrder.length}
            className="text-xs text-purple-600 hover:text-purple-700 disabled:opacity-40"
          >
            保存排序
          </button>
        </div>
        <div className="divide-y">
          {groupedViews.flatMap((view) => view.actions).map((action) => (
            <div key={action.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/50">
              <div className="flex flex-col gap-0.5">
                <button onClick={() => moveAction(action.id, -1)} className="text-gray-300 hover:text-gray-500 text-xs">▲</button>
                <GripVertical className="w-4 h-4 text-gray-300" />
                <button onClick={() => moveAction(action.id, 1)} className="text-gray-300 hover:text-gray-500 text-xs">▼</button>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-gray-900">{action.label}</span>
                  {action.badgeCount != null && action.badgeCount > 0 && (
                    <span className="px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded-full">{action.badgeCount}</span>
                  )}
                  <span className="text-[10px] text-gray-400 font-mono">{action.key}</span>
                </div>
                <p className="text-xs text-gray-500 truncate">
                  {action.groupName || '未分组'} · {action.actionType}
                  {action.message ? ` · ${action.message}` : ''}
                </p>
              </div>
              {canManage && (
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => handleEdit(action)} className="text-xs text-purple-600 hover:underline">编辑</button>
                  <button onClick={() => handleDelete(action.id)} className="text-red-500 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
          {!actions.length && !isLoading && (
            <p className="text-sm text-gray-400 text-center py-8">暂无快捷按钮配置</p>
          )}
        </div>
      </div>
    </div>
  );
}
