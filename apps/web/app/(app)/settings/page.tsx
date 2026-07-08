'use client';

import { useState } from 'react';
import { useAuthStore } from '@/src/store/auth';
import { User, Bell, Shield, Palette, Database, Globe, Zap } from 'lucide-react';
import QuickActionSettingsPanel from '@/src/components/Chat/QuickActionSettingsPanel';
import { useStoreStore } from '@/src/store/store';

type SettingTab = 'profile' | 'notification' | 'security' | 'appearance' | 'data' | 'language' | 'quick-actions';

export default function SettingsPage() {
  const { user, setUser } = useAuthStore();
  const { currentStore } = useStoreStore();
  const [activeTab, setActiveTab] = useState<SettingTab>('profile');

  const tabs = [
    { id: 'profile' as SettingTab, label: '个人资料', icon: User },
    { id: 'notification' as SettingTab, label: '通知设置', icon: Bell },
    { id: 'security' as SettingTab, label: '安全设置', icon: Shield },
    { id: 'appearance' as SettingTab, label: '外观主题', icon: Palette },
    { id: 'data' as SettingTab, label: '数据管理', icon: Database },
    { id: 'language' as SettingTab, label: '语言设置', icon: Globe },
    { id: 'quick-actions' as SettingTab, label: '快捷按钮', icon: Zap },
  ];

  const [formData, setFormData] = useState({
    nickname: user?.nickname || '',
    phone: user?.phone || '',
  });

  const handleSave = () => {
    if (user) {
      setUser({ ...user, ...formData });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <div className="lg:col-span-1">
        <div className="card p-4">
          <nav className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-50 text-primary-600 font-medium'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="lg:col-span-3">
        <div className="card p-6">
          {activeTab === 'profile' && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">个人资料</h2>
              <div className="space-y-6">
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center">
                      <User className="w-10 h-10 text-gray-400" />
                    </div>
                    <button className="absolute bottom-0 right-0 w-6 h-6 bg-primary-500 rounded-full flex items-center justify-center text-white text-xs">
                      +
                    </button>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">头像</p>
                    <p className="text-xs text-gray-400 mt-1">支持 JPG、PNG 格式，最大 2MB</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">邮箱</label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">昵称</label>
                    <input
                      type="text"
                      value={formData.nickname}
                      onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">手机号</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">角色</label>
                    <input
                      type="text"
                      value={user?.role || ''}
                      disabled
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                    取消
                  </button>
                  <button
                    onClick={handleSave}
                    className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
                  >
                    保存修改
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notification' && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">通知设置</h2>
              <div className="space-y-4">
                {[
                  { label: '邮件通知', desc: '接收重要通知邮件', default: true },
                  { label: '短信通知', desc: '接收验证码和重要提醒', default: true },
                  { label: '系统消息', desc: '接收平台内消息通知', default: true },
                  { label: '同步提醒', desc: '数据同步完成时提醒', default: false },
                  { label: '周报推送', desc: '每周自动发送经营周报', default: true },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{item.label}</p>
                      <p className="text-sm text-gray-500">{item.desc}</p>
                    </div>
                    <button className={`w-12 h-6 rounded-full transition-colors ${item.default ? 'bg-primary-500' : 'bg-gray-300'}`}>
                      <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${item.default ? 'translate-x-6' : 'translate-x-0.5'}`} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">安全设置</h2>
              <div className="space-y-4">
                <button className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900">修改密码</p>
                    <p className="text-sm text-gray-500">定期更换密码保障账户安全</p>
                  </div>
                  <span className="text-primary-600">修改</span>
                </button>
                <button className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900">绑定手机号</p>
                    <p className="text-sm text-gray-500">增强账户安全验证</p>
                  </div>
                  <span className="text-primary-600">绑定</span>
                </button>
                <button className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900">第三方登录</p>
                    <p className="text-sm text-gray-500">管理社交账号登录方式</p>
                  </div>
                  <span className="text-primary-600">管理</span>
                </button>
                <button className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-red-50 transition-colors">
                  <div>
                    <p className="font-medium text-red-600">注销账号</p>
                    <p className="text-sm text-gray-500">永久删除您的账户和数据</p>
                  </div>
                  <span className="text-red-600">注销</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">外观主题</h2>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { name: '浅色模式', color: 'bg-white border-gray-300' },
                  { name: '深色模式', color: 'bg-gray-900 border-gray-700', selected: true },
                  { name: '跟随系统', color: 'bg-gradient-to-r from-white to-gray-900 border-gray-300' },
                ].map((theme, i) => (
                  <button
                    key={i}
                    className={`p-4 rounded-xl border-2 ${theme.selected ? 'border-primary-500' : 'border-transparent'} ${theme.color} transition-colors`}
                  >
                    <p className={`text-sm font-medium ${theme.selected ? 'text-primary-600' : theme.name === '深色模式' ? 'text-white' : 'text-gray-900'}`}>
                      {theme.name}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">数据管理</h2>
              <div className="space-y-4">
                <button className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900">导出数据</p>
                    <p className="text-sm text-gray-500">导出您的所有数据为 JSON 格式</p>
                  </div>
                  <span className="text-primary-600">导出</span>
                </button>
                <button className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900">清除缓存</p>
                    <p className="text-sm text-gray-500">清除本地缓存数据</p>
                  </div>
                  <span className="text-primary-600">清除</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'language' && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">语言设置</h2>
              <div className="space-y-2">
                {['简体中文', 'English', '日本語', '한국어'].map((lang, i) => (
                  <button
                    key={i}
                    className={`w-full flex items-center justify-between p-4 rounded-lg transition-colors ${
                      lang === '简体中文' ? 'bg-primary-50 text-primary-600' : 'hover:bg-gray-50 text-gray-900'
                    }`}
                  >
                    <span className="font-medium">{lang}</span>
                    {lang === '简体中文' && (
                      <span className="text-sm">当前</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'quick-actions' && (
            <QuickActionSettingsPanel
              storeId={currentStore?.id}
              userId={user?.id}
              canManage={user?.role === 'ADMIN' || user?.role === 'MERCHANT'}
            />
          )}
        </div>
      </div>
    </div>
  );
}
