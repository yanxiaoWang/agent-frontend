'use client';

import { useState } from 'react';

const MAX_VISIBLE_LINES = 20;

interface CollapsibleMessageProps {
  content: string;
}

export default function CollapsibleMessage({ content }: CollapsibleMessageProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const lines = content.split('\n');
  
  if (lines.length <= MAX_VISIBLE_LINES) {
    return <div className="whitespace-pre-wrap">{content}</div>;
  }

  return (
    <div className="whitespace-pre-wrap">
      {isExpanded ? content : lines.slice(0, MAX_VISIBLE_LINES).join('\n')}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="mt-2 text-purple-600 text-sm hover:text-purple-700 underline"
      >
        {isExpanded ? '收起' : `展开剩余 ${lines.length - MAX_VISIBLE_LINES} 行`}
      </button>
    </div>
  );
}