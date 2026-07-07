import { useState } from 'react';
import { 
  LayoutDashboard, 
  MessageCircle, 
  Monitor, 
  Database, 
  RefreshCw, 
  Settings, 
  ChevronLeft, 
  ChevronRight,
  LogOut,
  User,
  Calendar,
  ShoppingCart,
  Star,
  ClipboardList,
  Users,
  TrendingUp
} from 'lucide-react';
import { useAuthStore } from '@/src/store/auth';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

const menuItems = [
  { id: 'dashboard', icon: LayoutDashboard, label: '经营看板' },
  { id: 'rooms', icon: Calendar, label: '房态中心' },
  { id: 'orders', icon: ShoppingCart, label: 'OTA订单' },
  { id: 'reviews', icon: Star, label: '评价管理' },
  { id: 'workorders', icon: ClipboardList, label: '工单调度' },
  { id: 'marketing', icon: Users, label: '会员营销' },
  { id: 'chat', icon: MessageCircle, label: 'AI助手' },
  { id: 'knowledge', icon: Database, label: '知识库' },
  { id: 'sync', icon: RefreshCw, label: '数据同步' },
  { id: 'settings', icon: Settings, label: '系统设置' },
];

export default function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuthStore();

  return (
    <aside 
      className={`fixed left-0 top-0 h-screen bg-white border-r border-gray-100 transition-all duration-300 z-50 shadow-sm ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          {!collapsed && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-200">
                <span className="text-white font-bold text-lg">智</span>
              </div>
              <div>
                <span className="font-semibold text-gray-900">智营助手</span>
                <p className="text-xs text-gray-500">酒店AI经营助手</p>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 hover:bg-gray-50 rounded-lg transition-colors"
          >
            {collapsed ? <ChevronRight className="w-5 h-5 text-gray-600" /> : <ChevronLeft className="w-5 h-5 text-gray-600" />}
          </button>
        </div>

        <nav className="flex-1 p-3 overflow-y-auto">
          <div className="mb-4">
            <p className="text-xs text-gray-400 px-3 mb-2 font-medium">核心业务</p>
            <ul className="space-y-1">
              {menuItems.slice(0, 6).map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                      currentPage === item.id
                        ? 'bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 font-medium shadow-sm'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <item.icon className={`w-5 h-5 flex-shrink-0 ${currentPage === item.id ? 'text-purple-600' : ''}`} />
                    {!collapsed && <span>{item.label}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="mb-4">
            <p className="text-xs text-gray-400 px-3 mb-2 font-medium">AI智能</p>
            <ul className="space-y-1">
              {menuItems.slice(6, 8).map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                      currentPage === item.id
                        ? 'bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 font-medium shadow-sm'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <item.icon className={`w-5 h-5 flex-shrink-0 ${currentPage === item.id ? 'text-purple-600' : ''}`} />
                    {!collapsed && <span>{item.label}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          
          <div>
            <p className="text-xs text-gray-400 px-3 mb-2 font-medium">系统管理</p>
            <ul className="space-y-1">
              {menuItems.slice(8).map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                      currentPage === item.id
                        ? 'bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 font-medium shadow-sm'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <item.icon className={`w-5 h-5 flex-shrink-0 ${currentPage === item.id ? 'text-purple-600' : ''}`} />
                    {!collapsed && <span>{item.label}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="p-3 border-t border-gray-100">
          <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer ${collapsed ? 'justify-center' : ''}`}>
            <div className="w-8 h-8 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full flex items-center justify-center flex-shrink-0">
              {user?.avatar ? (
                <img src={user.avatar} alt="avatar" className="w-full h-full rounded-full" />
              ) : (
                <User className="w-4 h-4 text-purple-600" />
              )}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{user?.nickname || user?.email}</p>
                <p className="text-xs text-gray-500">{user?.role}</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2.5 mt-2 text-gray-600 hover:bg-gray-50 hover:text-red-600 rounded-xl transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>退出登录</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}