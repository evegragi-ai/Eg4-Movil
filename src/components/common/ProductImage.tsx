import React, { useState, useEffect } from 'react';
import {
  Package,
  Utensils,
  Coffee,
  Milk,
  Sparkles,
  Wrench,
  ShoppingBag,
} from 'lucide-react';

interface ProductImageProps {
  src?: string;
  alt: string;
  category?: string;
  className?: string;
  fallbackClassName?: string;
  unit?: string;
}

export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  category = '',
  className = 'w-full h-full object-cover',
  unit,
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
  }, [src]);

  const getCategoryDetails = () => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('vívere') || cat.includes('vivere') || cat.includes('alimento')) {
      return { Icon: Utensils, bg: 'from-amber-50 to-orange-100 text-amber-700' };
    }
    if (cat.includes('bebida') || cat.includes('licor') || cat.includes('refresco') || cat.includes('agua')) {
      return { Icon: Coffee, bg: 'from-sky-50 to-blue-100 text-blue-700' };
    }
    if (cat.includes('charcutería') || cat.includes('charcuteria') || cat.includes('lacteo') || cat.includes('lácteo') || cat.includes('queso')) {
      return { Icon: Milk, bg: 'from-rose-50 to-red-100 text-rose-700' };
    }
    if (cat.includes('limpieza') || cat.includes('higiene') || cat.includes('aseo')) {
      return { Icon: Sparkles, bg: 'from-teal-50 to-emerald-100 text-teal-700' };
    }
    if (cat.includes('ferretería') || cat.includes('ferreteria') || cat.includes('hogar')) {
      return { Icon: Wrench, bg: 'from-stone-50 to-slate-200 text-slate-700' };
    }
    if (cat.includes('golosina') || cat.includes('snack') || cat.includes('dulce') || cat.includes('chocolate')) {
      return { Icon: ShoppingBag, bg: 'from-purple-50 to-pink-100 text-purple-700' };
    }
    return { Icon: Package, bg: 'from-slate-100 to-slate-200 text-slate-600' };
  };

  const { Icon, bg } = getCategoryDetails();

  if (!src || hasError) {
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center p-2 text-center select-none bg-gradient-to-br ${bg}`}>
        <Icon className="w-6 h-6 sm:w-7 sm:h-7 opacity-85" strokeWidth={1.8} />
        {unit && (
          <span className="text-[9px] font-mono font-bold mt-1 uppercase tracking-wider opacity-90">
            {unit}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden flex items-center justify-center bg-slate-100">
      <img
        src={src}
        alt={alt}
        className={`${className} ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-200`}
        loading="lazy"
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setHasError(true);
          setIsLoading(false);
        }}
      />
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100 animate-pulse text-slate-300">
          <Icon className="w-5 h-5 opacity-40" />
        </div>
      )}
    </div>
  );
};
