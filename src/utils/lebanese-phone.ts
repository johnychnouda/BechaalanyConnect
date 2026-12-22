/**
 * Lebanese mobile numbers on the storefront. The server decides what is valid (it knows the
 * numbering plan and can change it without a deploy); this only reads what the customer typed,
 * so the field can show "Will be recharged: 03 123 456" and the confirmation can echo it.
 */

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';

/** Arabic-Indic and Persian digits as ASCII. */
export function foldDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹]/g, (c) => {
    const i = ARABIC_INDIC.indexOf(c);
    return String(i >= 0 ? i : PERSIAN.indexOf(c));
  });
}

/**
 * The national number without the country code or trunk zero: "03 123 456",
 * "+961 3 123 456" and "+961 03 123456" all give "3123456". null when it is not 7 or 8 digits.
 */
export function lebaneseNsn(raw: string): string | null {
  let digits = foldDigits(raw).replace(/\D+/g, '');

  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('961') && digits.length > 8) digits = digits.slice(3);
  digits = digits.replace(/^0+/, '');

  return digits.length >= 7 && digits.length <= 8 ? digits : null;
}

export interface ParsedLebanesePhone {
  /** The shape sent to the server and stored: 03123456 / 71123456. */
  national: string;
  /** For people to read: 03 123 456 / 71 123 456. */
  display: string;
}

export function parseLebanesePhone(raw: string): ParsedLebanesePhone | null {
  const nsn = lebaneseNsn(raw);
  if (!nsn) return null;

  const national = nsn.length === 7 ? `0${nsn}` : nsn;

  return { national, display: `${national.slice(0, 2)} ${national.slice(2, 5)} ${national.slice(5)}` };
}

/** "03 123 456" when the value is a Lebanese number, otherwise the value untouched. */
export function formatLebanesePhone(raw: string): string {
  return parseLebanesePhone(raw)?.display ?? raw;
}
