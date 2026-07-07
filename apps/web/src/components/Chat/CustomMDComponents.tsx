import React from 'react';
import { MapPin, Star, DollarSign, ArrowRight } from 'lucide-react';

interface HotelCardProps {
  name: string;
  address: string;
  rating: number;
  price: number;
  image?: string;
}

export const HotelCard = ({ name, address, rating, price, image }: HotelCardProps) => {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden my-4">
      <div className="flex">
        {image && (
          <div className="w-32 h-32 bg-gray-100 flex-shrink-0">
            <img src={image} alt={name} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="flex-1 p-4">
          <h3 className="font-bold text-gray-800 text-lg mb-1">{name}</h3>
          <div className="flex items-center text-sm text-gray-500 mb-2">
            <MapPin className="w-3 h-3 mr-1" />
            <span>{address}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              <span className="ml-1 font-medium text-gray-700">{rating}</span>
            </div>
            <div className="flex items-center">
              <DollarSign className="w-4 h-4 text-red-500" />
              <span className="text-xl font-bold text-red-500">{price}</span>
              <span className="text-sm text-gray-400 ml-1">/晚</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SplitTitleProps {
  title: string;
  icon?: string;
}

export const SplitTitle = ({ title, icon }: SplitTitleProps) => {
  return (
    <div className="flex items-center my-6">
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
      <div className="flex items-center mx-4">
        {icon && <span className="mr-2 text-lg">{icon}</span>}
        <span className="font-bold text-gray-700 text-lg">{title}</span>
      </div>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
    </div>
  );
};

interface TagProps {
  children: React.ReactNode;
  color?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
}

export const Tag = ({ children, color = 'default' }: TagProps) => {
  const colorClasses = {
    default: 'bg-gray-100 text-gray-600 border-gray-200',
    primary: 'bg-blue-50 text-blue-600 border-blue-200',
    success: 'bg-green-50 text-green-600 border-green-200',
    warning: 'bg-orange-50 text-orange-600 border-orange-200',
    danger: 'bg-red-50 text-red-600 border-red-200',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colorClasses[color]}`}>
      {children}
    </span>
  );
};

interface PriceButtonProps {
  label: string;
  price: string;
  onClick?: () => void;
}

export const PriceButton = ({ label, price, onClick }: PriceButtonProps) => {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-2 rounded-lg font-medium hover:from-orange-600 hover:to-red-600 transition-all shadow-md"
    >
      <span>{label}</span>
      <span className="font-bold">{price}</span>
      <ArrowRight className="w-4 h-4" />
    </button>
  );
};

interface CustomImageProps {
  src: string;
  alt?: string;
  caption?: string;
}

export const CustomImage = ({ src, alt, caption }: CustomImageProps) => {
  return (
    <div className="my-4">
      <img
        src={src}
        alt={alt || ''}
        className="max-w-full rounded-lg shadow-sm"
      />
      {caption && (
        <p className="text-center text-sm text-gray-400 mt-2">{caption}</p>
      )}
    </div>
  );
};