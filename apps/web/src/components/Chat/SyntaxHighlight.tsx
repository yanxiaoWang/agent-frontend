'use client';

import { useEffect, useState } from 'react';

interface SyntaxHighlightProps {
  code: string;
  lang: string;
}

export default function SyntaxHighlight({ code, lang }: SyntaxHighlightProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    const el = document.getElementById(`code-block-${lang}-${code.length}`);
    if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [lang, code.length]);

  return (
    <div
      id={`code-block-${lang}-${code.length}`}
      className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto my-3 whitespace-pre-wrap break-all"
    >
      {isVisible ? (
        <code className={`language-${lang} font-mono text-sm`}>{code}</code>
      ) : (
        <span className="text-gray-500 text-sm">代码块准备中...</span>
      )}
    </div>
  );
}