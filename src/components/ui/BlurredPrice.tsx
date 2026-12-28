import React, { useState } from 'react';
import { useLanguage } from '@/hooks/use-language';
import { formatPrice } from '@/utils/money';

interface BlurredPriceProps {
  price: number;
  className?: string;
  onClick?: () => void;
}

const BlurredPrice: React.FC<BlurredPriceProps> = ({ price, className = '', onClick }) => {
  const { isRTL } = useLanguage();
  const [isBlurred, setIsBlurred] = useState(true);

  const handleClick = () => {
    if (onClick) {
      onClick();
    }
    setIsBlurred(!isBlurred);
  };

  return (
    <button
      type="button"
      className={`min-h-[44px] font-bold text-[18px] text-app-red cursor-pointer ${className}`}
      onClick={handleClick}
      aria-pressed={!isBlurred}
      aria-label={isBlurred ? (isRTL ? 'إظهار الرصيد' : 'Show balance') : `${isRTL ? 'رصيدك' : 'Your balance'}: ${formatPrice(price)}`}
    >
      <bdi dir="ltr" className={isBlurred ? 'filter blur-[4px]' : ''}>
        {formatPrice(price)}
      </bdi>
    </button>
  );
};

export default BlurredPrice;
