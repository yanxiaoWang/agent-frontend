'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from '@/src/components/Layout/Sidebar';
import Header from '@/src/components/Layout/Header';
import { useAuthStore } from '@/src/store/auth';
import { useModeStore } from '@/src/store/mode';
import { authApi } from '@agent/shared';

interface LayoutProps {
  children: React.ReactNode;
}

const pageConfig: Record<string, { title: string; subtitle?: string }> = {
  dashboard: { title: '经营看板', subtitle: '门店经营数据概览' },
  rooms: { title: '房态中心', subtitle: '多平台房态同步管理' },
  orders: { title: 'OTA订单', subtitle: '订单统一管理' },
  reviews: { title: '评价管理', subtitle: '自动回复生成' },
  workorders: { title: '工单调度', subtitle: '保洁维修管理' },
  marketing: { title: '会员营销', subtitle: '客群运营分析' },
  chat: { title: 'AI助手', subtitle: '智能经营顾问' },
  knowledge: { title: '知识库', subtitle: '管理您的知识资产' },
  sync: { title: '数据同步', subtitle: '多平台数据整合' },
  settings: { title: '系统设置', subtitle: '个性化配置' },
};

const MOCK_PROFILE = {
  id: 'mock-user-001',
  email: 'admin@example.com',
  nickname: '管理员',
  role: 'ADMIN' as const,
  createdAt: new Date(),
  updatedAt: new Date(),
};

export default function AppLayout({ children }: LayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, login, initializeTokens, accessToken, refreshToken } = useAuthStore();
  const { mode } = useModeStore();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    initializeTokens();
    setIsInitialized(true);
  }, [initializeTokens]);

  useEffect(() => {
    if (!isInitialized) return;

    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    const page = pathname.replace('/', '') || 'dashboard';
    setCurrentPage(page);
  }, [isInitialized, isAuthenticated, router, pathname]);

  useEffect(() => {
    if (!isInitialized || !isAuthenticated || !accessToken) return;

    authApi.getProfile().then((response) => {
      if (response.success) {
        login(response.data, accessToken, refreshToken || '');
      } else {
        login(MOCK_PROFILE, accessToken, refreshToken || '');
      }
    }).catch(() => {
      console.log('getProfile failed, using mock user');
      login(MOCK_PROFILE, accessToken, refreshToken || '');
    });
  }, [isInitialized, isAuthenticated, accessToken, refreshToken, login]);

  const handleNavigate = (page: string) => {
    setCurrentPage(page);
    router.push(`/${page}`);
  };

  if (!isInitialized || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const config = pageConfig[currentPage] || { title: '页面' };

  if (mode === 'ai') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        {/* <Sidebar currentPage={currentPage} onNavigate={handleNavigate} /> */}
        <div>
          <Header />
          <main >
            {children}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar currentPage={currentPage} onNavigate={handleNavigate} />
      <div className="ml-64">
        <Header title={config.title} subtitle={config.subtitle} />
        <main className="p-6 min-h-[calc(100vh-140px)]">
          {children}
        </main>
      </div>
    </div>
  );
}