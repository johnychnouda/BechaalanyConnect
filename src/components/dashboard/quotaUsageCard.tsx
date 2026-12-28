import type { QuotaUsage } from '@/services/api.service';
import { formatDateTime } from '@/utils/date';

type Props = {
  usage: QuotaUsage;
  locale: string;
};

const fmt = (n: number | null) =>
  n === null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** Usage of a delivered internet quota package, as last read by the supplier. */
export default function QuotaUsageCard({ usage, locale }: Props) {
  const en = locale === 'en';
  const pct = usage.percentage ?? (usage.used !== null && usage.quota_size ? (usage.used / usage.quota_size) * 100 : null);
  const width = pct === null ? 0 : Math.max(0, Math.min(100, pct));

  const statusText =
    usage.status === 'requested'
      ? en
        ? 'Waiting for the line holder to accept the package.'
        : 'بانتظار موافقة صاحب الخط على الباقة.'
      : usage.status === 'processing'
        ? en
          ? 'The package is still being activated.'
          : 'الباقة قيد التفعيل.'
        : null;

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-gray-700 p-5 sm:p-6 bg-white dark:bg-[#2a2a2a] flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold text-[#070707] dark:text-white">
          {en ? 'Package usage' : 'استهلاك الباقة'}
        </h2>
        {pct !== null && (
          <span className="text-sm font-semibold text-app-red">{fmt(pct)}%</span>
        )}
      </div>

      {statusText && <p className="text-sm text-gray-600 dark:text-[#a0a0a0]">{statusText}</p>}

      <div
        className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(width)}
        aria-label={en ? 'Package used' : 'المستهلك من الباقة'}
      >
        <div className="h-full rounded-full bg-app-red transition-[width]" style={{ width: `${width}%` }} />
      </div>

      <div className="grid grid-cols-3 gap-3 text-sm">
        <div>
          <div className="text-gray-600 dark:text-[#a0a0a0] text-xs">{en ? 'Used' : 'المستهلك'}</div>
          <div className="text-[#070707] dark:text-white font-medium">
            {fmt(usage.used)} {usage.unit}
          </div>
        </div>
        <div>
          <div className="text-gray-600 dark:text-[#a0a0a0] text-xs">{en ? 'Remaining' : 'المتبقي'}</div>
          <div className="text-[#070707] dark:text-white font-medium">
            {fmt(usage.remaining)} {usage.unit}
          </div>
        </div>
        <div>
          <div className="text-gray-600 dark:text-[#a0a0a0] text-xs">{en ? 'Package' : 'الباقة'}</div>
          <div className="text-[#070707] dark:text-white font-medium">
            {fmt(usage.quota_size)} {usage.unit}
          </div>
        </div>
      </div>

      {usage.refreshed_at && (
        <p className="text-xs text-gray-600 dark:text-[#a0a0a0]">
          {en ? 'Last updated' : 'آخر تحديث'}: {formatDateTime(usage.refreshed_at, locale)}
        </p>
      )}
    </div>
  );
}
