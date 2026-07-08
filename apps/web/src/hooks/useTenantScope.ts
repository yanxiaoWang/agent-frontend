import { useMemo } from 'react';
import { useAuthStore } from '@/src/store/auth';
import { useStoreStore } from '@/src/store/store';
import { TenantScope, buildTenantScope } from '@agent/shared';

/**
 * 聚合 auth + store 上下文，为各业务模块提供统一的租户作用域。
 *
 * 用法：
 *   const { scope, isReady, storeName } = useTenantScope();
 *   if (!isReady) return <Loading />;
 */
export function useTenantScope() {
  const user = useAuthStore((s) => s.user);
  const currentStore = useStoreStore((s) => s.currentStore);

  const scope = useMemo<TenantScope | null>(() => {
    if (!user?.id) return null;
    return buildTenantScope(user.id, currentStore?.id);
  }, [user?.id, currentStore?.id]);

  return {
    scope,
    userId: user?.id ?? '',
    storeId: currentStore?.id,
    storeName: currentStore?.name,
    userRole: user?.role,
    isReady: Boolean(scope?.userId),
    /** 门店级资源是否可操作（需已选门店） */
    canAccessStoreResources: Boolean(scope?.userId && scope?.storeId),
  };
}
