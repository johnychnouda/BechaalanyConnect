import { Input } from '@/components/ui/primitives/Input';
import { AmountRange, stepAmount, toCents } from '@/utils/amount-input';

interface AmountStepperProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  range: AmountRange;
  locale?: string;
  /** Injected by FormField. */
  invalid?: boolean;
  'aria-describedby'?: string;
}

const BUTTON =
  'press w-11 h-11 shrink-0 flex items-center justify-center rounded-full border border-gray-500 dark:border-gray-400 text-2xl text-app-black dark:text-white cursor-pointer hover:bg-app-red/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-red disabled:opacity-40 disabled:cursor-not-allowed';

/**
 * The custom amount counter: − / + move one step, and the amount can be typed. What is typed is
 * never corrected silently, the page shows why it is refused. The row stays left-to-right on the
 * Arabic page too, because it is a dollar amount.
 */
export function AmountStepper({ id, value, onChange, range, locale, invalid, 'aria-describedby': describedBy }: AmountStepperProps) {
  const ar = locale === 'ar';
  const current = toCents(value) ?? 0;

  return (
    <div dir="ltr" className="flex items-center gap-2">
      <button
        type="button"
        className={BUTTON}
        aria-label={ar ? 'إنقاص المبلغ' : 'Decrease amount'}
        disabled={current <= range.min * 100}
        onClick={() => onChange(stepAmount(range, value, -1))}
      >
        −
      </button>
      <div className="relative flex-1">
        <span aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
          $
        </span>
        <Input
          id={id}
          name={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          invalid={invalid}
          aria-describedby={describedBy}
          value={value}
          maxLength={8}
          onChange={(e) => onChange(e.target.value)}
          className="text-center font-semibold"
        />
      </div>
      <button
        type="button"
        className={BUTTON}
        aria-label={ar ? 'زيادة المبلغ' : 'Increase amount'}
        disabled={current >= range.max * 100}
        onClick={() => onChange(stepAmount(range, value, 1))}
      >
        +
      </button>
    </div>
  );
}

export default AmountStepper;
