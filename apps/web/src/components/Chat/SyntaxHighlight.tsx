'use client';

import { useEffect, useState, useRef, useCallback } from 'react';

interface SyntaxHighlightProps {
  code: string;
  lang: string;
}

const workerScript = `
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/prism.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-javascript.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-typescript.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-python.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-java.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-go.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-rust.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-c.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-cpp.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-csharp.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-php.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-ruby.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-swift.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-kotlin.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-shell.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-bash.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-sql.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-json.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-xml.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-html.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-css.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-scss.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-less.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-yaml.min.js');
importScripts('https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-markdown.min.js');

self.onmessage = function(e) {
  var id = e.data.id;
  var code = e.data.code;
  var lang = e.data.lang;
  
  try {
    var grammar = Prism.languages[lang] || Prism.languages.text;
    var highlighted = Prism.highlight(code, grammar, lang);
    
    self.postMessage({
      id: id,
      success: true,
      result: highlighted
    });
  } catch(error) {
    console.error('Syntax highlighting error:', error);
    
    self.postMessage({
      id: id,
      success: false,
      result: code
    });
  }
};
`;

const workerCache = new Map<string, Worker>();

function getWorker(): Worker {
  const key = 'syntax-highlight';
  if (!workerCache.has(key)) {
    const blob = new Blob([workerScript], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    workerCache.set(key, worker);
  }
  return workerCache.get(key)!;
}

export default function SyntaxHighlight({ code, lang }: SyntaxHighlightProps) {
  const [highlighted, setHighlighted] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const requestIdRef = useRef<string>(`${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);
  const codeRef = useRef(code);
  const langRef = useRef(lang);

  const handleMessage = useCallback((e: MessageEvent<{ id: string; success: boolean; result: string }>) => {
    if (e.data.id === requestIdRef.current) {
      if (e.data.success) {
        setHighlighted(e.data.result);
      } else {
        setHighlighted(codeRef.current);
      }
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    codeRef.current = code;
    langRef.current = lang;
    setIsLoading(true);
    setHighlighted('');
    
    const worker = getWorker();
    worker.addEventListener('message', handleMessage);
    
    requestIdRef.current = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    
    worker.postMessage({
      id: requestIdRef.current,
      code,
      lang: lang || 'text',
    });
    
    return () => {
      worker.removeEventListener('message', handleMessage);
    };
  }, [code, lang, handleMessage]);

  return (
    <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto my-3">
      <pre className="font-mono text-sm whitespace-pre-wrap break-all">
        {isLoading ? (
          <code className="text-gray-500">加载中...</code>
        ) : (
          <code
            className={`language-${lang}`}
            dangerouslySetInnerHTML={{ __html: highlighted }}
          />
        )}
      </pre>
    </div>
  );
}