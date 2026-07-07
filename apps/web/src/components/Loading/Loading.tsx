import { Loader2 } from 'lucide-react';

interface LoadingProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  className?: string;
}

export function Loading({ size = 'md', text, className = '' }: LoadingProps) {
  const sizes = {
    sm: { icon: 'w-4 h-4', text: 'text-xs', padding: 'p-2' },
    md: { icon: 'w-6 h-6', text: 'text-sm', padding: 'p-3' },
    lg: { icon: 'w-8 h-8', text: 'text-base', padding: 'p-4' },
  };

  const style = sizes[size];

  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      <div className={`${style.padding} ${style.icon} text-primary-500 animate-spin`}>
        <Loader2 className="w-full h-full" />
      </div>
      {text && (
        <span className={`${style.text} text-gray-500`}>{text}</span>
      )}
    </div>
  );
}

export function LoadingOverlay({ text = '加载中...' }: { text?: string }) {
  return (
    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-600 font-medium">{text}</p>
      </div>
    </div>
  );
}

export function ButtonLoading({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
  };

  return (
    <div className={`${sizes[size]} border-2 border-white border-t-transparent rounded-full animate-spin`} />
  );
}