import React, { useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { CalendarDaysIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';
import { DashboardFilterButtonGroup } from '@/components/ui/dashboard-filter-buttons';
import { useLanguage } from '@/hooks/use-language';

export type DateRange = { from: Date | null; to: Date | null };

interface TransactionFilterProps {
  dates: DateRange;
  onDatesChange: (dates: DateRange) => void;
  filter: string;
  onFilterChange: (filter: string) => void;
  fromLabel?: string;
  toLabel?: string;
  allTransfersLabel?: string;
  receivedFilterLabel?: string;
  purchasedFilterLabel?: string;
}

const DATE_INPUT =
  'w-full h-[44px] px-6 border border-[#070707] dark:border-gray-400 rounded-[50.5px] text-base text-[#070707] dark:text-white bg-white dark:bg-[#2a2a2a] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-700 dark:focus:ring-gray-200';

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
  // Phones only: the dates are always open from `lg` up.
  const [open, setOpen] = useState(false);

  return (
    <div className="flex w-full max-w-[878px] flex-col items-start gap-5 border-b border-black/10 pb-6 dark:border-white/10">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="activity-dates"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-[44px] items-center gap-2 font-semibold text-[#070707] dark:text-white lg:hidden"
      >
        <CalendarDaysIcon className="h-5 w-5 text-app-red" aria-hidden="true" />
        {isArabic ? 'تصفية حسب التاريخ' : 'Filter by date'}
        <ChevronDownIcon className={clsx('h-4 w-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>

      <div id="activity-dates" className={clsx('w-full flex-col gap-4 lg:flex lg:flex-row lg:items-end', open ? 'flex' : 'hidden')}>
        <div className="flex w-full flex-col gap-1">
          <label htmlFor="activity-from" className="font-semibold text-[#070707] dark:text-white">{fromLabel}</label>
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
          <label htmlFor="activity-to" className="font-semibold text-[#070707] dark:text-white">{toLabel}</label>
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

      {(dates.from || dates.to) && (
        <button
          type="button"
          onClick={() => onDatesChange({ from: null, to: null })}
          className="min-h-[44px] font-semibold text-app-red underline"
        >
          {isArabic ? 'مسح التاريخ' : 'Clear dates'}
        </button>
      )}

      <DashboardFilterButtonGroup
        activeFilter={filter}
        onFilterChange={onFilterChange}
        allTransfersLabel={allTransfersLabel}
        receivedFilterLabel={receivedFilterLabel}
        purchasedFilterLabel={purchasedFilterLabel}
      />
    </div>
  );
}
