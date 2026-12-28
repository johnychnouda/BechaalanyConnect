import React from 'react';
import { Button } from '@/components/ui/primitives/Button';

type Props = { shown: number; total: number; loading: boolean; onClick: () => void; locale?: string };

/** "Showing 10 of 34" with the button that adds the next page. Nothing when all are shown. */
export default function LoadMore({ shown, total, loading, onClick, locale }: Props) {
  if (shown >= total) return null;
  const ar = locale === 'ar';
  return (
    <div className="flex w-full flex-col items-center gap-2 py-4">
      <p className="text-sm text-gray-600 dark:text-gray-300">
        {ar ? `نعرض ${shown} من ${total}` : `Showing ${shown} of ${total}`}
      </p>
      <Button onClick={onClick} loading={loading} className="min-h-[44px]">
        {ar ? 'عرض المزيد' : 'Load more'}
      </Button>
    </div>
  );
}
