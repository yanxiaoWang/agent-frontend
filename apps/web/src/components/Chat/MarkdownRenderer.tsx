'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { HotelCard, SplitTitle, Tag, PriceButton, CustomImage } from './CustomMDComponents';
import SyntaxHighlight from './SyntaxHighlight';

interface MarkdownRendererProps {
  content: string;
}

interface CustomComponentProps {
  type: string;
  data: Record<string, unknown>;
}

const CustomComponent = ({ type, data }: CustomComponentProps) => {
  switch (type) {
    case 'hotel-card':
      return (
        <HotelCard
          name={data.name as string}
          address={data.address as string}
          rating={Number(data.rating)}
          price={Number(data.price)}
          image={data.image as string}
        />
      );
    case 'split-title':
      return (
        <SplitTitle
          title={data.title as string}
          icon={data.icon as string}
        />
      );
    case 'tag':
      return (
        <Tag color={data.color as any}>
          {data.children as React.ReactNode}
        </Tag>
      );
    case 'price-button':
      return (
        <PriceButton
          label={data.label as string}
          price={data.price as string}
        />
      );
    case 'image':
      return (
        <CustomImage
          src={data.src as string}
          alt={data.alt as string}
          caption={data.caption as string}
        />
      );
    default:
      return null;
  }
};

const parseCustomBlock = (text: string): CustomComponentProps | null => {
  try {
    const match = text.match(/^<custom-component\s+type="([^"]+)"\s+data="([^"]+)"\s*\/?>/);
    if (match) {
      return {
        type: match[1],
        data: JSON.parse(decodeURIComponent(match[2])),
      };
    }

    const jsonMatch = text.match(/^```(\w+)\n([\s\S]*?)```/);
    if (jsonMatch) {
      const blockType = jsonMatch[1];
      const jsonContent = jsonMatch[2];
      try {
        const data = JSON.parse(jsonContent);
        if (['hotel-card', 'split-title', 'tag', 'price-button', 'image'].includes(blockType)) {
          return { type: blockType, data };
        }
      } catch {
        return null;
      }
    }

    return null;
  } catch {
    return null;
  }
};

export default React.memo(function MarkdownRenderer({ content }: MarkdownRendererProps) {

  const handleParagraph = ({ children }: { children?: React.ReactNode }) => {
    const childrenArray = Array.isArray(children) ? children : [children].filter(Boolean);
    const textContent = childrenArray.map(c => {
      if (typeof c === 'string') return c;
      if (React.isValidElement(c)) {
        const props = (c as React.ReactElement).props as Record<string, unknown>;
        if (typeof props.children === 'string') {
          return props.children;
        }
      }
      return '';
    }).join('');

    const customProps = parseCustomBlock(textContent);
    if (customProps) {
      return <CustomComponent {...customProps} />;
    }

    return <p className="mb-3 text-gray-700 leading-relaxed whitespace-pre-wrap break-words">{children}</p>;
  };

  const createHeadingHandler = (level: number) => ({ children }: { children?: React.ReactNode }) => {
    const childrenArray = Array.isArray(children) ? children : [children].filter(Boolean);
    const textContent = childrenArray.map(c => {
      if (typeof c === 'string') return c;
      if (React.isValidElement(c)) {
        const props = (c as React.ReactElement).props as Record<string, unknown>;
        if (typeof props.children === 'string') {
          return props.children;
        }
      }
      return '';
    }).join('');

    const splitMatch = textContent.match(/^\[(.*)\]$/);
    if (splitMatch) {
      return <SplitTitle title={splitMatch[1]} />;
    }

    const headingClasses: Record<number, string> = {
      1: 'text-3xl font-bold mt-7 mb-4 text-gray-800',
      2: 'text-2xl font-bold mt-6 mb-3 text-gray-800',
      3: 'text-xl font-bold mt-5 mb-2 text-gray-800',
      4: 'text-lg font-bold mt-4 mb-2 text-gray-800',
      5: 'text-base font-bold mt-3 mb-1 text-gray-800',
      6: 'text-sm font-bold mt-2 mb-1 text-gray-600',
    };

    const HeadingTag = `h${level}` as keyof JSX.IntrinsicElements;
    return React.createElement(HeadingTag, { className: headingClasses[level] || headingClasses[3] }, children);
  };

  const handleH1 = createHeadingHandler(1);
  const handleH2 = createHeadingHandler(2);
  const handleH3 = createHeadingHandler(3);
  const handleH4 = createHeadingHandler(4);
  const handleH5 = createHeadingHandler(5);
  const handleH6 = createHeadingHandler(6);

  const handleImage = ({ src, alt }: { src?: string; alt?: string }) => {
    if (!src) return null;
    return <CustomImage src={src} alt={alt} />;
  };

  const handleCodeBlock = ({ className, children }: { className?: string; children?: React.ReactNode }) => {
    const childrenArray = Array.isArray(children) ? children : [children].filter(Boolean);
    const lang = className?.replace('language-', '');
    const codeText = childrenArray.map(c => typeof c === 'string' ? c : '').join('');

    if (lang && ['hotel-card', 'split-title', 'tag', 'price-button', 'image'].includes(lang)) {
      try {
        const data = JSON.parse(codeText);
        return <CustomComponent type={lang} data={data} />;
      } catch {
        return null;
      }
    }

    return <SyntaxHighlight code={codeText} lang={lang || 'text'} />;
  };

  const handleCode = ({ className, children }: { className?: string; children?: React.ReactNode }) => {
    const childrenArray = Array.isArray(children) ? children : [children].filter(Boolean);
    const lang = className?.replace('language-', '');
    const text = childrenArray.map(c => typeof c === 'string' ? c : '').join('');

    if (lang === 'tag') {
      const parts = text.split(':');
      if (parts.length >= 2) {
        return <Tag color={parts[0] as any}>{parts.slice(1).join(':')}</Tag>;
      }
      return <Tag>{text}</Tag>;
    }

    if (lang === 'price') {
      const parts = text.split('|');
      if (parts.length >= 2) {
        return <PriceButton label={parts[0]} price={parts[1]} />;
      }
    }

    return <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono">{text}</code>;
  };

  const handleOl = ({ children }: { children?: React.ReactNode }) => {
    return <ol className="list-decimal pl-6 mb-3">{children}</ol>;
  };

  const handleUl = ({ children }: { children?: React.ReactNode }) => {
    return <ul className="list-disc pl-6 mb-3">{children}</ul>;
  };

  const handleListItem = ({ children }: { children?: React.ReactNode }) => {
    return <li className="mb-1 text-gray-700 whitespace-pre-wrap break-words">{children}</li>;
  };

  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          p: handleParagraph,
          h1: handleH1,
          h2: handleH2,
          h3: handleH3,
          h4: handleH4,
          h5: handleH5,
          h6: handleH6,
          img: handleImage,
          pre: handleCodeBlock,
          code: handleCode,
          ol: handleOl,
          ul: handleUl,
          li: handleListItem,
          strong: ({ children }) => <strong className="font-bold text-gray-800">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-gray-300 pl-4 italic text-gray-600 my-3">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
              {children}
            </a>
          ),
          hr: () => <hr className="my-4 border-gray-200" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});