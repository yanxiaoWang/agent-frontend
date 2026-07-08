export const formatDate = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

export const formatTime = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const generateSessionId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
};

export const truncateText = (text: string, maxLength: number = 100): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const getPlatformName = (platform: string): string => {
  const map: Record<string, string> = {
    MEITUAN: '美团',
    CTRIP: '携程',
    ELEME: '饿了么',
    SAAS: 'SaaS',
  };
  return map[platform] || platform;
};

export const getStatusColor = (status: string): string => {
  const map: Record<string, string> = {
    ACTIVE: 'text-green-600 bg-green-100',
    INACTIVE: 'text-gray-600 bg-gray-100',
    ERROR: 'text-red-600 bg-red-100',
    PENDING: 'text-yellow-600 bg-yellow-100',
    INDEXED: 'text-blue-600 bg-blue-100',
    FAILED: 'text-red-600 bg-red-100',
    EXECUTING: 'text-purple-600 bg-purple-100',
    COMPLETED: 'text-green-600 bg-green-100',
    SUCCESS: 'text-green-600 bg-green-100',
  };
  return map[status] || 'text-gray-600 bg-gray-100';
};

export const debounce = <T extends (...args: any[]) => any>(fn: T, delay: number): T => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return ((...args: any[]) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  }) as T;
};

export const throttle = <T extends (...args: any[]) => any>(fn: T, delay: number): T => {
  let lastTime = 0;
  return ((...args: any[]) => {
    const now = Date.now();
    if (now - lastTime >= delay) {
      lastTime = now;
      fn(...args);
    }
  }) as T;
};

export * from './card';
export * from './tenant';
export * from './rag';
export * from './sse';
export const parseJSON = <T = any>(str: string | null | undefined, defaultValue: T = {} as T): T => {
  if (!str) return defaultValue;
  try {
    return JSON.parse(str);
  } catch {
    return defaultValue;
  }
};

export * from './quick-action';
