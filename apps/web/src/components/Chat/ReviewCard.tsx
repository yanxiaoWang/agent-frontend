import { useState } from 'react';
import { MessageCircle, ChevronDown, ChevronUp, Star } from 'lucide-react';
import ReplyModal from './ReplyModal';

export interface ReviewImage {
  url: string;
}

export interface Review {
  id: string;
  username: string;
  date: string;
  rating: number;
  type: string;
  stayDate: string;
  content: string;
  tags: string[];
  images: ReviewImage[];
}

export type ReviewCategory = 'positive' | 'negative' | 'neutral';

export const getReviewCategory = (rating: number): ReviewCategory => {
  if (rating >= 5) return 'positive';
  if (rating <= 2) return 'negative';
  return 'neutral';
};

interface ReviewCardProps {
  reviews: Review[];
}

export default function ReviewCard({ reviews }: ReviewCardProps) {
  const [expandedReviews, setExpandedReviews] = useState<Set<string>>(new Set());
  const [openModalReview, setOpenModalReview] = useState<Review | null>(null);
  const [openModalCategory, setOpenModalCategory] = useState<ReviewCategory | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedReviews((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleReply = (review: Review) => {
    setOpenModalReview(review);
    setOpenModalCategory(getReviewCategory(review.rating));
  };

  const handleCloseModal = () => {
    setOpenModalReview(null);
    setOpenModalCategory(null);
  };

  const handleSubmitReply = (reviewId: string, replyContent: string) => {
    console.log('Replying to review:', reviewId, replyContent);
    setOpenModalReview(null);
    setOpenModalCategory(null);
  };

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <div key={review.id} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-400 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-sm">匿</span>
                </div>
                <div>
                  <div className="font-medium text-gray-900">
                    {review.username}
                  </div>
                  <div className="text-xs text-gray-500">
                    {review.date}
                  </div>
                </div>
              </div>
              <button
                onClick={() => handleReply(review)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 text-primary-600 text-sm rounded-lg hover:bg-primary-100 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                回复
              </button>
            </div>

            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                  />
                ))}
                {review.rating === 6 && (
                  <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                )}
              </div>
              <span className="text-sm text-gray-600">{review.type}</span>
              <span className="text-sm text-gray-400">|</span>
              <span className="text-sm text-gray-500">{review.stayDate}入住</span>
            </div>

            <div className="mb-3">
              <p className={`text-gray-700 text-sm leading-relaxed ${expandedReviews.has(review.id) ? '' : 'line-clamp-2'}`}>
                {review.content}
              </p>
              {review.content.length > 100 && (
                <button
                  onClick={() => toggleExpand(review.id)}
                  className="flex items-center gap-1 text-xs text-primary-600 mt-1 hover:text-primary-700"
                >
                  {expandedReviews.has(review.id) ? (
                    <>
                      收起
                      <ChevronUp className="w-3 h-3" />
                    </>
                  ) : (
                    <>
                      全文
                      <ChevronDown className="w-3 h-3" />
                    </>
                  )}
                </button>
              )}
            </div>

            {review.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="text-xs text-gray-500">TA赞了:</span>
                {review.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {review.images.length > 0 && (
              <div className="flex gap-2">
                {review.images.map((image, index) => (
                  <div
                    key={index}
                    className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0"
                  >
                    <img
                      src={image.url}
                      alt={`评价图片${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}

      {openModalReview && openModalCategory && (
        <ReplyModal
          review={openModalReview}
          category={openModalCategory}
          onClose={handleCloseModal}
          onSubmit={handleSubmitReply}
        />
      )}
    </div>
  );
}