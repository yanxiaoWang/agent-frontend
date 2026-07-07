'use client';

import { Users, TrendingUp, Gift, Heart, ArrowRight } from 'lucide-react';

const memberStats = [
  { label: '会员总数', value: 2580, change: '+12.5%' },
  { label: '本月新增', value: 320, change: '+8.3%' },
  { label: '活跃度', value: 68, change: '+5.2%', isPercent: true },
  { label: '复购率', value: 45, change: '+3.1%', isPercent: true },
];

const memberLevels = [
  { name: '普通会员', count: 1800, percentage: 70 },
  { name: '银卡会员', count: 520, percentage: 20 },
  { name: '金卡会员', count: 200, percentage: 8 },
  { name: '钻石会员', count: 60, percentage: 2 },
];

const campaigns = [
  { id: 1, title: '新春特惠活动', status: 'active', startDate: '1月1日', endDate: '2月28日', participants: 580 },
  { id: 2, title: '会员生日礼包', status: 'active', startDate: '全年', endDate: '全年', participants: 120 },
  { id: 3, title: '老客回馈活动', status: 'ended', startDate: '12月1日', endDate: '12月31日', participants: 320 },
];

export default function MarketingPage() {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 rounded-2xl p-5 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">会员营销</h2>
            <p className="text-sm text-white/80 mt-1">客群运营分析</p>
          </div>
          <button className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl transition-colors text-sm font-medium">
            创建活动
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {memberStats.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                index === 0 ? 'bg-purple-50' :
                index === 1 ? 'bg-green-50' :
                index === 2 ? 'bg-blue-50' : 'bg-pink-50'
              }`}>
                <Users className={`w-6 h-6 ${
                  index === 0 ? 'text-purple-600' :
                  index === 1 ? 'text-green-600' :
                  index === 2 ? 'text-blue-600' : 'text-pink-600'
                }`} />
              </div>
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stat.isPercent ? `${stat.value}%` : stat.value.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">会员等级分布</h3>
            <button className="text-xs text-purple-600 hover:underline flex items-center gap-1">
              查看详情
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-4">
            {memberLevels.map((level, index) => (
              <div key={index}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">{level.name}</span>
                  <span className="text-sm font-medium text-gray-900">{level.count} ({level.percentage}%)</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${
                      index === 0 ? 'bg-gray-400' :
                      index === 1 ? 'bg-blue-500' :
                      index === 2 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${level.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">营销活动</h3>
            <button className="text-xs text-purple-600 hover:underline flex items-center gap-1">
              更多活动
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {campaigns.map((campaign) => (
              <div key={campaign.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  campaign.status === 'active' ? 'bg-green-50' : 'bg-gray-50'
                }`}>
                  <Gift className={`w-5 h-5 ${
                    campaign.status === 'active' ? 'text-green-600' : 'text-gray-500'
                  }`} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{campaign.title}</p>
                  <p className="text-xs text-gray-500">{campaign.startDate} - {campaign.endDate}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">参与人数</p>
                  <p className="text-sm font-medium text-gray-900">{campaign.participants}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl p-5 text-white shadow-lg">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
              <Heart className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold">会员忠诚度计划</h3>
              <p className="text-sm text-white/80 mt-1">提升会员粘性，增加复购率</p>
            </div>
          </div>
          <button className="px-4 py-2 bg-white text-green-600 rounded-xl font-medium hover:bg-gray-100 transition-colors">
            立即开启
          </button>
        </div>
      </div>
    </div>
  );
}