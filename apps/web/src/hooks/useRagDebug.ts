'use client';

import { useState, useCallback } from 'react';
import { knowledgeApi, RagDebugResponse, RagSearchParams, TenantScope } from '@agent/shared';

export function useRagDebug(scope: TenantScope | null) {
  const [result, setResult] = useState<RagDebugResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState(false);

  const runDebug = useCallback(async (params: Omit<RagSearchParams, 'userId' | 'storeId'>) => {
    if (!scope?.userId) {
      setError('请先登录');
      return;
    }
    if (!params.knowledgeBaseId || !params.query.trim()) {
      setError('请选择知识库并输入查询');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await knowledgeApi.ragDebug({
        ...params,
        userId: scope.userId,
        storeId: scope.storeId,
      });
      if (response.success && response.data) {
        setResult(response.data);
        setIsFallback(response.message === 'fallback');
      } else {
        setError(response.message || 'RAG 调试失败');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'RAG 调试失败');
    } finally {
      setIsLoading(false);
    }
  }, [scope]);

  const clear = useCallback(() => {
    setResult(null);
    setError(null);
    setIsFallback(false);
  }, []);

  return { result, isLoading, error, isFallback, runDebug, clear };
}
