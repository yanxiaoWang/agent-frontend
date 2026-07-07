'use client';

import { useEffect, useState } from 'react';
import { 
  LayoutDashboard, 
  Calendar, 
  ShoppingCart, 
  Star, 
  ClipboardList, 
  Users, 
  MessageCircle, 
  Database,
  RefreshCw,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useStoreStore } from '@/src/store/store';
import { SkeletonStat, SkeletonChart, SkeletonCard } from '@/src/components/Skeleton/Skeleton';

const navItems = [
  { id: 'dashboard', icon: LayoutDashboard, label: '经营看板' },
  { id: 'rooms', icon: Calendar, label: '房态中心' },
  { id: 'orders', icon: ShoppingCart, label: 'OTA订单' },
  { id: 'reviews', icon: Star, label: '评价管理' },
  { id: 'workorders', icon: ClipboardList, label: '工单管理' },
  { id: 'marketing', icon: Users, label: '会员营销' },
  { id: 'chat', icon: MessageCircle, label: 'AI助手' },
  { id: 'knowledge', icon: Database, label: '知识库' },
];

const revenueData = [
  { date: '1.1', revenue: 8500 },
  { date: '1.2', revenue: 9200 },
  { date: '1.3', revenue: 7800 },
  { date: '1.4', revenue: 10500 },
  { date: '1.5', revenue: 11200 },
  { date: '1.6', revenue: 12600 },
  { date: '1.7', revenue: 12680 },
];

const channelData = [
  { name: '携程', value: 42, color: '#8B5CF6' },
  { name: '美团', value: 35, color: '#22C55E' },
  { name: '飞猪', value: 23, color: '#06B6D4' },
];

export default function DashboardPage() {
  const router = useRouter();
  const { loadStores } = useStoreStore();
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setHasError(false);
      try {
        await loadStores();
        await new Promise(resolve => setTimeout(resolve, 1500));
      } catch {
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [loadStores]);

  const maxRevenue = Math.max(...revenueData.map(d => d.revenue));

  const handleNavigate = (page: string) => {
    router.push(`/${page}`);
  };

  if (isLoading) {
    return (
      <div className="flex gap-4">
        <aside className="w-64 flex-shrink-0">
          <nav className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <ul className="space-y-1">
              {navItems.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      item.id === 'dashboard'
                        ? 'bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main className="flex-1 space-y-6">
          <div className="grid grid-cols-4 gap-4">
            <SkeletonStat className="h-32" />
            <SkeletonStat className="h-32" />
            <SkeletonStat className="h-32" />
            <SkeletonStat className="h-32" />
          </div>

          <div className="grid grid-cols-3 gap-6">
            <div className="col-span-2">
              <SkeletonChart className="h-64" />
            </div>
            <SkeletonCard className="h-64" />
          </div>

          <SkeletonCard className="h-32" />
        </main>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="flex gap-4">
        <aside className="w-64 flex-shrink-0">
          <nav className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <ul className="space-y-1">
              {navItems.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      item.id === 'dashboard'
                        ? 'bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <RefreshCw className="w-8 h-8 text-red-500 animate-spin" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">数据加载失败</h3>
            <p className="text-gray-500 mb-4">网络连接异常，请稍后重试</p>
            <button
              onClick={() => {
                setIsLoading(true);
                setTimeout(() => {
                  loadStores();
                  setIsLoading(false);
                }, 500);
              }}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl font-medium hover:opacity-90 transition-opacity"
            >
              刷新重试
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex gap-4">
      <aside className="w-64 flex-shrink-0">
        <nav className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                    item.id === 'dashboard'
                      ? 'bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 font-medium'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <main className="flex-1 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-500">今日总营收</span>
              <button className="p-1.5 bg-green-50 rounded-lg">
                <RefreshCw className="w-4 h-4 text-green-600" />
              </button>
            </div>
            <p className="text-2xl font-bold text-gray-900">¥12,680</p>
            <p className="text-xs text-gray-400 mt-1">较昨日 +12.5%</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-500">当日入住率</span>
              <button className="p-1.5 bg-green-50 rounded-lg">
                <RefreshCw className="w-4 h-4 text-green-600" />
              </button>
            </div>
            <p className="text-2xl font-bold text-gray-900">86%</p>
            <p className="text-xs text-gray-400 mt-1">已入住 68 / 80 间</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-500">RevPAR</span>
              <button className="p-1.5 bg-green-50 rounded-lg">
                <RefreshCw className="w-4 h-4 text-green-600" />
              </button>
            </div>
            <p className="text-2xl font-bold text-gray-900">¥238</p>
            <p className="text-xs text-gray-400 mt-1">每间可供房收入</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-500">待处理差评</span>
              <button className="text-xs text-purple-600 hover:underline flex items-center gap-1">
                处理
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <p className="text-2xl font-bold text-red-500">3</p>
            <p className="text-xs text-gray-400 mt-1">需及时回复</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-gray-900">近7日营收趋势</h3>
              <button className="text-xs text-purple-600 hover:underline flex items-center gap-1">
                查看详情
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="h-48 flex items-end justify-between gap-3">
              {revenueData.map((item, index) => (
                <div key={index} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full h-36 flex flex-col justify-end">
                    <div 
                      className="w-full bg-gradient-to-t from-purple-500 to-pink-400 rounded-t-lg"
                      style={{ height: `${(item.revenue / maxRevenue) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500">{item.date}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-gray-900">渠道订单占比</h3>
              <button className="text-xs text-purple-600 hover:underline flex items-center gap-1">
                查看详情
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="relative w-full aspect-square max-w-[200px] mx-auto">
              <svg viewBox="0 0 100 100" className="transform -rotate-90">
                {channelData.map((item, idx) => {
                  const startAngle = channelData.slice(0, idx).reduce((sum, d) => sum + d.value, 0) / 100 * 360;
                  const endAngle = startAngle + (item.value / 100) * 360;
                  const startRad = (startAngle * Math.PI) / 180;
                  const endRad = (endAngle * Math.PI) / 180;
                  const x1 = 50 + 35 * Math.cos(startRad);
                  const y1 = 50 + 35 * Math.sin(startRad);
                  const x2 = 50 + 35 * Math.cos(endRad);
                  const y2 = 50 + 35 * Math.sin(endRad);
                  const largeArcFlag = item.value > 50 ? 1 : 0;
                  
                  return (
                    <path
                      key={idx}
                      d={`M 50 50 L ${x1} ${y1} A 35 35 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                      fill={item.color}
                      className="transition-all hover:opacity-80"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-sm text-gray-400">渠道</p>
                  <p className="text-lg font-bold text-gray-900">订单占比</p>
                </div>
              </div>
            </div>
            <div className="space-y-3 mt-4">
              {channelData.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-sm text-gray-600">{item.name}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 rounded-2xl p-5 text-white shadow-lg">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                <Zap className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold">AI经营优化建议</h3>
                <p className="text-sm text-white/80 mt-1">
                  周边同档次酒店今晚房价上浮10%，建议302、506房型调价15元；本周差评集中在卫生间问题，建议增加保洁查房频次。
                </p>
              </div>
            </div>
            <button className="px-4 py-2 bg-white text-purple-600 rounded-xl font-medium hover:bg-gray-100 transition-colors">
              立即执行
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}