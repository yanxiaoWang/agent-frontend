export interface SSEStreamHandlers<T> {
  onMessage: (data: T) => void;
  onError?: (error: unknown) => void;
}

/**
 * 解析 SSE (text/event-stream) 可读流。
 * 按 SSE 规范：空行分隔事件，data 行合并后 JSON 解析并回调 onMessage。
 */
export async function parseSSEStream<T>(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  { onMessage, onError }: SSEStreamHandlers<T>,
): Promise<void> {
  const decoder = new TextDecoder();
  let buffer = '';
  let currentEventName: string | null = null;
  let dataLines: string[] = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trimEnd();

      // SSE 规范：空行表示一个事件结束，触发 data 解析
      if (trimmed === '') {
        if (dataLines.length > 0) {
          try {
            const jsonStr = dataLines.join('\n');
            const data = JSON.parse(jsonStr) as T;
            onMessage(data);
          } catch (error) {
            onError?.(error);
          }
          dataLines = [];
          currentEventName = null;
        }
        continue;
      }

      if (trimmed.startsWith('event: ')) {
        currentEventName = trimmed.substring(7).trim();
        continue;
      }

      if (trimmed.startsWith('data: ')) {
        dataLines.push(trimmed.substring(6));
        continue;
      }

      if (trimmed.startsWith('id: ') || trimmed.startsWith('retry: ')) {
        continue;
      }
    }
  }

  if (dataLines.length > 0) {
    try {
      const jsonStr = dataLines.join('\n');
      const data = JSON.parse(jsonStr) as T;
      onMessage(data);
    } catch (error) {
      onError?.(error);
    }
  }
}
