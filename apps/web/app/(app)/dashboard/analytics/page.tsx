'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, ArrowRight, Zap } from 'lucide-react';

const mockRevenueData = [
  { date: '1.1', revenue: 8500, orders: 45 },
  { date: '1.2', revenue: 9200, orders: 52 },
  { date: '1.3', revenue: 7800, orders: 40 },
  { date: '1.4', revenue: 10500, orders: 58 },
  { date: '1.5', revenue: 11200, orders: 62 },
  { date: '1.6', revenue: 12600, orders: 68 },
  { date: '1.7', revenue: 12680, orders: 72 },
];

const channelData = [
  { name: '携程', value: 42, color: 'purple' },
  { name: '美团', value: 35, color: 'green' },
  { name: '飞猪', value: 23, color: 'cyan' },
];

export default function AnalyticsPage() {
  const [stats, setStats] = useState({
    revenue: 12680,
    occupancyRate: 86,
    revPAR: 238,
    pendingReviews: 3,
    revenueTrend: 12.5,
    occupancyTrend: 5.2,
  });

  const maxRevenue = Math.max(...mockRevenueData.map(d => d.revenue));
  const maxOrders = Math.max(...mockRevenueData.map(d => d.orders));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-500">今日总营收</span>
            <div className={`flex items-center gap-1 text-xs ${stats.revenueTrend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {stats.revenueTrend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {Math.abs(stats.revenueTrend)}%
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">¥{stats.revenue.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-1">较昨日 +¥{Math.round(stats.revenue * stats.revenueTrend / 100).toLocaleString()}</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-500">当日入住率</span>
            <div className={`flex items-center gap-1 text-xs ${stats.occupancyTrend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {stats.occupancyTrend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {Math.abs(stats.occupancyTrend)}%
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">{stats.occupancyRate}%</p>
          <p className="text-xs text-gray-400 mt-1">已入住 68 / 80 间</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-500">RevPAR</span>
            <div className="flex items-center gap-1 text-xs text-green-600">
              <TrendingUp className="w-3 h-3" />
              8.3%
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">¥{stats.revPAR}</p>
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
          <p className="text-2xl font-bold text-red-500">{stats.pendingReviews}</p>
          <p className="text-xs text-gray-400 mt-1">需及时回复</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">近7日营收趋势</h3>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full" />
                <span className="text-xs text-gray-500">营收</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-cyan-500 rounded-full" />
                <span className="text-xs text-gray-500">订单数</span>
              </div>
            </div>
          </div>
          <div className="h-48 flex items-end justify-between gap-2">
            {mockRevenueData.map((item, index) => (
              <div key={index} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full flex flex-col gap-1 items-end" style={{ height: '160px' }}>
                  <div 
                    className="w-full bg-gradient-to-t from-purple-500 to-pink-500 rounded-t-lg transition-all hover:opacity-80"
                    style={{ height: `${(item.revenue / maxRevenue) * 100}%`, minHeight: '8px' }}
                  />
                  <div 
                    className="w-3 bg-cyan-400 rounded-t-lg transition-all"
                    style={{ height: `${(item.orders / maxOrders) * 100}%`, minHeight: '4px' }}
                  />
                </div>
                <span className="text-xs text-gray-400">{item.date}</span>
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
                
                const colors: Record<string, string> = {
                  purple: '#8B5CF6',
                  green: '#22C55E',
                  cyan: '#06B6D4',
                };
                
                return (
                  <path
                    key={idx}
                    d={`M 50 50 L ${x1} ${y1} A 35 35 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                    fill={colors[item.color]}
                    className="transition-all hover:opacity-80 cursor-pointer"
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
                  <span className={`w-3 h-3 rounded-full ${
                    item.color === 'purple' ? 'bg-purple-500' :
                    item.color === 'green' ? 'bg-green-500' : 'bg-cyan-500'
                  }`} />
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
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-5 h-5" />
              <span className="font-medium">AI经营优化建议</span>
            </div>
            <p className="text-sm text-white/90">
              周边同档次酒店今晚房价上浮10%，建议302、506房型调价15元；本周差评集中在卫生间问题，建议增加保洁频次。
              <span className="inline-flex items-center gap-1 ml-2 cursor-pointer hover:underline">
                查看详情
                <ArrowRight className="w-3 h-3" />
              </span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-white/70">发布时间</p>
            <p className="text-sm">04月08日 20:15:39</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">实时预警</h3>
            <button className="text-xs text-purple-600 hover:underline">全部已读</button>
          </div>
          <div className="space-y-3">
            {[
              { title: '美团评分下降', desc: '近7日评分从4.8降至4.7', time: '5分钟前', type: 'warning' },
              { title: '订单量异常', desc: '今日订单量较昨日下降15%', time: '30分钟前', type: 'error' },
              { title: '房态同步完成', desc: '所有平台房态已同步更新', time: '1小时前', type: 'success' },
            ].map((item, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                  item.type === 'warning' ? 'bg-yellow-500' :
                  item.type === 'error' ? 'bg-red-500' : 'bg-green-500'
                }`} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{item.title}</p>
                  <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
                </div>
                <span className="text-xs text-gray-400">{item.time}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">本周数据概览</h3>
            <button className="text-xs text-purple-600 hover:underline flex items-center gap-1">
              生成周报
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-4">
            {[
              { label: '总订单', value: 277, change: '+8.5%' },
              { label: '总营收', value: 12109.10, change: '+12.3%', isCurrency: true },
              { label: '平均房价', value: 437.15, change: '+3.2%', isCurrency: true },
              { label: '入住率', value: 78, change: '+5.1%', isPercent: true },
            ].map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-sm text-gray-500">{item.label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-900">
                    {item.isCurrency ? `¥${item.value}` : item.isPercent ? `${item.value}%` : item.value}
                  </span>
                  <span className={`text-xs ${item.change.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
                    {item.change}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}