/** 聊天快速按钮 — 类型与 DTO（对齐后端 quick-action.service.ts） */

export type ActionType = 'MESSAGE' | 'SKILL' | 'WORKFLOW';

/** 角标数据来源，由后端 quick-action.service 按 key 拉取待办计数 */
export type QuickActionBadgeSource =
  | 'todo'
  | 'workorder'
  | 'review'
  | 'invoice'
  | 'none'
  | 'custom';

export interface QuickActionGroup {
  id: string;
  name: string;
  sortOrder: number;
  storeId?: string;
  isActive?: boolean;
}

export interface QuickAction {
  id: string;
  name: string;
  key: string;
  label: string;
  icon: string;
  color: string;
  actionType: ActionType;
  /** MESSAGE 类型点击后发送的预置问题 */
  message?: string;
  /** 关联「猜你想问」预置问题列表 */
  presetQuestions?: string[];
  skillKey?: string;
  workflowKey?: string;
  parameters?: Record<string, unknown>;
  sortOrder: number;
  isActive: boolean;
  storeId?: string;
  groupId?: string;
  /** 分组名（后端可冗余返回，便于渲染） */
  groupName?: string;
  /** 角标数据源 key，后端据此查询待办数 */
  badgeSource?: QuickActionBadgeSource;
  /** 运行时角标计数（includeBadges=true 时由后端填充） */
  badgeCount?: number;
  badgeParams?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateQuickActionDto {
  name: string;
  key: string;
  label: string;
  icon?: string;
  color?: string;
  actionType: ActionType;
  message?: string;
  presetQuestions?: string[];
  skillKey?: string;
  workflowKey?: string;
  parameters?: Record<string, unknown>;
  sortOrder?: number;
  isActive?: boolean;
  storeId?: string;
  groupId?: string;
  badgeSource?: QuickActionBadgeSource;
  badgeParams?: Record<string, unknown>;
}

export type UpdateQuickActionDto = Partial<CreateQuickActionDto>;

/** 用户快捷按钮偏好（数据库存储） */
export interface UserQuickActionPreference {
  userId: string;
  storeId?: string;
  /** 用户隐藏的按钮 id */
  hiddenActionIds: string[];
  /** 用户自定义排序（action id 列表，未列出的按默认 sortOrder） */
  customOrder: string[];
  /** 折叠的分组 id */
  collapsedGroupIds: string[];
  updatedAt?: Date;
}

export interface SaveQuickActionPreferenceDto {
  userId: string;
  storeId?: string;
  hiddenActionIds?: string[];
  customOrder?: string[];
  collapsedGroupIds?: string[];
}

export interface ReorderQuickActionsDto {
  storeId?: string;
  orderedIds: string[];
}

export interface QuickActionQueryParams {
  storeId?: string;
  userId?: string;
  page?: number;
  pageSize?: number;
  includeBadges?: boolean;
  includeGroups?: boolean;
  includePreferences?: boolean;
}

export interface QuickActionBundle {
  actions: QuickAction[];
  groups?: QuickActionGroup[];
  preferences?: UserQuickActionPreference;
}
