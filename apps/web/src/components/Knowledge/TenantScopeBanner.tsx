import { Store } from 'lucide-react';

interface TenantScopeBannerProps {
  storeName?: string;
  canAccessStoreResources: boolean;
}

/**
 * 展示当前门店级数据隔离上下文
 */
export default function TenantScopeBanner({
  storeName,
  canAccessStoreResources,
}: TenantScopeBannerProps) {
  if (!canAccessStoreResources) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-orange-50 border border-orange-100 rounded-xl text-sm text-orange-700">
        <Store className="w-4 h-4" />
        <span>请先在顶部选择门店，才能管理该门店的知识库数据</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-purple-50 border border-purple-100 rounded-xl text-sm text-purple-700">
      <Store className="w-4 h-4" />
      <span>
        数据隔离：<strong>{storeName}</strong> 门店专属 + 公用资源（storeId 为空）
      </span>
    </div>
  );
}
