import { useCallback } from 'react';
import { parseSSEStream as parseSSEStreamImpl } from '@agent/shared';

export type { SSEStreamHandlers } from '@agent/shared';

/**
 * Web 端 SSE 解析 Hook，底层复用 @agent/shared 的 parseSSEStream。
 */
export function useSSEStream() {
  const parseSSEStream = useCallback(parseSSEStreamImpl, []);

  return { parseSSEStream };
}
