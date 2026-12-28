import { InputSpec } from '@/utils/recipient-inputs';
import { foldDigits } from '@/utils/lebanese-phone';

/**
 * "Type any amount" products (Alfa / touch credit). Mirrors the backend's AmountPricing: an
 * amount is delivered as transfers of at most `chunk` dollars, and costs the sum of those
 * transfers' prices ($5.50 = $3 + $2.50). Everything is in whole cents. Display only: the
 * server computes what is charged.
 */
export interface AmountRange {
  min: number;
  max: number;
  step: number;
  chunk: number;
}

const cents = (dollars: number) => Math.round(dollars * 100);

/** "5.5", "5,5", "$5.50" or "٥٫٥" → 550; null when it is not a plain amount. */
export function toCents(raw: string): number | null {
  const text = raw
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, '.')
    .replace(/[$ ]/g, '');
  const match = /^(\d{1,5})(?:\.(\d{1,2})?)?$/.exec(text);

  return match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : null;
}

/**
 * A typed dollar amount as a number: "10.5", "10,5", "١٠٫٥" → 10.5. A comma before exactly three
 * digits separates thousands ("1,000", "1,000.50"), any other comma is a decimal point. null when
 * it is not a positive amount with at most two decimals, so nothing is ever guessed or rounded.
 */
export function parseDollars(raw: string): number | null {
  const text = foldDigits(raw).replace(/[$\s]/g, '').replace(/٫/g, '.').replace(/٬/g, ',');
  const plain = /^\d{1,3}(,\d{3})+(\.\d*)?$/.test(text) ? text.replace(/,/g, '') : text.replace(',', '.');

  return /^\d+(\.\d{0,2})?$/.test(plain) && Number(plain) > 0 ? Number(plain) : null;
}

/** 550 → "5.5" */
export const fromCents = (value: number): string => String(value / 100);

export function isValidAmount(range: AmountRange, raw: string): boolean {
  const value = toCents(raw);

  return value !== null && value >= cents(range.min) && value <= cents(range.max) && value % cents(range.step) === 0;
}

/** Total in dollars, or null when the amount is invalid or a part of it is not for sale. */
export function amountTotal(range: AmountRange, prices: Record<string, number> | null | undefined, raw: string): number | null {
  if (!isValidAmount(range, raw)) return null;

  let rest = toCents(raw) as number;
  let mills = 0;
  while (rest > 0) {
    const part = Math.min(rest, cents(range.chunk));
    const price = Number(prices?.[fromCents(part)]);
    if (!(price > 0)) return null;
    mills += Math.round(price * 1000);
    rest -= part;
  }

  return mills / 1000;
}

/** One step up or down from what is typed, landing on a valid amount. */
export function stepAmount(range: AmountRange, raw: string, direction: 1 | -1): string {
  const step = cents(range.step);
  const value = toCents(raw) ?? 0;
  const next = direction === 1 ? (Math.floor(value / step) + 1) * step : (Math.ceil(value / step) - 1) * step;

  return fromCents(Math.min(cents(range.max), Math.max(cents(range.min), next)));
}

export const amountSpecOf = (specs?: InputSpec[] | null): (InputSpec & { range: AmountRange }) | undefined =>
  specs?.find((spec): spec is InputSpec & { range: AmountRange } => spec.kind === 'amount' && Boolean(spec.range));
