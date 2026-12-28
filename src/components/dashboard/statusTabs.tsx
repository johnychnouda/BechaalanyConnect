import React from 'react';
import FilterChips from '@/components/ui/filter-chips';
import type { ListStatus } from '@/services/api.service';

export type StatusTab = 'all' | ListStatus;

const TABS: { key: StatusTab; dot?: string }[] = [
  { key: 'all' },
  { key: 'accepted', dot: 'bg-[#5FD568]' },
  { key: 'rejected', dot: 'bg-[#E73828]' },
  { key: 'pending', dot: 'bg-[#FF9D00]' },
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
  return <FilterChips options={TABS.map((tab) => ({ ...tab, label: labels[tab.key] }))} value={value} onChange={onChange} label={label} />;
}
