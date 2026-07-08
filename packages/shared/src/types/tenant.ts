/**
 * 多租户数据隔离 — 前端作用域模型
 *
 * 隔离层级：
 * - store：门店级（KnowledgeBase / Document / Prompt / Skill / ChatSession）
 * - storeId 为 null 的资源为公用，所有门店均可见
 */

export type TenantLevel = 'user' | 'store';

/** 当前请求的租户作用域，由 JWT userId + 选中的 storeId 组成 */
export interface TenantScope {
  userId: string;
  storeId?: string;
}

/** 带租户字段的实体基类；storeId 为 null 表示公用资源 */
export interface ScopedEntity {
  userId: string;
  storeId?: string | null;
}

/** 知识库列表查询参数 */
export interface KnowledgeQueryParams {
  userId: string;
  storeId?: string;
  page?: number;
  pageSize?: number;
}

/** 门店级资源查询参数（KnowledgeBase / Prompt / Skill / ChatSession） */
export interface StoreResourceQueryParams {
  userId: string;
  storeId?: string;
  page?: number;
  pageSize?: number;
}

/** @deprecated 使用 StoreResourceQueryParams */
export type UserResourceQueryParams = StoreResourceQueryParams;
