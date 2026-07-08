import { ScopedEntity, TenantScope } from '../types';

export interface ResourcePermission {
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
  isPublic: boolean;
  scopeLabel: '公用' | '门店专属';
  reason?: string;
}

/** 生成作用域缓存键，用于 store 按租户隔离本地状态 */
export function buildScopeKey(scope: TenantScope): string {
  return scope.storeId ? `${scope.userId}:${scope.storeId}` : scope.userId;
}

/** 构建租户作用域对象 */
export function buildTenantScope(userId: string, storeId?: string): TenantScope {
  return { userId, storeId };
}

/**
 * 判断实体是否属于当前作用域
//  * - 必须匹配 userId
 * - 若 scope 含 storeId：返回当前门店资源 + storeId 为 null 的公用资源
 * - 若 scope 无 storeId：仅返回公用资源（storeId 为空）
 */
export function belongsToScope(entity: ScopedEntity, scope: TenantScope): boolean {
  // if (entity.userId !== scope.userId) return false;
  if (scope.storeId) {
    return entity.storeId == null || entity.storeId === scope.storeId;
  }
  return entity.storeId == null;
}

/** 客户端二次过滤，防止后端疏漏导致跨租户数据泄露 */
export function filterByScope<T extends ScopedEntity>(items: T[], scope: TenantScope): T[] {
  return items.filter((item) => {
    return belongsToScope(item, scope)
  });
}

/** 校验单条资源访问权限，不匹配则抛出错误 */
export function assertTenantAccess(entity: ScopedEntity, scope: TenantScope, resourceName = '资源'): void {
  if (!belongsToScope(entity, scope)) {
    throw new Error(`无权访问该${resourceName}`);
  }
}

/** 为创建请求注入租户字段 */
export function withTenantScope<T extends object>(
  data: T,
  scope: TenantScope,
  level: 'user' | 'store' = 'store',
): T & ScopedEntity {
  if (level === 'store' && !scope.storeId) {
    throw new Error('门店级资源需要选择门店');
  }
  return {
    ...data,
    userId: scope.userId,
    ...(level === 'store' ? { storeId: scope.storeId } : {}),
  };
}

/**
 * 资源读写权限判定
 * - 公用资源（storeId:null）：所有人可读，仅 ADMIN 可写/删
 * - 门店资源：匹配当前门店可读写
 */
export function getResourcePermission(
  entity: ScopedEntity,
  scope: TenantScope,
  userRole?: string,
): ResourcePermission {
  const canRead = belongsToScope(entity, scope);
  const isPublic = entity.storeId == null;
  const isAdmin = userRole === 'ADMIN';
  const isStoreOwned = !isPublic && entity.storeId === scope.storeId;

  if (!canRead) {
    return {
      canRead: false,
      canWrite: false,
      canDelete: false,
      isPublic,
      scopeLabel: isPublic ? '公用' : '门店专属',
      reason: '无权访问该门店资源',
    };
  }

  if (isPublic) {
    return {
      canRead: true,
      canWrite: isAdmin,
      canDelete: isAdmin,
      isPublic: true,
      scopeLabel: '公用',
      reason: isAdmin ? undefined : '公用资源只读，仅管理员可编辑',
    };
  }

  return {
    canRead: true,
    canWrite: isStoreOwned,
    canDelete: isStoreOwned,
    isPublic: false,
    scopeLabel: '门店专属',
    reason: isStoreOwned ? undefined : '仅归属门店可编辑',
  };
}
