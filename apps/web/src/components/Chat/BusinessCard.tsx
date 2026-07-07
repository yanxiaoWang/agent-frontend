interface BusinessCardProps {
  title: string;
  value: string;
  unit?: string;
  change?: string;
  changeType?: 'up' | 'down';
  color?: 'blue' | 'green' | 'orange' | 'purple';
}

const colorClasses = {
  blue: 'bg-blue-50 border-blue-100',
  green: 'bg-green-50 border-green-100',
  orange: 'bg-orange-50 border-orange-100',
  purple: 'bg-purple-50 border-purple-100',
};

const textColorClasses = {
  blue: 'text-blue-600',
  green: 'text-green-600',
  orange: 'text-orange-600',
  purple: 'text-purple-600',
};

export default function BusinessCard({ 
  title, 
  value, 
  unit = '', 
  change, 
  changeType = 'up',
  color = 'blue' 
}: BusinessCardProps) {
  return (
    <div className={`flex-1 min-w-[120px] max-w-[140px] p-3 rounded-xl border ${colorClasses[color]}`}>
      <div className={`text-xs font-medium mb-1 ${textColorClasses[color]}`}>
        {title}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-xl font-bold text-gray-800">{value}</span>
        {unit && <span className="text-sm text-gray-500">{unit}</span>}
      </div>
      {change && (
        <div className={`flex items-center gap-1 mt-1 text-xs ${changeType === 'up' ? 'text-green-600' : 'text-red-600'}`}>
          <span>环比</span>
          <span>{change}</span>
        </div>
      )}
    </div>
  );
}