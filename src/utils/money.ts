/**
 * Storefront money display: the amount to 3 decimals with its trailing zeros removed.
 *
 *   1.500 → "1.5"    2.000 → "2"    1.420 → "1.42"    1.249 → "1.249"
 *
 * Display only. Prices and balances are stored and charged at 3 decimals, so this never
 * drops a non-zero digit, and it must never be used in a calculation. The CMS keeps its
 * own exact formatting. Returns the number alone: each caller keeps its own "$" placement.
 *
 * No imports, so it also works in the receipt PDF and in plain Node.
 */
export function formatAmount(value: unknown): string {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  if (!Number.isFinite(n)) return '0';

  // Round to the mill, half away from zero. toFixed(6) first absorbs binary error,
  // so a computed 1.0005 is not seen as 1.000499999.
  const mills = Math.round(Number((Math.abs(n) * 1000).toFixed(6)));
  const text = (mills / 1000).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');

  return n < 0 && mills !== 0 ? `-${text}` : text;
}

/** The amount with its currency, the one way a price is written on the storefront: "$14.302". */
export function formatPrice(value: unknown): string {
  const text = formatAmount(value);
  return text.startsWith('-') ? `-$${text.slice(1)}` : `$${text}`;
}
