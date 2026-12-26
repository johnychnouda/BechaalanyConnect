import { ChangeEvent } from 'react';
import { Input } from '@/components/ui/primitives/Input';
import { parseLebanesePhone } from '@/utils/lebanese-phone';

interface LebanesePhoneInputProps {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  locale?: string;
  /** Injected by FormField. */
  invalid?: boolean;
  'aria-describedby'?: string;
}

/**
 * The phone field for a telecom recharge. It accepts the number however it is written
 * ("03 123 456", "+961 71 123 456", Arabic digits) and shows the line that will be
 * recharged as soon as it can be read, because the recharge is instant and cannot be undone.
 * The number is always left-to-right, also on the Arabic page.
 */
export function LebanesePhoneInput({ id, name, value, onChange, placeholder, locale = 'en', invalid, 'aria-describedby': describedBy }: LebanesePhoneInputProps) {
  const parsed = parseLebanesePhone(value);

  return (
    <div className="flex flex-col gap-1.5">
      <Input
        id={id}
        name={name}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        dir="ltr"
        invalid={invalid}
        aria-describedby={describedBy}
        value={value}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        className="text-start"
        placeholder={placeholder}
      />
      {parsed && (
        <p className="text-sm text-neutral-500 dark:text-gray-400" aria-live="polite">
          {locale === 'ar' ? 'سيتم الشحن إلى: ' : 'Will be recharged: '}
          <bdi dir="ltr" className="font-semibold text-black dark:text-white">
            {parsed.display}
          </bdi>
        </p>
      )}
    </div>
  );
}

export default LebanesePhoneInput;
