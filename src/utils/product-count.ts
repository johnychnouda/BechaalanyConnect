/** "5 products". Arabic changes the word with the number. */
export function productCount(count: number, isArabic: boolean): string {
  if (!isArabic) return `${count} ${count === 1 ? 'product' : 'products'}`;
  if (count === 1) return 'منتج واحد';
  if (count === 2) return 'منتجان';
  const tail = count % 100;
  return `${count} ${tail >= 3 && tail <= 10 ? 'منتجات' : tail >= 11 ? 'منتجًا' : 'منتج'}`;
}
