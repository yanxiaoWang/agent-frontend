'use client';

import MarkdownRenderer from './MarkdownRenderer';

interface StreamingMarkdownProps {
  content: string;
  isStreaming?: boolean;
}

/** 流式 Markdown：直接渲染 buffer，仅用光标提示生成中（避免打字机动画导致闪烁） */
export default function StreamingMarkdown({ content, isStreaming }: StreamingMarkdownProps) {
  if (!content) return null;

  return (
    <div className="relative">
      <MarkdownRenderer content={content} />
      {isStreaming && (
        <span className="inline-block w-0.5 h-4 bg-purple-500 ml-0.5 align-middle animate-[pulse_1s_ease-in-out_infinite]" />
      )}
    </div>
  );
}
