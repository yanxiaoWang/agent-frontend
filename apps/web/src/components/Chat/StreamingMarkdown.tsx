'use client';

import { useEffect, useState } from 'react';
import MarkdownRenderer from './MarkdownRenderer';

interface StreamingMarkdownProps {
  content: string;
  isStreaming?: boolean;
}

/**
 * 流式 Markdown 展示：大段 text 一次性到达时逐字展开，并显示光标。
 */
export default function StreamingMarkdown({ content, isStreaming }: StreamingMarkdownProps) {
  const [visibleLength, setVisibleLength] = useState(0);

  useEffect(() => {
    if (!content) {
      setVisibleLength(0);
      return;
    }

    if (!isStreaming) {
      setVisibleLength(content.length);
      return;
    }

    if (visibleLength >= content.length) return;

    const timer = window.setTimeout(() => {
      setVisibleLength((prev) => Math.min(prev + Math.max(2, Math.ceil(content.length / 80)), content.length));
    }, 20);

    return () => window.clearTimeout(timer);
  }, [content, isStreaming, visibleLength]);

  const shown = content.slice(0, visibleLength);

  if (!shown) return null;

  return (
    <div className="relative">
      <MarkdownRenderer content={shown} />
      {isStreaming && visibleLength < content.length && (
        <span className="inline-block w-0.5 h-4 bg-purple-500 animate-pulse ml-0.5 align-middle" />
      )}
    </div>
  );
}
