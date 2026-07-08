import { useState } from 'react';
import { Bell, User, Zap, ChevronDown, Store } from 'lucide-react';
import { useAuthStore } from '@/src/store/auth';
import { useStoreStore } from '@/src/store/store';
import { useChatStore } from '@/src/store/chat';
import { useKnowledgeStore } from '@/src/store/knowledge';
import { useModeStore } from '@/src/store/mode';
import { buildTenantScope } from '@agent/shared';
import { Store as StoreType } from '@agent/shared';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showModeSwitch?: boolean;
}

export default function Header({ title, subtitle, showModeSwitch = true }: HeaderProps) {
  const { user, stores } = useAuthStore();
  const { currentStore, switchStore } = useStoreStore();
  const { mode, setMode } = useModeStore();
  const [showStoreDropdown, setShowStoreDropdown] = useState(false);

  const handleSwitchStore = (store: StoreType) => {
    switchStore(store);
    useChatStore.getState().setScopeStoreId(store.id);
    const userId = useAuthStore.getState().user?.id;
    if (userId) {
      useKnowledgeStore.getState().setScope(buildTenantScope(userId, store.id));
    }
    setShowStoreDropdown(false);
  };

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-200">
          <Zap className="w-5 h-5 text-white" />
        </div>
        <div>
          {title ? (
            <>
              <h1 className="font-semibold text-gray-900">{title}</h1>
              {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
            </>
          ) : (
            <>
              <h1 className="font-semibold text-gray-900">酒店智营AI经营助手</h1>
              <p className="text-xs text-gray-500">{currentStore?.name || '阳光大酒店'}</p>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-6">
        {stores.length > 1 && (
          <div className="relative">
            <button
              onClick={() => setShowStoreDropdown(!showStoreDropdown)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <Store className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">
                {currentStore?.name || '选择门店'}
              </span>
              <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showStoreDropdown ? 'rotate-180' : ''}`} />
            </button>
            
            {showStoreDropdown && (
              <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden">
                <div className="p-3 border-b border-gray-100">
                  <p className="text-xs font-medium text-gray-500">选择门店</p>
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {stores.map((store) => (
                    <button
                      key={store.id}
                      onClick={() => handleSwitchStore(store)}
                      className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors ${
                        currentStore?.id === store.id ? 'bg-primary-50' : ''
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        currentStore?.id === store.id 
                          ? 'bg-primary-100' 
                          : 'bg-gray-100'
                      }`}>
                        <Store className={`w-4 h-4 ${
                          currentStore?.id === store.id 
                            ? 'text-primary-600' 
                            : 'text-gray-500'
                        }`} />
                      </div>
                      <div className="flex-1 text-left">
                        <p className="text-sm font-medium text-gray-900">{store.name}</p>
                        <p className="text-xs text-gray-500">{store.address || '暂无地址'}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {showModeSwitch && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMode('business')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                mode === 'business'
                  ? 'bg-white border border-gray-200 text-gray-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              办公模式
            </button>
            <button
              onClick={() => setMode('ai')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                mode === 'ai'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-lg shadow-purple-200'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              智营助手模式
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-4">
        <button className="p-2 hover:bg-gray-100 rounded-xl transition-colors relative">
          <Bell className="w-5 h-5 text-gray-500" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
        </button>
        <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-purple-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">{user?.nickname || '管理员'}</p>
            <p className="text-xs text-gray-500">管理员头像</p>
          </div>
        </div>
      </div>
    </header>
  );
}