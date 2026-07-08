import { useState } from 'react';
import { X, Send, Wand2, Sparkles } from 'lucide-react';
import { ReviewItem } from '@agent/shared';
import { ReviewCategory } from './ReviewCard';

interface ReplyModalProps {
  review: ReviewItem;
  category: ReviewCategory;
  onClose: () => void;
  onSubmit: (reviewId: string, content: string) => void;
}

const promptTemplates: Record<ReviewCategory, { content: string; variables: string[] }> = {
  positive: {
    content: '你是酒店运营专家。请根据客人的好评内容，生成一条热情、真诚的回复。回复要感谢客人的认可，强调酒店的服务理念，并邀请客人再次光临。保持语气友好、专业。',
    variables: ['review_content', 'hotel_name'],
  },
  negative: {
    content: '你是酒店运营专家。请根据客人的差评内容，生成一条诚恳、专业的回复。回复要表达歉意，承认问题，提出改进措施，并邀请客人再次体验。保持语气真诚、有诚意。',
    variables: ['review_content', 'issue_type', 'hotel_name'],
  },
  neutral: {
    content: '你是酒店运营专家。请根据客人的评价内容，生成一条礼貌、得体的回复。回复要感谢客人的反馈，表达对客人意见的重视，并邀请客人再次光临。保持语气专业、友好。',
    variables: ['review_content', 'hotel_name'],
  },
};

export default function ReplyModal({ review, category, onClose, onSubmit }: ReplyModalProps) {
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateReply = async () => {
    setIsGenerating(true);
    
    try {
      const template = promptTemplates[category];
      let prompt = template.content;
      prompt = prompt.replace('{review_content}', review.content);
      prompt = prompt.replace('{hotel_name}', '当前酒店');
      
      if (category === 'negative') {
        const issueType = review.content.length > 0 ? '服务/设施问题' : '其他';
        prompt = prompt.replace('{issue_type}', issueType);
      }

      const response = await fetch('/api/generate-reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          reviewContent: review.content,
          rating: review.score,
          category,
        }),
      });

      const data = await response.json();
      if (data.success && data.content) {
        setContent(data.content);
      } else {
        throw new Error('生成失败');
      }
    } catch (error) {
      console.error('Failed to generate reply:', error);
      const defaultReplies: Record<ReviewCategory, string> = {
        positive: `感谢您的好评！很高兴您在我们酒店度过了愉快的时光。我们会继续努力，期待您的再次光临！`,
        negative: `非常抱歉给您带来了不好的体验。我们已经关注到您提到的问题，会立即进行改进。期待有机会为您提供更好的服务！`,
        neutral: `感谢您的评价！您的反馈对我们很重要，我们会继续努力提升服务质量。期待您的再次光临！`,
      };
      setContent(defaultReplies[category]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!content.trim()) return;
    
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 500));
    onSubmit(review.id, content);
    setContent('');
    setIsSubmitting(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-lg font-medium text-gray-900">回复评价</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-5">
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-400 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-xs">匿</span>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-900">{review.customerName}</div>
                <div className="text-xs text-gray-500">{review.date}</div>
              </div>
            </div>
            <p className="text-sm text-gray-600 line-clamp-3">{review.content}</p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">回复内容</label>
              <button
                onClick={generateReply}
                disabled={isGenerating}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-xs font-medium rounded-lg hover:from-purple-600 hover:to-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isGenerating ? (
                  <>
                    <Sparkles className="w-3 h-3 animate-spin" />
                    生成中...
                  </>
                ) : (
                  <>
                    <Wand2 className="w-3 h-3" />
                    AI 生成
                  </>
                )}
              </button>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="请输入回复内容，或点击 AI 生成自动创建回复..."
              className="w-full h-32 px-4 py-3 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-gray-100">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-gray-600 text-sm font-medium hover:bg-gray-100 rounded-lg transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={!content.trim() || isSubmitting}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary-500 to-brand-500 text-white text-sm font-medium rounded-lg hover:from-primary-600 hover:to-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <Send className="w-4 h-4" />
            {isSubmitting ? '发送中...' : '发送'}
          </button>
        </div>
      </div>
    </div>
  );
}