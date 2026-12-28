import React from 'react';
import clsx from 'clsx';
import { SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import { useLanguage } from '@/hooks/use-language';
import { useAppTheme } from '@/hooks/use-app-theme';

/** `onRed`: in the red bar at the top, which is lower and needs white. */
const ThemeSwitcher = ({ onRed = false }: { onRed?: boolean }) => {
  const { isRTL } = useLanguage();
  const { theme, setTheme } = useAppTheme();
  const isDark = theme === 'dark';

  const toggleTheme = () => setTheme(isDark ? 'light' : 'dark');

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isRTL ? 'الوضع الداكن' : 'Dark mode'}
      onClick={toggleTheme}
      className={clsx(
        'press flex shrink-0 items-center justify-center rounded-full',
        onRed
          ? 'h-[36px] w-[36px] text-app-white hover:bg-white/15 focus-visible:outline-white'
          : 'h-[44px] w-[44px] text-app-black hover:bg-gray-100 dark:text-white dark:hover:bg-white/10'
      )}
    >
      {isDark ? (
        <SunIcon className="w-5 h-5" aria-hidden="true" />
      ) : (
        <MoonIcon className="w-5 h-5" aria-hidden="true" />
      )}
    </button>
  );
};

export default ThemeSwitcher;
