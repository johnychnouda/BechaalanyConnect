import React from 'react';
import clsx from 'clsx';
import type { ListStatus } from '@/services/api.service';

export type StatusTab = 'all' | ListStatus;

const TABS: { key: StatusTab; active: string; idle: string; dot?: string }[] = [
  { key: 'all', active: 'bg-[#070707] border-[#070707] text-white dark:bg-white dark:border-white dark:text-[#070707]', idle: 'border-gray-400 text-[#070707] dark:text-white' },
  { key: 'accepted', active: 'bg-green-700 border-green-700 text-white', idle: 'border-green-700 text-green-700 dark:border-[#5FD568] dark:text-[#5FD568]', dot: 'bg-[#5FD568]' },
  { key: 'rejected', active: 'bg-app-red border-app-red text-white', idle: 'border-app-red text-app-red', dot: 'bg-[#E73828]' },
  { key: 'pending', active: 'bg-orange-700 border-orange-700 text-white', idle: 'border-orange-700 text-orange-700 dark:border-orange-300 dark:text-orange-300', dot: 'bg-[#FF9D00]' },
];

type Props = {
  value: StatusTab;
  onChange: (tab: StatusTab) => void;
  labels: Record<StatusTab, string | undefined>;
  /** Names the group for a screen reader. */
  label: string;
};

/** The status filters above My orders and My payments. */
export default function StatusTabs({ value, onChange, labels, label }: Props) {
  return (
    <div role="group" aria-label={label} className="flex w-full gap-2 overflow-x-auto p-0.5 lg:w-auto">
      {TABS.map((tab) => (
        <button
          key={tab.key}
          type="button"
          aria-pressed={value === tab.key}
          onClick={() => onChange(tab.key)}
          className={clsx(
            'press flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[15px] font-semibold',
            value === tab.key ? tab.active : tab.idle
          )}
        >
          {tab.dot && value !== tab.key && <span aria-hidden="true" className={clsx('h-2.5 w-2.5 rounded-full', tab.dot)} />}
          {labels[tab.key]}
        </button>
      ))}
    </div>
  );
}
