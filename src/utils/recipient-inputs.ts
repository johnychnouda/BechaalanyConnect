import {
  PRODUCT_TYPE_COIN,
  PRODUCT_TYPE_PHONE,
  PRODUCT_TYPE_SOCIAL,
  PRODUCT_TYPE_USER_ID,
} from '@/constants/productTypes';
import { foldDigits, parseLebanesePhone } from '@/utils/lebanese-phone';
import { AmountRange, fromCents, isValidAmount, toCents } from '@/utils/amount-input';

/**
 * What checkout asks the customer for. Mirrors the backend's RecipientInputs: the inputs a
 * supplier declares for a variation (`input_fields`) win, otherwise the product type decides.
 * The server validates again and is the authority; this only decides which fields to show
 * and gives instant feedback.
 */
export type InputKind = 'user_id' | 'phone' | 'whatsapp' | 'link' | 'text' | 'number' | 'select' | 'amount';

export interface InputSpec {
  key: string; // 'recipient_user' | 'recipient_phone_number' | an extra key
  kind: InputKind;
  required: boolean;
  label?: { en?: string; ar?: string } | null;
  options?: { value: string; label: { en?: string; ar?: string } }[] | null;
  /** `amount` only: a dollar amount in fixed steps. See utils/amount-input.ts. */
  range?: AmountRange | null;
}

export const PRIMARY_USER = 'recipient_user';
export const PRIMARY_PHONE = 'recipient_phone_number';

export function inputsFor(productTypeId: number | undefined, declared?: InputSpec[] | null): InputSpec[] {
  if (Array.isArray(declared) && declared.length > 0) return declared;

  switch (productTypeId) {
    case PRODUCT_TYPE_PHONE:
      return [{ key: PRIMARY_PHONE, kind: 'phone', required: true }];
    case PRODUCT_TYPE_USER_ID:
    case PRODUCT_TYPE_COIN:
      return [{ key: PRIMARY_USER, kind: 'user_id', required: true }];
    case PRODUCT_TYPE_SOCIAL:
      return [{ key: PRIMARY_USER, kind: 'link', required: true }];
    default:
      return [];
  }
}

/** Same default country code the backend applies (`services.swift.whatsapp_default_cc`). */
const DEFAULT_CC = '961';

/** "+9613123456" from what the customer typed, or null when it is not a phone number. */
export function toE164(raw: string, defaultCc: string = DEFAULT_CC): string | null {
  const text = foldDigits(raw.trim());
  let digits = text.replace(/\D+/g, '');
  const international = text.startsWith('+') || text.startsWith('00');

  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length < 7 || digits.length > 15) return null;

  if (!international) {
    if (digits.startsWith('0')) digits = defaultCc + digits.replace(/^0+/, '');
    else if (digits.length <= 8) digits = defaultCc + digits;
  }

  // "+961 03 …": the 0 is only dialled inside Lebanon. Other countries can need theirs.
  digits = digits.replace(/^9610+/, '961');

  return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
}

export type InputProblem = 'required' | 'invalid' | null;

export function validateInput(spec: InputSpec, rawValue: string): InputProblem {
  const value = rawValue.trim();

  if (value === '') return spec.required ? 'required' : null;

  switch (spec.kind) {
    case 'phone':
      // Shape only; the server knows which ranges are real mobile lines.
      return parseLebanesePhone(value) ? null : 'invalid';
    case 'whatsapp':
      return toE164(value) ? null : 'invalid';
    case 'number':
      return /^[0-9]{1,32}$/.test(value) ? null : 'invalid';
    case 'select':
      return (spec.options ?? []).some((o) => o.value === value) ? null : 'invalid';
    case 'amount':
      return spec.range && isValidAmount(spec.range, value) ? null : 'invalid';
    default:
      return value.length <= 255 ? null : 'invalid';
  }
}

/** What was typed in the one form the server stores it in, or as typed when it cannot be read. */
function canonicalInput(kind: InputKind, rawValue: string): string {
  const value = rawValue.trim();

  switch (kind) {
    case 'phone':
      return parseLebanesePhone(value)?.national ?? value;
    case 'whatsapp':
      return toE164(value) ?? value;
    case 'amount': {
      const cents = toCents(value);
      return cents === null ? value : fromCents(cents);
    }
    case 'user_id':
      return foldDigits(value);
    default:
      return value;
  }
}

