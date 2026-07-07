import { useState, useCallback, useRef } from 'react';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

interface CacheConfig {
  ttl?: number;
  enabled?: boolean;
}

export function useRequestCache<T = any>(fetcher: (...args: any[]) => Promise<T>, config: CacheConfig = {}) {
  const { ttl = 5000, enabled = true } = config;
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const cacheRef = useRef<Map<string, CacheEntry<T>>>(new Map());
  const controllerRef = useRef<AbortController | null>(null);

  const getCacheKey = (...args: any[]) => {
    return JSON.stringify(args);
  };

  const getFromCache = useCallback((key: string): T | null => {
    const entry = cacheRef.current.get(key);
    if (!entry) return null;
    
    const now = Date.now();
    if (now - entry.timestamp < entry.ttl) {
      return entry.data;
    }
    
    cacheRef.current.delete(key);
    return null;
  }, []);

  const setToCache = useCallback((key: string, data: T) => {
    cacheRef.current.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    });
  }, [ttl]);

  const execute = useCallback(async (...args: any[]): Promise<T> => {
    if (!enabled) {
      return fetcher(...args);
    }

    const cacheKey = getCacheKey(...args);
    const cachedData = getFromCache(cacheKey);
    
    if (cachedData) {
      setData(cachedData);
      return cachedData;
    }

    if (controllerRef.current) {
      controllerRef.current.abort();
    }
    
    controllerRef.current = new AbortController();
    const signal = controllerRef.current.signal;

    setIsLoading(true);
    setError(null);

    try {
      const result = await fetcher(...args);
      setData(result);
      setToCache(cacheKey, result);
      return result;
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setError(err);
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [enabled, fetcher, getCacheKey, getFromCache, setToCache]);

  const invalidate = useCallback((...args: any[]) => {
    const cacheKey = getCacheKey(...args);
    cacheRef.current.delete(cacheKey);
  }, [getCacheKey]);

  const clearCache = useCallback(() => {
    cacheRef.current.clear();
    setData(null);
  }, []);

  return {
    data,
    isLoading,
    error,
    execute,
    invalidate,
    clearCache,
  };
}