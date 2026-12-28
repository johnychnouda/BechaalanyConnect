import React, { useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { CalendarDaysIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';
import FilterChips from '@/components/ui/filter-chips';
import { useLanguage } from '@/hooks/use-language';

export type DateRange = { from: Date | null; to: Date | null };
export type ActivityFilter = 'all' | 'purchased' | 'received';

interface TransactionFilterProps {
  dates: DateRange;
  onDatesChange: (dates: DateRange) => void;
  filter: ActivityFilter;
  onFilterChange: (filter: ActivityFilter) => void;
  fromLabel?: string;
  toLabel?: string;
  allTransfersLabel?: string;
  receivedFilterLabel?: string;
  purchasedFilterLabel?: string;
}

const DATE_INPUT =
  'w-full h-[44px] px-6 border border-gray-500 dark:border-gray-400 rounded-full text-base text-app-black dark:text-white bg-white dark:bg-[#2a2a2a] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-700 dark:focus:ring-gray-200';

/** The list follows every choice at once. One date alone means "since" or "until". */
export default function TransactionFilter({
  dates,
  onDatesChange,
  filter,
  onFilterChange,
  fromLabel,
  toLabel,
  allTransfersLabel,
  receivedFilterLabel,
  purchasedFilterLabel,
}: TransactionFilterProps) {
  const isArabic = useLanguage().locale === 'ar';
  const [open, setOpen] = useState(false);
  const hasDates = Boolean(dates.from || dates.to);

  return (
    <div className="flex w-full max-w-[878px] flex-col items-start gap-3">
      <FilterChips<ActivityFilter>
        options={[
          { key: 'all', label: allTransfersLabel },
          { key: 'purchased', label: purchasedFilterLabel },
          { key: 'received', label: receivedFilterLabel },
        ]}
        value={filter}
        onChange={onFilterChange}
        label={isArabic ? 'تصفية الحركات' : 'Filter activity'}
      />

      <div className="flex flex-wrap items-center gap-x-4">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="activity-dates"
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-[44px] items-center gap-2 rounded-lg font-semibold text-app-black dark:text-white"
        >
          <CalendarDaysIcon className="h-5 w-5" aria-hidden="true" />
          {isArabic ? 'تصفية حسب التاريخ' : 'Filter by date'}
          <ChevronDownIcon className={clsx('h-4 w-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
        </button>
        {/* Outside the panel, so a closed panel never hides that dates are limiting the list. */}
        {hasDates && (
          <button
            type="button"
            onClick={() => onDatesChange({ from: null, to: null })}
            className="min-h-[44px] font-semibold text-app-red underline"
          >
            {isArabic ? 'مسح التاريخ' : 'Clear dates'}
          </button>
        )}
      </div>

      <div id="activity-dates" className={clsx('w-full flex-col gap-4 sm:flex-row', open ? 'flex' : 'hidden')}>
        <div className="flex w-full flex-col gap-1">
          <label htmlFor="activity-from" className="font-semibold text-app-black dark:text-white">{fromLabel}</label>
          <DatePicker
            id="activity-from"
            selected={dates.from}
            onChange={(from) => onDatesChange({ ...dates, from })}
            selectsStart
            startDate={dates.from}
            endDate={dates.to}
            maxDate={dates.to || undefined}
            placeholderText="dd/mm/yyyy"
            dateFormat="dd/MM/yyyy"
            autoComplete="off"
            wrapperClassName="w-full"
            className={DATE_INPUT}
          />
        </div>
        <div className="flex w-full flex-col gap-1">
          <label htmlFor="activity-to" className="font-semibold text-app-black dark:text-white">{toLabel}</label>
          <DatePicker
            id="activity-to"
            selected={dates.to}
            onChange={(to) => onDatesChange({ ...dates, to })}
            selectsEnd
            startDate={dates.from}
            endDate={dates.to}
            minDate={dates.from || undefined}
            placeholderText="dd/mm/yyyy"
            dateFormat="dd/MM/yyyy"
            autoComplete="off"
            wrapperClassName="w-full"
            className={DATE_INPUT}
          />
        </div>
      </div>
    </div>
  );
}