/**
 * Who is buying exactly what: what the order key is tied to (utils/order-key.ts). "+961 71 123
 * 456" and "71123456" are one recipient to the server, so they are one purchase here, and only
 * what checkout asks for counts, not a value left from another option.
 */
export function purchaseIdentity(purchase: {
  customerId: string;
  variationId: number;
  quantity: number;
  specs: InputSpec[];
  valueOf: (key: string) => string;
}) {
  return {
    customer: purchase.customerId,
    variation: purchase.variationId,
    quantity: purchase.quantity,
    inputs: purchase.specs.map((spec) => [spec.key, canonicalInput(spec.kind, purchase.valueOf(spec.key))]),
  };
}

export interface InputText {
  label: string;
  placeholder?: string;
  required: string;
  invalid: string;
}

/** Settings strings the CMS edits (Fixed settings) that the labels fall back to. */
export interface InputSettings {
  user_id_label?: string;
  user_id_placeholder?: string;
  phone_number_label?: string;
  phone_number_placeholder?: string;
  whatsapp_number_label?: string;
  whatsapp_number_placeholder?: string;
}

/** Labels and messages for one input, in the visitor's language. */
export function textFor(spec: InputSpec, locale: string, settings?: InputSettings): InputText {
  const ar = locale === 'ar';
  const own = spec.label?.[ar ? 'ar' : 'en'] ?? spec.label?.en;

  const defaults: Record<InputKind, { label: string; placeholder?: string; name: string }> = {
    user_id: {
      label: settings?.user_id_label || (ar ? 'معرف المستخدم' : 'User ID'),
      placeholder: settings?.user_id_placeholder,
      name: ar ? 'رقم المستخدم' : 'a User ID',
    },
    phone: {
      label: settings?.phone_number_label || (ar ? 'رقم الهاتف' : 'Phone Number'),
      placeholder: settings?.phone_number_placeholder || '03 123 456',
      name: ar ? 'رقم الهاتف' : 'a Phone Number',
    },
    whatsapp: {
      label: settings?.whatsapp_number_label || (ar ? 'رقم واتساب' : 'WhatsApp Number'),
      placeholder: settings?.whatsapp_number_placeholder || '+961 3 123 456',
      name: ar ? 'رقم واتساب' : 'a WhatsApp number',
    },
    link: { label: ar ? 'الرابط' : 'Link', placeholder: 'https://', name: ar ? 'الرابط' : 'a link' },
    text: { label: ar ? 'التفاصيل' : 'Details', name: ar ? 'التفاصيل' : 'the details' },
    number: { label: ar ? 'الرقم' : 'Number', name: ar ? 'رقم' : 'a number' },
    select: { label: ar ? 'الخيار' : 'Option', name: ar ? 'خيارًا' : 'an option' },
    amount: { label: ar ? 'المبلغ' : 'Amount', name: ar ? 'المبلغ' : 'an amount' },
  };

  const d = defaults[spec.kind] ?? defaults.text;
  const label = own ?? d.label;

  return {
    label,
    placeholder: d.placeholder,
    required: ar ? `الرجاء إدخال ${own ?? d.name}` : `Please enter ${own ?? d.name}`,
    invalid:
      spec.kind === 'phone'
        ? ar
          ? 'أدخل رقم هاتف لبناني محمول صالحًا، مثل 03 123 456 أو 71 123 456'
          : 'Enter a Lebanese mobile number, for example 03 123 456 or 71 123 456'
        : spec.kind === 'amount' && spec.range
          ? ar
            ? `أدخل مبلغًا بين $${spec.range.min} و $${spec.range.max} بمضاعفات $${spec.range.step}`
            : `Enter an amount from $${spec.range.min} to $${spec.range.max}, in steps of $${spec.range.step}`
        : ar
          ? `الرجاء إدخال ${own ?? d.name} صالح`
          : `Please enter a valid ${own ?? d.label}`,
  };
}
